class AppConfig {
  const AppConfig._();

  /// Development backend running on the local LAN.
  ///
  /// IMPORTANT:
  /// Keep these development values out of production builds.
  static const String apiBaseUrl = 'http://192.168.0.123:4000';

  static const String apiPrefix = '/api/v1';

  static const String printAgentPairEndpoint = '$apiPrefix/print-agent/pair';

  static const String printAgentWebSocketUrl =
      'ws://192.168.0.123:4000/ws/print-agent';

  static const String defaultAgentName = 'Bombay Desk Print Agent';
}
