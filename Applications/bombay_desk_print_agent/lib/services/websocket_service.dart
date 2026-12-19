import 'dart:async';
import 'dart:convert';

import 'package:logger/logger.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../core/config/app_config.dart';

enum ConnectionStatus { disconnected, connecting, connected, error }

class WebSocketService {
  WebSocketService({Logger? logger}) : _logger = logger ?? Logger();

  final Logger _logger;

  WebSocketChannel? _channel;

  final StreamController<Map<String, dynamic>> _messages =
      StreamController<Map<String, dynamic>>.broadcast();

  final StreamController<ConnectionStatus> _status =
      StreamController<ConnectionStatus>.broadcast();

  Stream<Map<String, dynamic>> get messages => _messages.stream;

  Stream<ConnectionStatus> get status => _status.stream;

  ConnectionStatus _connectionStatus = ConnectionStatus.disconnected;

  ConnectionStatus get connectionStatus => _connectionStatus;

  bool _authenticationFailed = false;

  Future<void> connect({
    required String credential,
    required String agentId,
    required String deviceId,
    required String restaurantId,
    String? branchId,
    required String name,
    required String platform,
    String? websocketUrl,
  }) async {
    if (_connectionStatus == ConnectionStatus.connected ||
        _connectionStatus == ConnectionStatus.connecting) {
      _logger.w('Print Agent connection already active.');
      return;
    }

    _authenticationFailed = false;
    _setStatus(ConnectionStatus.connecting);

    try {
      final uri = Uri.parse(
        websocketUrl?.isNotEmpty == true
            ? websocketUrl!
            : AppConfig.printAgentWebSocketUrl,
      );

      _logger.i('Connecting to Print Agent WebSocket: $uri');

      final channel = WebSocketChannel.connect(uri);

      _channel = channel;

      await channel.ready;

      _logger.i('Print Agent WebSocket handshake successful.');

      channel.stream.listen(
        _handleMessage,
        onError: (Object error, StackTrace stackTrace) {
          _logger.e(
            'Print Agent WebSocket error.',
            error: error,
            stackTrace: stackTrace,
          );

          _setStatus(ConnectionStatus.error);
        },
        onDone: () {
          _logger.w('Print Agent WebSocket disconnected.');

          if (!_authenticationFailed &&
              _connectionStatus != ConnectionStatus.error) {
            _setStatus(ConnectionStatus.disconnected);
          }
        },
        cancelOnError: false,
      );

      _logger.i('Sending registration request to backend.');

      registerAgent(
        credential: credential,
        agentId: agentId,
        deviceId: deviceId,
        restaurantId: restaurantId,
        branchId: branchId,
        name: name,
        platform: platform,
      );
    } catch (error, stackTrace) {
      _logger.e(
        'Failed to connect or register Print Agent.',
        error: error,
        stackTrace: stackTrace,
      );

      _setStatus(ConnectionStatus.error);

      rethrow;
    }
  }

  void registerAgent({
    required String credential,
    required String agentId,
    required String deviceId,
    required String restaurantId,
    String? branchId,
    required String name,
    required String platform,
  }) {
    _logger.i('Sending agent.register for agent: $agentId');

    send({
      'type': 'agent.register',
      'payload': {
        'credential': credential,
        'agentId': agentId,
        'deviceId': deviceId,
        'restaurantId': restaurantId,
        'branchId': branchId,
        'name': name,
        'platform': platform,
        'printers': <Map<String, dynamic>>[],
      },
    });
  }

  void send(Map<String, dynamic> message) {
    final channel = _channel;

    if (channel == null) {
      throw StateError('Print Agent WebSocket is not connected.');
    }

    _logger.i('Sending WebSocket message: ${message['type']}');

    channel.sink.add(jsonEncode(message));
  }

  void _handleMessage(dynamic rawMessage) {
    try {
      final decoded = jsonDecode(rawMessage.toString());

      if (decoded is! Map) {
        _logger.w('Ignoring non-object WebSocket message.');
        return;
      }

      final message = Map<String, dynamic>.from(decoded);

      final type = message['type']?.toString();

      _logger.i('WebSocket message received: $type');

      switch (type) {
        case 'agent.registered':
          _authenticationFailed = false;

          _logger.i('Print Agent authenticated successfully.');

          _setStatus(ConnectionStatus.connected);
          break;

        case 'agent.auth_failed':
          _authenticationFailed = true;

          final payload = message['payload'];

          final errorMessage = payload is Map
              ? payload['message']?.toString()
              : null;

          _logger.e(
            'Print Agent authentication failed: '
            '${errorMessage ?? 'Unknown authentication error.'}',
          );

          _setStatus(ConnectionStatus.error);
          break;

        case 'agent.error':
          final payload = message['payload'];

          final errorMessage = payload is Map
              ? payload['message']?.toString()
              : null;

          _logger.e(
            'Print Agent error: '
            '${errorMessage ?? 'Unknown agent error.'}',
          );
          break;
      }

      if (!_messages.isClosed) {
        _messages.add(message);
      }
    } catch (error, stackTrace) {
      _logger.e(
        'Failed to parse WebSocket message.',
        error: error,
        stackTrace: stackTrace,
      );
    }
  }

  void _setStatus(ConnectionStatus status) {
    _connectionStatus = status;

    if (!_status.isClosed) {
      _status.add(status);
    }
  }

  Future<void> disconnect() async {
    final channel = _channel;

    _channel = null;
    _authenticationFailed = false;

    if (channel != null) {
      await channel.sink.close();
    }

    _setStatus(ConnectionStatus.disconnected);
  }

  Future<void> dispose() async {
    await disconnect();

    await _messages.close();
    await _status.close();
  }
}
