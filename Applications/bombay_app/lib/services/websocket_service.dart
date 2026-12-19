import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

enum ConnectionStatus { connected, connecting, disconnected, error }

/// WebSocket client for the Bombay Desk POS application.
///
/// This connection is ONLY for POS realtime events.
/// It is separate from the Print Agent WebSocket.
///
/// POS connection:
///   Supabase session
///        ↓
///   /api/v1/ws/pos
///        ↓
///   Backend authenticates token + validates branch
///        ↓
///   connection.ready
///        ↓
///   Branch realtime events
class WebSocketService {
  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _socketSubscription;
  Timer? _reconnectTimer;

  final StreamController<ConnectionStatus> _statusController =
      StreamController<ConnectionStatus>.broadcast();

  final StreamController<Map<String, dynamic>> _messageController =
      StreamController<Map<String, dynamic>>.broadcast();

  ConnectionStatus _connectionStatus = ConnectionStatus.disconnected;

  bool _disposed = false;
  bool _manualDisconnect = false;

  String? _branchId;
  String? _restaurantId;
  String? _websocketUrl;

  String? get branchId => _branchId;
  String? get restaurantId => _restaurantId;

  ConnectionStatus get connectionStatus => _connectionStatus;

  Stream<ConnectionStatus> get status => _statusController.stream;

  Stream<Map<String, dynamic>> get messages => _messageController.stream;

  bool get isConnected => _connectionStatus == ConnectionStatus.connected;

  // ===========================================================================
  // CONNECT
  // ===========================================================================

  Future<void> connect({
    required String websocketUrl,
    required String branchId,
    String? restaurantId,
  }) async {
    if (_disposed) return;

    final normalizedBranchId = branchId.trim();

    if (normalizedBranchId.isEmpty) {
      throw StateError('Branch ID is required.');
    }

    _branchId = normalizedBranchId;
    _restaurantId = restaurantId?.trim();
    _websocketUrl = _normalizeWebSocketUrl(websocketUrl);

    if (_websocketUrl == null || _websocketUrl!.isEmpty) {
      throw StateError('WebSocket URL is missing.');
    }

    _manualDisconnect = false;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    await _open();
  }

  // ===========================================================================
  // OPEN SOCKET
  // ===========================================================================

  Future<void> _open() async {
    if (_disposed || _manualDisconnect) {
      return;
    }

    final branchId = _branchId;
    final websocketUrl = _websocketUrl;

    if (branchId == null || branchId.isEmpty) {
      debugPrint('❌ POS WebSocket: branch ID is missing.');
      return;
    }

    if (websocketUrl == null || websocketUrl.isEmpty) {
      debugPrint('❌ POS WebSocket: WebSocket URL is missing.');
      return;
    }

    await _cleanupSocket();

    _setStatus(ConnectionStatus.connecting);

    try {
      final session = Supabase.instance.client.auth.currentSession;

      if (session == null) {
        throw StateError('No authenticated Supabase session.');
      }

      final accessToken = session.accessToken;

      if (accessToken.isEmpty) {
        throw StateError('Supabase access token is missing.');
      }

      final uri = Uri.parse(websocketUrl);

      if (uri.scheme != 'ws' && uri.scheme != 'wss') {
        throw FormatException('Invalid WebSocket URL. Use ws:// or wss://');
      }

      // The backend authenticates the POS socket directly from:
      //
      // /api/v1/ws/pos?branch_id=<BRANCH_ID>&token=<SUPABASE_ACCESS_TOKEN>
      //
      // IMPORTANT:
      // Do NOT send pos.connect after the socket opens.
      // The backend validates the token and branch during the WebSocket
      // connection itself and then sends connection.ready.

      final queryParameters = <String, String>{
        ...uri.queryParameters,
        'branch_id': branchId,
        'token': accessToken,
      };

      final authenticatedUri = uri.replace(queryParameters: queryParameters);

      debugPrint('========== POS DASHBOARD WS ==========');
      debugPrint('WS URL: ${_safeWebSocketUrl(authenticatedUri)}');
      debugPrint('Branch ID: $branchId');
      debugPrint('Restaurant ID: ${_restaurantId ?? '-'}');
      debugPrint('Supabase Session: FOUND');
      debugPrint('🔌 POS WebSocket connecting...');

      final channel = WebSocketChannel.connect(authenticatedUri);

      _channel = channel;

      _socketSubscription = channel.stream.listen(
        _handleMessage,
        onError: (Object error, StackTrace stackTrace) {
          _handleSocketError(error, stackTrace);
        },
        onDone: _handleSocketDone,
        cancelOnError: false,
      );

      await channel.ready;

      if (_disposed || _manualDisconnect || _channel != channel) {
        return;
      }

      // Transport is ready, but the backend has not yet confirmed
      // branch authentication. Keep status as connecting until
      // connection.ready is received.
      debugPrint('🔌 POS WebSocket transport connected');
      debugPrint('⏳ Waiting for backend connection.ready...');
    } catch (error, stackTrace) {
      if (_disposed || _manualDisconnect) {
        return;
      }

      debugPrint('❌ POS WebSocket connection failed: $error');
      debugPrintStack(stackTrace: stackTrace);

      _setStatus(ConnectionStatus.error);

      await _cleanupSocket();
      _scheduleReconnect();
    }
  }

