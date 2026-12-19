class Agent {
  const Agent({
    required this.agentId,
    required this.deviceId,
    required this.restaurantId,
    required this.branchId,
    required this.name,
    required this.platform,
    required this.restaurantName,
    required this.branchName,
    required this.branchCode,
  });

  final String agentId;
  final String deviceId;

  // Internal IDs used by the backend.
  final String restaurantId;
  final String? branchId;

  // Human-readable information for the UI.
  final String name;
  final String platform;
  final String restaurantName;
  final String branchName;
  final String branchCode;

  factory Agent.fromJson(
    Map<String, dynamic> json, {
    Map<String, dynamic>? restaurant,
    Map<String, dynamic>? branch,
  }) {
    return Agent(
      agentId: json['agentId']?.toString() ?? '',
      deviceId: json['deviceId']?.toString() ?? '',
      restaurantId:
          json['restaurantId']?.toString() ?? '',
      branchId: json['branchId']?.toString(),
      name: json['name']?.toString() ?? '',
      platform: json['platform']?.toString() ?? '',
      restaurantName:
          restaurant?['name']?.toString() ?? '',
      branchName:
          branch?['name']?.toString() ?? '',
      branchCode:
          branch?['code']?.toString() ?? '',
    );
  }
}

class PairingResult {
  const PairingResult({
    required this.agent,
    required this.credential,
    required this.websocketUrl,
  });

  final Agent agent;
  final String credential;
  final String websocketUrl;

  factory PairingResult.fromJson(
    Map<String, dynamic> json,
  ) {
    final agentJson = json['agent'];

    if (agentJson is! Map) {
      throw const FormatException(
        'Invalid pairing response: agent is missing.',
      );
    }

    final restaurantJson = json['restaurant'];

    if (restaurantJson is! Map) {
      throw const FormatException(
        'Invalid pairing response: restaurant is missing.',
      );
    }

    final branchJson = json['branch'];

    if (branchJson is! Map) {
      throw const FormatException(
        'Invalid pairing response: branch is missing.',
      );
    }

    final apiJson = json['api'];

    if (apiJson is! Map) {
      throw const FormatException(
        'Invalid pairing response: api is missing.',
      );
    }

    final credential =
        json['credential']?.toString();

    if (credential == null ||
        credential.isEmpty) {
      throw const FormatException(
        'Invalid pairing response: credential is missing.',
      );
    }

    final websocketUrl =
        apiJson['websocketUrl']?.toString();

    if (websocketUrl == null ||
        websocketUrl.isEmpty) {
      throw const FormatException(
        'Invalid pairing response: websocketUrl is missing.',
      );
    }

    return PairingResult(
      agent: Agent.fromJson(
        Map<String, dynamic>.from(agentJson),
        restaurant:
            Map<String, dynamic>.from(
          restaurantJson,
        ),
        branch:
            Map<String, dynamic>.from(
          branchJson,
        ),
      ),
      credential: credential,
      websocketUrl: websocketUrl,
    );
  }
}