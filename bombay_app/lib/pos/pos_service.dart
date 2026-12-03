import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../../core/config/api_config.dart';

/// Bombay Desk POS backend client.
///
/// IMPORTANT:
/// - REST is used for POS commands: create order, send to kitchen,
///   payment, sessions, bills, etc.
/// - WebSocket is ONLY used for realtime events and connection status.
/// - Print requests use the dedicated print REST endpoints.
///
/// This matches the current Bombay Desk backend \`/pos\` and \`/ws/pos\`
/// implementation.
class PosBackendService {
  static const String apiBaseUrl = ApiConfig.baseUrl;
  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _socketSubscription;
  Timer? _reconnectTimer;
  String? _branchId;
  bool _disposed = false;
  bool _manualDisconnect = false;
  bool _socketReady = false;
  Completer<void>? _connectionCompleter;
  final StreamController<PosRealtimeEvent> _events =
      StreamController<PosRealtimeEvent>.broadcast();
  Stream<PosRealtimeEvent> get events => _events.stream;
  bool get isConnected => _socketReady && _channel != null;
  // ---------------------------------------------------------------------------
  // POS BOOTSTRAP
  // ---------------------------------------------------------------------------
  Future<PosBootstrap> loadPos({String? branchId}) async {
    final response = await _request<Map<String, dynamic>>(
      '/pos',
      query: branchId == null ? null : {'branch_id': branchId},
    );
    return PosBootstrap.fromJson(response);
  }
  // ---------------------------------------------------------------------------
  // ORDER COMMANDS - REST