  // ===========================================================================
  // MESSAGE
  // ===========================================================================

  void _handleMessage(dynamic rawMessage) {
    if (_disposed) return;

    try {
      final decoded = jsonDecode(rawMessage.toString());

      if (decoded is! Map) {
        debugPrint('⚠️ POS WebSocket received non-object message.');
        return;
      }

      final message = Map<String, dynamic>.from(decoded);

      final type = message['type']?.toString();

      debugPrint('📨 POS WS ← ${type ?? 'unknown'}');

      switch (type) {
        // ---------------------------------------------------------------------
        // Backend accepted the authenticated branch connection.
        // ---------------------------------------------------------------------
        case 'connection.ready':
          debugPrint('✅ POS WebSocket connection ready');

          _setStatus(ConnectionStatus.connected);

          _emitMessage(message);
          break;

        // ---------------------------------------------------------------------
        // Backend rejected authentication / branch validation.
        // ---------------------------------------------------------------------
        case 'connection.error':
          final errorMessage = _extractErrorMessage(message);

          debugPrint(
            '❌ POS WebSocket error: '
            '${errorMessage ?? 'Unknown connection error'}',
          );

          _emitMessage(message);

          _setStatus(ConnectionStatus.error);

          // The backend normally closes the socket after a connection
          // error. Closing here also guarantees reconnect logic is triggered
          // if the server keeps the transport open.
          _cleanupSocket().whenComplete(_scheduleReconnect);
          break;

        // ---------------------------------------------------------------------
        // Realtime POS events.
        //
        // Do not hardcode only a small set of event names here. Forward all
        // backend events to the application so POS, kitchen, dashboard,
        // orders and tables can consume the events they need.
        // ---------------------------------------------------------------------
        case 'dashboard.sync':
          debugPrint('📊 Dashboard sync event received');
          _emitMessage(message);
          break;

        case 'orders.sync':
          debugPrint('📦 Orders sync event received');
          _emitMessage(message);
          break;

        case 'tables.sync':
          debugPrint('🪑 Tables sync event received');
          _emitMessage(message);
          break;

        case 'order.created':
        case 'order.confirmed':
        case 'order.preparing':
        case 'order.ready':
        case 'order.served':
        case 'order.cancelled':
          debugPrint('📦 POS order event: $type');
          _emitMessage(message);
          break;

        case 'table.updated':
        case 'table.occupied':
        case 'table.available':
          debugPrint('🪑 POS table event: $type');
          _emitMessage(message);
          break;

        // ---------------------------------------------------------------------
        // Optional heartbeat responses.
        // ---------------------------------------------------------------------
        case 'pong':
          debugPrint('🏓 POS WebSocket pong');
          _emitMessage(message);
          break;

        case 'heartbeat_ack':
          debugPrint('💓 POS WebSocket heartbeat acknowledged');
          _emitMessage(message);
          break;

        // ---------------------------------------------------------------------
        // Any future backend event is forwarded instead of being discarded.
        // ---------------------------------------------------------------------
        default:
          debugPrint('📨 POS WS event: ${type ?? 'unknown'}');
          _emitMessage(message);
          break;
      }
    } catch (error, stackTrace) {
      debugPrint('❌ Failed to parse POS WebSocket message: $error');
      debugPrintStack(stackTrace: stackTrace);
    }
  }

  // ===========================================================================
  // SOCKET ERROR
  // ===========================================================================

  void _handleSocketError(Object error, StackTrace stackTrace) {
    if (_disposed || _manualDisconnect) {
      return;
    }

    debugPrint('❌ POS WebSocket error: $error');
    debugPrintStack(stackTrace: stackTrace);

    _setStatus(ConnectionStatus.error);

    _scheduleReconnect();
  }

  // ===========================================================================
  // SOCKET CLOSED
  // ===========================================================================

  void _handleSocketDone() {
    if (_disposed || _manualDisconnect) {
      return;
    }

    debugPrint('⚠️ POS WebSocket disconnected');

    _setStatus(ConnectionStatus.disconnected);

    _scheduleReconnect();
  }

  // ===========================================================================
  // RECONNECT
  // ===========================================================================

  void _scheduleReconnect() {
    if (_disposed || _manualDisconnect) {
      return;
    }

    if (_reconnectTimer?.isActive == true) {
      return;
    }

    debugPrint('🔄 POS WebSocket reconnecting in 3 seconds...');

    _reconnectTimer = Timer(const Duration(seconds: 3), () {
      _reconnectTimer = null;

      if (!_disposed && !_manualDisconnect) {
        _open();
      }
    });
  }

