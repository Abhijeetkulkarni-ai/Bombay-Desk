import 'dart:async';
import 'dart:convert';

import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../core/config/api_config.dart';

class KitchenService {
  KitchenService();

  static const Duration _reconnectDelay = Duration(seconds: 3);

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _socketSubscription;
  Timer? _reconnectTimer;

  final StreamController<KitchenRealtimeEvent> _eventsController =
      StreamController<KitchenRealtimeEvent>.broadcast();

  String? _branchId;

  bool _disposed = false;
  bool _manualDisconnect = false;
  bool _socketReady = false;

  Completer<void>? _connectionCompleter;

  Stream<KitchenRealtimeEvent> get events => _eventsController.stream;

  bool get isConnected => _socketReady;

  String? get branchId => _branchId;

  // ------------------------------------------------------------
  // CONNECTION
  // ------------------------------------------------------------

  Future<void> connect(String branchId) async {
    if (branchId.trim().isEmpty) {
      throw ArgumentError.value(
        branchId,
        'branchId',
        'Branch ID cannot be empty',
      );
    }

    _branchId = branchId;
    _manualDisconnect = false;

    await _openSocket();
  }

  Future<void> disconnect() async {
    _manualDisconnect = true;
    _socketReady = false;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    _completeConnectionWithError(StateError('Kitchen WebSocket disconnected.'));

    await _closeSocket();
  }

  // ------------------------------------------------------------
  // KITCHEN COMMANDS
  // ------------------------------------------------------------

  /// Request the current kitchen order snapshot.
  Future<void> sync() async {
    await _sendCommand(type: 'kitchen.sync', payload: {'branch_id': _branchId});
  }

  /// Confirm an order in the kitchen.
  Future<void> confirmOrder(String orderId) async {
    _validateOrderId(orderId);

    await _sendCommand(type: 'kitchen.confirm', payload: {'order_id': orderId});
  }

  /// Move order to preparing.
  Future<void> startPreparing(String orderId) async {
    await updateStatus(orderId, 'preparing');
  }

  /// Move order to ready.
  Future<void> markReady(String orderId) async {
    await updateStatus(orderId, 'ready');
  }

  /// Update kitchen order status.
  Future<void> updateStatus(String orderId, String status) async {
    _validateOrderId(orderId);

    const validStatuses = {'preparing', 'ready'};

    if (!validStatuses.contains(status)) {
      throw ArgumentError.value(
        status,
        'status',
        'Status must be preparing or ready.',
      );
    }

    await _sendCommand(
      type: 'kitchen.status',
      payload: {'order_id': orderId, 'status': status},
    );
  }

  /// Mark order as served.
  Future<void> serveOrder(String orderId) async {
    _validateOrderId(orderId);

    await _sendCommand(type: 'kitchen.serve', payload: {'order_id': orderId});
  }

  // ------------------------------------------------------------
  // WEBSOCKET
  // ------------------------------------------------------------

  Future<void> _openSocket() async {
    if (_disposed || _branchId == null) {
      return;
    }

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    await _closeSocket();

    final session = Supabase.instance.client.auth.currentSession;

    final accessToken = session?.accessToken;

    if (accessToken == null || accessToken.isEmpty) {
      final error = StateError('No active Supabase session.');

      _emit(KitchenRealtimeEvent.error(message: error.toString()));

      throw error;
    }

    final baseUri = Uri.parse(ApiConfig.baseUrl);

    final websocketScheme = baseUri.scheme.toLowerCase() == 'https'
        ? 'wss'
        : 'ws';

    final websocketPath = '${baseUri.path}/kitchen/ws'.replaceAll('//', '/');

    final socketUri = Uri(
      scheme: websocketScheme,
      host: baseUri.host,
      port: baseUri.hasPort ? baseUri.port : null,
      path: websocketPath,
      queryParameters: {'branch_id': _branchId!, 'access_token': accessToken},
    );

    final completer = Completer<void>();

    _connectionCompleter = completer;

    try {
      final channel = WebSocketChannel.connect(socketUri);

      _channel = channel;

      _socketSubscription = channel.stream.listen(
        _handleMessage,
        onError: (Object error, StackTrace stackTrace) {
          _handleSocketError(error);
        },
        onDone: _handleSocketDone,
        cancelOnError: false,
      );

      await completer.future;
    } catch (error) {
      if (identical(_connectionCompleter, completer)) {
        _connectionCompleter = null;
      }

      _socketReady = false;

      if (!_manualDisconnect && !_disposed) {
        _scheduleReconnect();
      }

      rethrow;
    }
  }