  // DO NOT send these over \`/ws/pos\`.
  // The backend WebSocket is a realtime event channel only.
  // ---------------------------------------------------------------------------
  Future<PosOrder> createOrder({
    required String branchId,
    String? tableId,
    required String orderType,
    required double discount,
    required List<PosCreateOrderItem> items,
  }) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/orders',
      method: 'POST',
      body: {
        'branch_id': branchId,
        'table_id': tableId,
        'order_type': orderType,
        'discount': discount,
        'items': items.map((item) => item.toJson()).toList(),
      },
    );
    final order = data['order'];
    if (order is! Map) {
      throw Exception(
        data['message']?.toString() ??
            'Backend did not return the created order.',
      );
    }
    return PosOrder.fromJson(Map<String, dynamic>.from(order));
  }

  Future<PosOrder> sendToKitchen(String orderId) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/orders/$orderId/send-to-kitchen',
      method: 'POST',
    );
    final order = data['order'];
    if (order is! Map) {
      throw Exception(
        data['message']?.toString() ??
            'Backend did not return the kitchen order.',
      );
    }
    return PosOrder.fromJson(Map<String, dynamic>.from(order));
  }

  Future<PosPaymentResult> payOrder({
    required String orderId,
    required String branchId,
    required String method,
    required double amount,
    String? reference,
  }) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/orders/$orderId/payment',
      method: 'POST',
      body: {
        'branch_id': branchId,
        'method': method,
        'amount': amount,
        'reference': reference,
      },
    );
    return PosPaymentResult.fromJson(data);
  }

  Future<PosOrder?> cancelOrder(String orderId) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/orders/$orderId/cancel',
      method: 'POST',
    );
    final order = data['order'];
    if (order is Map) {
      return PosOrder.fromJson(Map<String, dynamic>.from(order));
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // TABLE SESSION - REST
  // ---------------------------------------------------------------------------
  Future<Map<String, dynamic>> openSession({
    required String tableId,
    required String branchId,
    String? customerName,
    String? customerPhone,
    String? customerId,
  }) async {
    return _request<Map<String, dynamic>>(
      '/pos/tables/$tableId/session',
      method: 'POST',
      body: {
        'branch_id': branchId,
        'customer_id': customerId,
        'customer_name': customerName,
        'customer_phone': customerPhone,
      },
    );
  }

  Future<Map<String, dynamic>> getSessionBill({
    required String sessionId,
    required String branchId,
  }) async {
    return _request<Map<String, dynamic>>(
      '/pos/sessions/$sessionId/bill',
      query: {'branch_id': branchId},
    );
  }

  Future<Map<String, dynamic>> paySession({
    required String sessionId,
    required String branchId,
    required String method,
    required double amount,
    String? reference,
  }) async {
    return _request<Map<String, dynamic>>(
      '/pos/sessions/$sessionId/payment',
      method: 'POST',
      body: {
        'branch_id': branchId,
        'method': method,
        'amount': amount,
        'reference': reference,
      },
    );
  }

  /// Retrieves orders for the Open Bills view. The backend should return
  /// {"orders": [...]} from GET /pos/orders?branch_id=... .
  Future<List<PosOrder>> getOpenOrders({required String branchId}) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/orders',
      query: {'branch_id': branchId},
    );
    final rawOrders = data['orders'];
    if (rawOrders is! List) return <PosOrder>[];

    final orders = rawOrders
        .whereType<Map>()
        .map((item) => PosOrder.fromJson(Map<String, dynamic>.from(item)))
        .where((order) {
          final status = order.status.trim().toLowerCase();
          final eligibleStatus = status == 'served' || status == 'completed';
          final paymentStatus = order.paymentStatus?.trim().toLowerCase();
          return eligibleStatus &&
              paymentStatus != 'paid' &&
              order.remainingAmount > 0.009;
        })
        .toList();

    // Dine-in orders are represented by one bill per active table session.
    // Takeaway and delivery remain one bill per order.
    final sessionOrders = <String, List<PosOrder>>{};
    final individualOrders = <PosOrder>[];
    for (final order in orders) {
      final sessionId = order.sessionId?.trim();
      if (order.orderType == 'dine_in' &&
          sessionId != null &&
          sessionId.isNotEmpty) {
        sessionOrders.putIfAbsent(sessionId, () => <PosOrder>[]).add(order);
      } else {
        individualOrders.add(order);
      }
    }

    for (final entry in sessionOrders.entries) {
      try {
        final response = await getSessionBill(
          sessionId: entry.key,
          branchId: branchId,
        );
        final rawBill = response['bill'];
        if (rawBill is! Map) continue;
        final bill = Map<String, dynamic>.from(rawBill);
        final total = _readMoney(bill, [
          'total',
          'total_amount',
          'grand_total',
        ]);
        // The backend bill response supplies these after the matching backend
        // change below. Fall back to summing each order's payment status only
        // if an older backend does not yet expose session-level amounts.
        final paid =
            _readMoney(bill, ['paid_amount', 'paid', 'amount_paid']) ??
            entry.value.fold<double>(0, (sum, order) => sum + order.paidAmount);
        final remaining =
            _readMoney(bill, [
              'remaining_amount',
              'remaining',
              'balance_due',
              'due_amount',
            ]) ??
            ((total ??
                    entry.value.fold<double>(
                      0,
                      (sum, order) => sum + order.total,
                    )) -
                paid);
        if (remaining <= 0.009) continue;

        final first = entry.value.first;
        individualOrders.add(
          PosOrder(
            id: first.id,
            orderNumber: 'Table Session',
            status: first.status,
            total:
                total ??
                entry.value.fold<double>(0, (sum, order) => sum + order.total),
            paymentStatus: paid > 0 ? 'partial' : 'unpaid',
            paidAmount: paid,
            remainingAmount: remaining,
            paymentMethod: first.paymentMethod,
            tableId: first.tableId,
            sessionId: entry.key,
            tableNumber: first.tableNumber,
            orderType: 'dine_in',
          ),
        );
      } catch (_) {
        // Keep Open Bills resilient; an unavailable session bill is not
        // represented as an individual order because that could undercharge.
        continue;
      }
    }

    return individualOrders;
  }

  double? _readMoney(Map<String, dynamic> values, List<String> keys) {
    for (final key in keys) {
      final parsed = double.tryParse(values[key]?.toString() ?? '');
      if (parsed != null) return parsed;
    }
    return null;
  }

  Future<List<PosOrder>> getKitchenOrders({required String branchId}) async {
    final data = await _request<Map<String, dynamic>>(
      '/pos/kitchen/orders',
      query: {'branch_id': branchId},
    );
    final rawOrders = data['orders'];
    if (rawOrders is! List) return <PosOrder>[];
    return rawOrders
        .whereType<Map>()
        .map((item) => PosOrder.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  Future<Map<String, dynamic>> getTableSession({
    required String tableId,
    required String branchId,
  }) async {
    return _request<Map<String, dynamic>>(
      '/pos/tables/$tableId/session',
      query: {'branch_id': branchId},
    );
  }

  Future<Map<String, dynamic>> getOrderBill(
    String orderId, {
    String? branchId,
  }) async {
    return _request<Map<String, dynamic>>(
      '/pos/orders/$orderId/bill',
      query: branchId == null ? null : {'branch_id': branchId},
    );
  }

  // ---------------------------------------------------------------------------
  // PRINTING
  // ---------------------------------------------------------------------------
  Future<void> printKot({
    required String branchId,
    required String orderId,
    required String orderNumber,
    required String tableNumber,
    required String restaurantName,
    required String orderType,
    required List<PosPrintItem> items,
    String? notes,
    int copies = 1,
  }) async {
    await _request<Map<String, dynamic>>(
      '/print/kot',
      method: 'POST',
      body: {
        'branchId': branchId,
        'orderId': orderId,
        'orderNumber': orderNumber,
        'tableNumber': tableNumber,
        'restaurantName': restaurantName,
        'orderType': orderType,
        'notes': notes,
        'copies': copies,
        'items': items.map((item) => item.toJson()).toList(),
      },
    );
  }

  Future<void> printBill({
    required String branchId,
    String? billNumber,
    required String restaurantName,
    required String tableNumber,
    String? orderNumber,
    String? paymentMethod,
    required double total,
    required double discount,
    required double tax,
    required List<PosBillItem> items,
    int copies = 1,
  }) async {
    await _request<Map<String, dynamic>>(
      '/print/bill',
      method: 'POST',
      body: {
        'branchId': branchId,
        'billNumber': billNumber,
        'restaurantName': restaurantName,
        'tableNumber': tableNumber,
        'orderNumber': orderNumber,
        'paymentMethod': paymentMethod,
        'total': total,
        'discount': discount,
        'tax': tax,
        'copies': copies,
        'items': items.map((item) => item.toJson()).toList(),
      },
    );
  }

  Future<void> connectRealtime(String branchId) async {
    final value = branchId.trim();
    if (value.isEmpty) {
      throw ArgumentError.value(branchId, 'branchId', 'Branch ID is required.');
    }
    _branchId = value;
    _manualDisconnect = false;
    _disposed = false;
    _reconnectTimer?.cancel();
    _reconnectTimer = null;
    await _openRealtime();
    // A successful TCP/WebSocket handshake is not enough: wait until the
    // backend confirms this branch with \`connection.ready\`.
    await _waitForSocketReady();
  }

  Future<void> _openRealtime() async {
    if (_disposed ||
        _manualDisconnect ||
        _branchId == null ||
        _branchId!.isEmpty) {
      return;
    }
    await _closeSocket();
    _socketReady = false;
    _connectionCompleter = Completer<void>();
    try {
      final session = Supabase.instance.client.auth.currentSession;
      final token = session?.accessToken;
      if (token == null || token.isEmpty) {
        throw Exception('Your session has expired. Please sign in again.');
      }
      final base = Uri.parse(apiBaseUrl);
      final scheme = base.scheme.toLowerCase() == 'https' ? 'wss' : 'ws';
      final path = '${base.path}/ws/pos'.replaceAll('//', '/');
      final uri = Uri(
        scheme: scheme,
        host: base.host,
        port: base.hasPort ? base.port : null,
        path: path,
        queryParameters: {'branch_id': _branchId!, 'access_token': token},
      );
      final channel = WebSocketChannel.connect(uri);
      _channel = channel;
      _socketSubscription = channel.stream.listen(
        _handleMessage,
        onError: (error, stackTrace) {
          _handleSocketFailure(error);
        },
        onDone: _handleSocketDone,
        cancelOnError: false,
      );
      await channel.ready;
    } catch (error) {
      _failConnection(
        Exception('Unable to open POS WebSocket for branch $_branchId: $error'),
      );
      _scheduleReconnect();
    }
  }

  Future<void> _waitForSocketReady() async {
    if (isConnected) return;
    if (_branchId == null || _branchId!.isEmpty) {
      throw Exception('POS branch is not configured.');
    }
    if (_manualDisconnect || _disposed) {
      throw Exception('POS realtime connection is disconnected.');
    }
    if (_connectionCompleter == null || _connectionCompleter!.isCompleted) {
      await _openRealtime();
    }
    final completer = _connectionCompleter;
    if (completer == null) {
      throw Exception('Unable to initialize POS realtime connection.');
    }
    await completer.future.timeout(
      const Duration(seconds: 10),
      onTimeout: () {
        throw Exception('Timed out waiting for POS WebSocket connection.');
      },
    );
  }

  void _handleMessage(dynamic raw) {
    try {
      final dynamic decoded;
      if (raw is String) {
        decoded = jsonDecode(raw);
      } else if (raw is List<int>) {
        decoded = jsonDecode(utf8.decode(raw));
      } else {
        return;
      }
      if (decoded is! Map) return;
      final message = Map<String, dynamic>.from(decoded);
      final type = message['type']?.toString() ?? 'unknown';
      if (type == 'connection.ready') {
        _socketReady = true;
        final completer = _connectionCompleter;
        if (completer != null && !completer.isCompleted) {
          completer.complete();
        }
      }
      if (type == 'connection.error') {
        _socketReady = false;
        final messageText =
            message['message']?.toString() ??
            (message['error'] is Map
                ? (message['error']['message']?.toString() ??
                      'POS realtime connection failed.')
                : message['error']?.toString()) ??
            'POS realtime connection failed.';
        final completer = _connectionCompleter;
        if (completer != null && !completer.isCompleted) {
          completer.completeError(Exception(messageText));
        }
      }
      _emit(PosRealtimeEvent.fromJson(message));
    } catch (error) {
      _emit(
        PosRealtimeEvent(
          type: 'connection.error',
          branchId: _branchId,
          message: 'Invalid WebSocket message: $error',
        ),
      );
    }
  }

  void _handleSocketFailure(Object error) {
    _socketReady = false;
    _failConnection(error);
    _scheduleReconnect();
  }

  void _handleSocketDone() {
    _socketReady = false;
    _failConnection(Exception('POS WebSocket connection closed.'));
    _scheduleReconnect();
  }

  void _failConnection(Object error) {
    final completer = _connectionCompleter;
    if (completer != null && !completer.isCompleted) {
      completer.completeError(error);
    }
    _emit(
      PosRealtimeEvent(
        type: 'connection.error',
        branchId: _branchId,
        message: error.toString().replaceFirst('Exception: ', ''),
      ),
    );
  }

  void _scheduleReconnect() {
    if (_disposed || _manualDisconnect) return;
    if (_reconnectTimer?.isActive == true) return;
    _reconnectTimer = Timer(const Duration(seconds: 3), () {
      _reconnectTimer = null;
      _openRealtime();
    });
  }

  void _emit(PosRealtimeEvent event) {
    if (!_events.isClosed) {
      _events.add(event);
    }
  }

  // ---------------------------------------------------------------------------
  // HTTP
  // ---------------------------------------------------------------------------
  Future<T> _request<T>(
    String endpoint, {
    String method = 'GET',
    Map<String, String>? query,
    Map<String, dynamic>? body,
  }) async {
    final session = Supabase.instance.client.auth.currentSession;
    final token = session?.accessToken;
    if (token == null || token.isEmpty) {
      throw Exception('Your session has expired. Please sign in again.');
    }
    final base = apiBaseUrl.endsWith('/')
        ? apiBaseUrl.substring(0, apiBaseUrl.length - 1)
        : apiBaseUrl;
    final parsed = Uri.parse('$base$endpoint');
    final uri = parsed.replace(
      queryParameters: {...parsed.queryParameters, ...?query},
    );
    final headers = <String, String>{
      'Accept': 'application/json',
      'Authorization': 'Bearer $token',
      // Fastify rejects an empty request when JSON content-type is present.
      // Only declare JSON when we actually send a JSON body.
      if (body != null) 'Content-Type': 'application/json',
    };
    late http.Response response;
    try {
      switch (method.toUpperCase()) {
        case 'POST':
          response = await http.post(
            uri,
            headers: headers,
            body: body == null ? null : jsonEncode(body),
          );
          break;
        default:
          response = await http.get(uri, headers: headers);
      }
    } catch (error) {
      throw Exception(
        'Network error during ${method.toUpperCase()} $uri: $error. '
        'Check that the backend is running and the device can reach $apiBaseUrl.',
      );
    }
    final contentType = response.headers['content-type'] ?? '';
    dynamic payload;
    try {
      payload = contentType.contains('application/json')
          ? jsonDecode(response.body)
          : response.body;
    } catch (_) {
      payload = response.body;
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      String message =
          '${method.toUpperCase()} $uri failed with HTTP ${response.statusCode}.';
      if (payload is Map) {
        final rawMessage = payload['message'];
        if (rawMessage != null && rawMessage.toString().trim().isNotEmpty) {
          message = rawMessage.toString();
        }
      } else if (payload is String && payload.trim().isNotEmpty) {
        message = payload;
      }
      throw Exception('$message (endpoint: $endpoint)');
    }
    if (payload is! T) {
      throw Exception(
        'Unexpected response type from ${method.toUpperCase()} $uri. '
        'Expected $T but received ${payload.runtimeType}.',
      );
    }
    return payload;
  }

  // ---------------------------------------------------------------------------
  // DISCONNECT / DISPOSE
  // ---------------------------------------------------------------------------
  Future<void> disconnect() async {
    _manualDisconnect = true;
    _socketReady = false;
    _reconnectTimer?.cancel();
    _reconnectTimer = null;
    await _closeSocket();
  }

  Future<void> _closeSocket() async {
    final subscription = _socketSubscription;
    _socketSubscription = null;
    if (subscription != null) {
      await subscription.cancel();
    }
    final channel = _channel;
    _channel = null;
    _socketReady = false;
    if (channel != null) {
      try {
        await channel.sink.close();
      } catch (_) {}
    }
  }

  Future<void> dispose() async {
    if (_disposed) return;
    _disposed = true;
    _manualDisconnect = true;
    _socketReady = false;
    _reconnectTimer?.cancel();
    _reconnectTimer = null;
    await _closeSocket();
    await _events.close();
  }
}

class PosRealtimeEvent {
  final String type;
  final String? branchId;
  final dynamic order;
  final List<Map<String, dynamic>>? orders;
  final dynamic payment;
  final String? message;
  const PosRealtimeEvent({
    required this.type,
    this.branchId,
    this.order,
    this.orders,
    this.payment,
    this.message,
  });
  factory PosRealtimeEvent.fromJson(Map<String, dynamic> json) {
    final rawOrders = json['orders'];
    return PosRealtimeEvent(
      type: json['type']?.toString() ?? 'unknown',
      branchId: json['branch_id']?.toString(),
      order: json['order'],
      orders: rawOrders is List
          ? rawOrders
                .whereType<Map>()
                .map((item) => Map<String, dynamic>.from(item))
                .toList()
          : null,
      payment: json['payment'],
      message: json['message']?.toString(),
    );
  }
}

class PosBootstrap {
  final PosRestaurant? restaurant;
  final PosBranch? branch;
  final List<String> categories;
  final List<PosMenuItem> menuItems;
  final List<PosTable> tables;
  const PosBootstrap({
    this.restaurant,
    this.branch,
    required this.categories,
    required this.menuItems,
    required this.tables,
  });
  factory PosBootstrap.fromJson(Map<String, dynamic> json) {
    final restaurantJson = json['restaurant'];
    final branchJson = json['branch'];
    final rawTables = json['tables'];
    final rawMenu = json['menu'];
    final menuMap = rawMenu is Map
        ? Map<String, dynamic>.from(rawMenu)
        : <String, dynamic>{};
    final rawCategories = menuMap['categories'];
    final rawMenuItems = menuMap['items'];
    final categories = rawCategories is List
        ? rawCategories
              .whereType<Map>()
              .map((item) => Map<String, dynamic>.from(item))
              .map((item) => item['name']?.toString().trim() ?? '')
              .where((name) => name.isNotEmpty)
              .toList()
        : <String>[];
    final menuItems = rawMenuItems is List
        ? rawMenuItems
              .whereType<Map>()
              .map(
                (item) => PosMenuItem.fromJson(Map<String, dynamic>.from(item)),
              )
              .where((item) => item.id.isNotEmpty)
              .toList()
        : <PosMenuItem>[];
    final tables = rawTables is List
        ? rawTables
              .whereType<Map>()
              .map((item) => PosTable.fromJson(Map<String, dynamic>.from(item)))
              .where((table) => table.id.isNotEmpty)
              .toList()
        : <PosTable>[];
    return PosBootstrap(
      restaurant: restaurantJson is Map
          ? PosRestaurant.fromJson(Map<String, dynamic>.from(restaurantJson))
          : null,
      branch: branchJson is Map
          ? PosBranch.fromJson(Map<String, dynamic>.from(branchJson))
          : null,
      categories: categories,
      menuItems: menuItems,
      tables: tables,
    );
  }
}

class PosRestaurant {
  final String id;
  final String name;
  const PosRestaurant({required this.id, required this.name});
  factory PosRestaurant.fromJson(Map<String, dynamic> json) {
    return PosRestaurant(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Bombay Desk',
    );
  }
}

class PosBranch {
  final String id;
  final String name;
  const PosBranch({required this.id, required this.name});
  factory PosBranch.fromJson(Map<String, dynamic> json) {
    return PosBranch(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
    );
  }
}

class PosMenuItem {
  final String id;
  final String name;
  final String category;
  final double price;
  final double taxRate;
  const PosMenuItem({
    required this.id,
    required this.name,
    required this.category,
    required this.price,
    required this.taxRate,
  });
  factory PosMenuItem.fromJson(Map<String, dynamic> json) {
    final category = json['category'];
    final categoryName = category is Map ? category['name']?.toString() : null;
    return PosMenuItem(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Unnamed item',
      category: categoryName ?? 'Other',
      price: double.tryParse(json['price']?.toString() ?? '') ?? 0,
      taxRate:
          double.tryParse(
            json['tax_rate']?.toString() ?? json['tax']?.toString() ?? '5',
          ) ??
          5,
    );
  }
}

class PosTable {
  final String id;
  final String number;
  final String status;
  final int capacity;
  const PosTable({
    required this.id,
    required this.number,
    required this.status,
    required this.capacity,
  });
  factory PosTable.fromJson(Map<String, dynamic> json) {
    return PosTable(
      id: json['id']?.toString() ?? '',
      number:
          json['table_number']?.toString() ?? json['number']?.toString() ?? '',
      status: json['status']?.toString() ?? 'available',
      capacity: int.tryParse(json['capacity']?.toString() ?? '') ?? 4,
    );
  }
}

class PosCreateOrderItem {
  final String menuItemId;
  final String itemName;
  final int quantity;
  final double unitPrice;
  final double taxRate;
  final double discount;
  final String? notes;
  const PosCreateOrderItem({
    required this.menuItemId,
    required this.itemName,
    required this.quantity,
    required this.unitPrice,
    required this.taxRate,
    required this.discount,
    this.notes,
  });
  Map<String, dynamic> toJson() {
    return {
      'menu_item_id': menuItemId,
      'item_name': itemName,
      'quantity': quantity,
      'unit_price': unitPrice,
      'tax_rate': taxRate,
      'discount': discount,
      'notes': notes,
    };
  }
}

class PosOrder {
  final String id;
  final String orderNumber;
  final String status;
  final double total;
  final String? paymentStatus;
  final double paidAmount;
  final double remainingAmount;
  final String? paymentMethod;
  final String? tableId;
  final String? sessionId;
  final String? tableNumber;
  final String orderType;

  const PosOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.total,
    this.paymentStatus,
    this.paidAmount = 0,
    double? remainingAmount,
    this.paymentMethod,
    this.tableId,
    this.sessionId,
    this.tableNumber,
    this.orderType = 'dine_in',
  }) : remainingAmount = remainingAmount ?? total;

  String? get tableLabel {
    if (tableNumber != null && tableNumber!.isNotEmpty) {
      return 'Table $tableNumber';
    }
    if (tableId == null || tableId!.isEmpty) return null;
    return 'Table ${tableId!.substring(0, tableId!.length > 8 ? 8 : tableId!.length)}';
  }

  factory PosOrder.fromJson(Map<String, dynamic> json) {
    final rawTable = json['table'];
    final tableNumber = rawTable is Map
        ? rawTable['table_number']?.toString()
        : json['table_number']?.toString();

    return PosOrder(
      id: json['id']?.toString() ?? '',
      orderNumber: json['order_number']?.toString() ?? '',
      status: json['status']?.toString() ?? 'pending',
      total: double.tryParse(json['total']?.toString() ?? '') ?? 0,
      paymentStatus: json['payment_status']?.toString(),
      paidAmount:
          double.tryParse(
            json['paid_amount']?.toString() ?? json['paid']?.toString() ?? '',
          ) ??
          0,
      remainingAmount: double.tryParse(
        json['remaining_amount']?.toString() ??
            json['remaining']?.toString() ??
            '',
      ),
      paymentMethod: json['payment_method']?.toString(),
      tableId: json['table_id']?.toString(),
      sessionId: json['session_id']?.toString(),
      tableNumber: tableNumber,
      orderType:
          json['order_type']?.toString() ??
          (json['session_id'] != null ? 'dine_in' : 'takeaway'),
    );
  }
}

