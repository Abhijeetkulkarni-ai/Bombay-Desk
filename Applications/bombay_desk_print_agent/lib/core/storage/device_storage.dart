import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class DeviceStorage {
  DeviceStorage({
    FlutterSecureStorage? storage,
  }) : _storage =
            storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  // ---------------------------------------------------------------------------
  // DEVICE / AGENT
  // ---------------------------------------------------------------------------

  static const String _deviceIdKey =
      'bdpa.device_id';

  static const String _agentIdKey =
      'bdpa.agent_id';

  // ---------------------------------------------------------------------------
  // INTERNAL BACKEND IDs
  // ---------------------------------------------------------------------------

  static const String _restaurantIdKey =
      'bdpa.restaurant_id';

  static const String _branchIdKey =
      'bdpa.branch_id';

  // ---------------------------------------------------------------------------
  // HUMAN-READABLE INFORMATION
  // ---------------------------------------------------------------------------

  static const String _restaurantNameKey =
      'bdpa.restaurant_name';

  static const String _branchNameKey =
      'bdpa.branch_name';

  static const String _branchCodeKey =
      'bdpa.branch_code';

  // ---------------------------------------------------------------------------
  // AGENT
  // ---------------------------------------------------------------------------

  static const String _agentNameKey =
      'bdpa.agent_name';

  static const String _platformKey =
      'bdpa.platform';

  // ---------------------------------------------------------------------------
  // CONNECTION
  // ---------------------------------------------------------------------------

  static const String _credentialKey =
      'bdpa.credential';

  static const String _webSocketUrlKey =
      'bdpa.websocket_url';

  // ===========================================================================
  // DEVICE ID
  // ===========================================================================

  Future<void> saveDeviceId(String value) async {
    await _storage.write(
      key: _deviceIdKey,
      value: value,
    );
  }

  Future<String?> getDeviceId() {
    return _storage.read(
      key: _deviceIdKey,
    );
  }

  // ===========================================================================
  // SAVE AGENT
  // ===========================================================================

  Future<void> saveAgent({
    required String agentId,
    required String deviceId,
    required String restaurantId,
    String? branchId,

    required String restaurantName,
    required String branchName,
    required String branchCode,

    required String name,
    required String platform,
    required String credential,
    required String websocketUrl,
  }) async {
    await Future.wait([
      // -----------------------------------------------------------------------
      // IDs
      // -----------------------------------------------------------------------

      _storage.write(
        key: _agentIdKey,
        value: agentId,
      ),

      _storage.write(
        key: _deviceIdKey,
        value: deviceId,
      ),

      _storage.write(
        key: _restaurantIdKey,
        value: restaurantId,
      ),

      _storage.write(
        key: _branchIdKey,
        value: branchId,
      ),

      // -----------------------------------------------------------------------
      // NAMES
      // -----------------------------------------------------------------------

      _storage.write(
        key: _restaurantNameKey,
        value: restaurantName,
      ),

      _storage.write(
        key: _branchNameKey,
        value: branchName,
      ),

      _storage.write(
        key: _branchCodeKey,
        value: branchCode,
      ),

      // -----------------------------------------------------------------------
      // AGENT
      // -----------------------------------------------------------------------

      _storage.write(
        key: _agentNameKey,
        value: name,
      ),

      _storage.write(
        key: _platformKey,
        value: platform,
      ),

      // -----------------------------------------------------------------------
      // CONNECTION
      // -----------------------------------------------------------------------

      _storage.write(
        key: _credentialKey,
        value: credential,
      ),

      _storage.write(
        key: _webSocketUrlKey,
        value: websocketUrl,
      ),
    ]);
  }

  // ===========================================================================
  // AGENT
  // ===========================================================================

  Future<String?> getAgentId() {
    return _storage.read(
      key: _agentIdKey,
    );
  }

  // ===========================================================================
  // INTERNAL IDs
  // ===========================================================================

  Future<String?> getRestaurantId() {
    return _storage.read(
      key: _restaurantIdKey,
    );
  }

  Future<String?> getBranchId() {
    return _storage.read(
      key: _branchIdKey,
    );
  }

  // ===========================================================================
  // HUMAN-READABLE INFORMATION
  // ===========================================================================

  Future<String?> getRestaurantName() {
    return _storage.read(
      key: _restaurantNameKey,
    );
  }

  Future<String?> getBranchName() {
    return _storage.read(
      key: _branchNameKey,
    );
  }

  Future<String?> getBranchCode() {
    return _storage.read(
      key: _branchCodeKey,
    );
  }

  // ===========================================================================
  // AGENT INFORMATION
  // ===========================================================================

  Future<String?> getAgentName() {
    return _storage.read(
      key: _agentNameKey,
    );
  }

  Future<String?> getPlatform() {
    return _storage.read(
      key: _platformKey,
    );
  }

  // ===========================================================================
  // CONNECTION
  // ===========================================================================

  Future<String?> getCredential() {
    return _storage.read(
      key: _credentialKey,
    );
  }

  Future<String?> getWebSocketUrl() {
    return _storage.read(
      key: _webSocketUrlKey,
    );
  }

  // ===========================================================================
  // PAIRED
  // ===========================================================================

  Future<bool> isPaired() async {
    final credential =
        await getCredential();

    final agentId =
        await getAgentId();

    return credential != null &&
        credential.isNotEmpty &&
        agentId != null &&
        agentId.isNotEmpty;
  }

  // ===========================================================================
  // CLEAR AGENT
  // ===========================================================================

  Future<void> clearAgent() async {
    await Future.wait([
      _storage.delete(
        key: _agentIdKey,
      ),

      _storage.delete(
        key: _restaurantIdKey,
      ),

      _storage.delete(
        key: _branchIdKey,
      ),

      _storage.delete(
        key: _restaurantNameKey,
      ),

      _storage.delete(
        key: _branchNameKey,
      ),

      _storage.delete(
        key: _branchCodeKey,
      ),

      _storage.delete(
        key: _agentNameKey,
      ),

      _storage.delete(
        key: _platformKey,
      ),

      _storage.delete(
        key: _credentialKey,
      ),

      _storage.delete(
        key: _webSocketUrlKey,
      ),
    ]);
  }

  // ===========================================================================
  // CLEAR EVERYTHING
  // ===========================================================================

  Future<void> clearAll() async {
    await _storage.deleteAll();
  }
}