  // ===========================================================================
  // SEND
  // ===========================================================================

  void _send(Map<String, dynamic> message) {
    if (_disposed) {
      return;
    }

    final channel = _channel;

    if (channel == null || _connectionStatus != ConnectionStatus.connected) {
      debugPrint('⚠️ POS WebSocket send skipped: not connected.');
      return;
    }

    try {
      channel.sink.add(jsonEncode(message));
    } catch (error, stackTrace) {
      debugPrint('❌ Failed to send POS WebSocket message: $error');
      debugPrintStack(stackTrace: stackTrace);

      _setStatus(ConnectionStatus.error);
    }
  }

  // ===========================================================================
  // PUBLIC SEND
  // ===========================================================================

  void sendMessage(Map<String, dynamic> message) {
    _send(message);
  }

  // ===========================================================================
  // REQUEST DASHBOARD SYNC
  // ===========================================================================

  void requestDashboardSync() {
    _send({
      'type': 'dashboard.sync',
      'payload': {'branchId': _branchId},
    });
  }

  // ===========================================================================
  // REQUEST TABLE SYNC
  // ===========================================================================

  void requestTableSync() {
    _send({
      'type': 'tables.sync',
      'payload': {'branchId': _branchId},
    });
  }

  // ===========================================================================
  // REQUEST ORDER SYNC
  // ===========================================================================

  void requestOrderSync() {
    _send({
      'type': 'orders.sync',
      'payload': {'branchId': _branchId},
    });
  }

  // ===========================================================================
  // DISCONNECT
  // ===========================================================================

  Future<void> disconnect() async {
    _manualDisconnect = true;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    await _cleanupSocket();

    if (!_disposed) {
      _setStatus(ConnectionStatus.disconnected);
    }
  }

  // ===========================================================================
  // RECONNECT
  // ===========================================================================

  Future<void> reconnect() async {
    if (_disposed) return;

    _manualDisconnect = false;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    await _open();
  }

  // ===========================================================================
  // CLEANUP
  // ===========================================================================

  Future<void> _cleanupSocket() async {
    final subscription = _socketSubscription;
    _socketSubscription = null;

    if (subscription != null) {
      try {
        await subscription.cancel();
      } catch (error) {
        debugPrint('⚠️ Failed to cancel POS WebSocket subscription: $error');
      }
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

  // ===========================================================================
  // STATUS
  // ===========================================================================

  void _setStatus(ConnectionStatus status) {
    if (_connectionStatus == status) {
      return;
    }

    _connectionStatus = status;

    debugPrint('🔌 POS WebSocket status: $status');

    if (!_statusController.isClosed) {
      _statusController.add(status);
    }
  }

  // ===========================================================================
  // MESSAGE EMITTER
  // ===========================================================================

  void _emitMessage(Map<String, dynamic> message) {
    if (_messageController.isClosed) {
      return;
    }

    _messageController.add(message);
  }

  // ===========================================================================
  // ERROR MESSAGE
  // ===========================================================================

  String? _extractErrorMessage(Map<String, dynamic> message) {
    final topLevelMessage = message['message']?.toString().trim();

    if (topLevelMessage != null && topLevelMessage.isNotEmpty) {
      return topLevelMessage;
    }

    final payload = message['payload'];

    if (payload is Map) {
      final payloadMessage = payload['message']?.toString().trim();

      if (payloadMessage != null && payloadMessage.isNotEmpty) {
        return payloadMessage;
      }

      final payloadError = payload['error']?.toString().trim();

      if (payloadError != null && payloadError.isNotEmpty) {
        return payloadError;
      }
    }

    final error = message['error']?.toString().trim();

    if (error != null && error.isNotEmpty) {
      return error;
    }

    return null;
  }

  // ===========================================================================
  // URL
  // ===========================================================================

  String _normalizeWebSocketUrl(String value) {
    var url = value.trim();

    while (url.endsWith('/')) {
      url = url.substring(0, url.length - 1);
    }

    return url;
  }

  String _safeWebSocketUrl(Uri uri) {
    final safeQuery = <String, String>{...uri.queryParameters};

    if (safeQuery.containsKey('token')) {
      safeQuery['token'] = '***';
    }

    return uri.replace(queryParameters: safeQuery).toString();
  }

  // ===========================================================================
  // DISPOSE
  // ===========================================================================

  Future<void> dispose() async {
    if (_disposed) {
      return;
    }

    _disposed = true;
    _manualDisconnect = true;

    _reconnectTimer?.cancel();
    _reconnectTimer = null;

    await _cleanupSocket();

    await _statusController.close();
    await _messageController.close();
  }
}