class PosPaymentResult {
  final bool success;
  final String message;
  final double total;
  final double paid;
  final double remaining;
  final double change;
  final String? paymentStatus;
  const PosPaymentResult({
    required this.success,
    required this.message,
    required this.total,
    required this.paid,
    required this.remaining,
    required this.change,
    this.paymentStatus,
  });
  factory PosPaymentResult.fromJson(Map<String, dynamic> json) {
    return PosPaymentResult(
      success: json['success'] == true,
      message: json['message']?.toString() ?? 'Payment completed.',
      total: double.tryParse(json['total']?.toString() ?? '') ?? 0,
      paid: double.tryParse(json['paid']?.toString() ?? '') ?? 0,
      remaining: double.tryParse(json['remaining']?.toString() ?? '') ?? 0,
      change: double.tryParse(json['change']?.toString() ?? '') ?? 0,
      paymentStatus: json['payment_status']?.toString(),
    );
  }
}

class PosPrintItem {
  final String name;
  final int quantity;
  final String? note;
  const PosPrintItem({required this.name, required this.quantity, this.note});
  Map<String, dynamic> toJson() {
    return {'name': name, 'quantity': quantity, 'note': note};
  }
}

class PosBillItem {
  final String name;
  final int quantity;
  final double unitPrice;
  final double total;
  final String? note;
  const PosBillItem({
    required this.name,
    required this.quantity,
    required this.unitPrice,
    required this.total,
    this.note,
  });
  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'quantity': quantity,
      'unitPrice': unitPrice,
      'total': total,
      'note': note,
    };
  }
}