  Future<void> _waitForConnection() async {
    if (_socketReady) {
      return;
    }

    final existingConnection = _connectionCompleter;

    if (existingConnection != null) {
      await existingConnection.future;
      return;
    }

    if (_branchId == null) {
      throw StateError('Kitchen branch is not configured.');
    }

    await _openSocket();
  }

  Future<void> _sendCommand({
    required String type,
    required Map<String, dynamic> payload,
  }) async {
    await _waitForConnection();

    final channel = _channel;

    if (!_socketReady || channel == null) {
      throw StateError('Kitchen WebSocket is not connected.');
    }

    final requestId = 'kitchen-${DateTime.now().microsecondsSinceEpoch}';

    final message = {'type': type, 'request_id': requestId, ...payload};

    channel.sink.add(jsonEncode(message));
  }

  // ------------------------------------------------------------
  // MESSAGE HANDLING
  // ------------------------------------------------------------

  void _handleMessage(dynamic rawMessage) {
    try {
      final dynamic decoded;

      if (rawMessage is String) {
        decoded = jsonDecode(rawMessage);
      } else {
        decoded = rawMessage;
      }

      if (decoded is! Map) {
        return;
      }

      final message = Map<String, dynamic>.from(decoded);

      final incomingBranch = message['branch_id']?.toString();

      if (incomingBranch != null &&
          _branchId != null &&
          incomingBranch != _branchId) {
        return;
      }

      final type = message['type']?.toString();

      if (type == null || type.isEmpty) {
        return;
      }

      // --------------------------------------------------------
      // CONNECTION READY
      // --------------------------------------------------------

      if (type == 'connection.ready') {
        _socketReady = true;

        _completeConnection();

        _emit(
          KitchenRealtimeEvent.snapshot(
            branchId: _branchId,
            orders: _extractOrders(message),
            raw: message,
          ),
        );

        return;
      }

      // --------------------------------------------------------
      // KITCHEN SNAPSHOT
      // --------------------------------------------------------

      if (type == 'kitchen.snapshot') {
        _emit(
          KitchenRealtimeEvent.snapshot(
            branchId: _branchId,
            orders: _extractOrders(message),
            raw: message,
          ),
        );

        return;
      }

      // --------------------------------------------------------
      // ORDER CONFIRMED
      // --------------------------------------------------------

      if (type == 'order.confirmed') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderConfirmed(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // ORDER PREPARING
      // --------------------------------------------------------

      if (type == 'order.preparing') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderPreparing(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // ORDER READY
      // --------------------------------------------------------

      if (type == 'order.ready') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderReady(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // ORDER SERVED
      // --------------------------------------------------------

      if (type == 'order.served') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderServed(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // ORDER CANCELLED
      // --------------------------------------------------------

      if (type == 'order.cancelled') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderCancelled(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // ORDER UPDATED
      // --------------------------------------------------------

      if (type == 'order.updated' || type == 'kitchen.updated') {
        final order = _extractOrder(message);

        if (order != null) {
          _emit(
            KitchenRealtimeEvent.orderUpdated(
              branchId: _branchId,
              order: order,
              raw: message,
            ),
          );
        }

        return;
      }

      // --------------------------------------------------------
      // UNKNOWN EVENT
      // --------------------------------------------------------

      _emit(
        KitchenRealtimeEvent.other(
          type: type,
          branchId: _branchId,
          data: message,
        ),
      );
    } catch (error) {
      _emit(
        KitchenRealtimeEvent.error(
          message: 'Invalid Kitchen WebSocket message: $error',
        ),
      );
    }
  }

  // ------------------------------------------------------------
  // SOCKET LIFECYCLE
  // ------------------------------------------------------------

  void _handleSocketError(Object error) {
    _socketReady = false;

    _completeConnectionWithError(error);

    _emit(
      KitchenRealtimeEvent.error(message: 'Kitchen WebSocket error: $error'),
    );

    if (!_manualDisconnect && !_disposed) {
      _scheduleReconnect();
    }
  }

  void _handleSocketDone() {
    _socketReady = false;

    _completeConnectionWithError(StateError('Kitchen WebSocket closed.'));

    _channel = null;
    _socketSubscription = null;

    if (!_manualDisconnect && !_disposed) {
      _scheduleReconnect();
    }
  }

  void _completeConnection() {
    final completer = _connectionCompleter;

    if (completer != null && !completer.isCompleted) {
      completer.complete();
    }

    _connectionCompleter = null;
  }

  void _completeConnectionWithError(Object error) {
    final completer = _connectionCompleter;

    if (completer != null && !completer.isCompleted) {
      completer.completeError(error);
    }

    _connectionCompleter = null;
  }

  void _scheduleReconnect() {
    if (_reconnectTimer != null ||
        _manualDisconnect ||
        _disposed ||
        _branchId == null) {
      return;
    }

    _reconnectTimer = Timer(_reconnectDelay, () async {
      _reconnectTimer = null;

      if (_manualDisconnect || _disposed || _branchId == null) {
        return;
      }

      try {
        await _openSocket();
      } catch (_) {
        if (!_manualDisconnect && !_disposed) {
          _scheduleReconnect();
        }
      }
    });
  }

  Future<void> _closeSocket() async {
    _socketReady = false;

    final subscription = _socketSubscription;

    _socketSubscription = null;

    if (subscription != null) {
      await subscription.cancel();
    }

    final channel = _channel;

    _channel = null;

    if (channel != null) {
      try {
        await channel.sink.close();
      } catch (_) {
        // Socket may already be closed.
      }
    }
  }

  // ------------------------------------------------------------
  // HELPERS
  // ------------------------------------------------------------

  List<Map<String, dynamic>> _extractOrders(Map<String, dynamic> message) {
    final rawOrders = message['orders'];

    if (rawOrders is! List) {
      return const [];
    }

    return rawOrders
        .whereType<Map>()
        .map((order) => Map<String, dynamic>.from(order))
        .toList();
  }

  Map<String, dynamic>? _extractOrder(Map<String, dynamic> message) {
    final rawOrder = message['order'];

    if (rawOrder is Map) {
      return Map<String, dynamic>.from(rawOrder);
    }

    return null;
  }

  void _validateOrderId(String orderId) {
    if (orderId.trim().isEmpty) {
      throw ArgumentError.value(
        orderId,
        'orderId',
        'Order ID cannot be empty.',
      );
    }
  }

  void _emit(KitchenRealtimeEvent event) {
    if (!_eventsController.isClosed) {
      _eventsController.add(event);
    }
  }

  // ------------------------------------------------------------
  // DISPOSE
  // ------------------------------------------------------------

  Future<void> dispose() async {
    if (_disposed) {
      return;
    }

    _disposed = true;
    _manualDisconnect = true;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    _completeConnectionWithError(StateError('KitchenService disposed.'));

    await _closeSocket();

    await _eventsController.close();
  }
}

// ============================================================
// REALTIME EVENT
// ============================================================

enum KitchenRealtimeEventType {
  snapshot,
  orderConfirmed,
  orderPreparing,
  orderReady,
  orderServed,
  orderCancelled,
  orderUpdated,
  other,
  error,
}

class KitchenRealtimeEvent {
  final KitchenRealtimeEventType type;

  final String? branchId;

  final List<Map<String, dynamic>> orders;

  final Map<String, dynamic>? order;

  final Map<String, dynamic>? data;

  final String? message;

  final Map<String, dynamic>? raw;

  const KitchenRealtimeEvent._({
    required this.type,
    this.branchId,
    this.orders = const [],
    this.order,
    this.data,
    this.message,
    this.raw,
  });

  factory KitchenRealtimeEvent.snapshot({
    required List<Map<String, dynamic>> orders,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.snapshot,
      branchId: branchId,
      orders: orders,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderConfirmed({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderConfirmed,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderPreparing({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderPreparing,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderReady({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderReady,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderServed({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderServed,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderCancelled({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderCancelled,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.orderUpdated({
    required Map<String, dynamic> order,
    String? branchId,
    Map<String, dynamic>? raw,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.orderUpdated,
      branchId: branchId,
      order: order,
      raw: raw,
    );
  }

  factory KitchenRealtimeEvent.other({
    required String type,
    String? branchId,
    required Map<String, dynamic> data,
  }) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.other,
      branchId: branchId,
      data: {'type': type, ...data},
    );
  }

  factory KitchenRealtimeEvent.error({required String message}) {
    return KitchenRealtimeEvent._(
      type: KitchenRealtimeEventType.error,
      message: message,
    );
  }
}
