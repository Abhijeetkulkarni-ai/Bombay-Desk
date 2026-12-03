import 'package:shared_preferences/shared_preferences.dart';

/// Persistent local storage for the Bombay Desk Print Agent.
///
/// Stores the device/agent identity received during pairing and the
/// WebSocket endpoint used by the print agent.
class DeviceStorage {
  static const String _credentialKey = 'bdpa_device_credential';
  static const String _websocketUrlKey = 'bdpa_websocket_url';

  static const String _agentIdKey = 'bdpa_agent_id';
  static const String _deviceIdKey = 'bdpa_device_id';
  static const String _restaurantIdKey = 'bdpa_restaurant_id';
  static const String _branchIdKey = 'bdpa_branch_id';

  static const String _restaurantNameKey = 'bdpa_restaurant_name';
  static const String _branchNameKey = 'bdpa_branch_name';
  static const String _branchCodeKey = 'bdpa_branch_code';

  static const String _agentNameKey = 'bdpa_agent_name';
  static const String _platformKey = 'bdpa_platform';

  SharedPreferences? _prefs;

  Future<SharedPreferences> get _instance async {
    return _prefs ??= await SharedPreferences.getInstance();
  }

  // ---------------------------------------------------------------------------
  // Credential
  // ---------------------------------------------------------------------------

  Future<String?> getCredential() async {
    return (await _instance).getString(_credentialKey);
  }

  Future<void> setCredential(String value) async {
    await (await _instance).setString(_credentialKey, value);
  }

  // ---------------------------------------------------------------------------
  // WebSocket URL
  // ---------------------------------------------------------------------------

  Future<String?> getWebSocketUrl() async {
    return (await _instance).getString(_websocketUrlKey);
  }

  Future<void> setWebSocketUrl(String value) async {
    await (await _instance).setString(_websocketUrlKey, value);
  }

  // ---------------------------------------------------------------------------
  // Agent identity
  // ---------------------------------------------------------------------------

  Future<String?> getAgentId() async {
    return (await _instance).getString(_agentIdKey);
  }

  Future<void> setAgentId(String value) async {
    await (await _instance).setString(_agentIdKey, value);
  }

  Future<String?> getDeviceId() async {
    return (await _instance).getString(_deviceIdKey);
  }

  Future<void> setDeviceId(String value) async {
    await (await _instance).setString(_deviceIdKey, value);
  }

  Future<String?> getRestaurantId() async {
    return (await _instance).getString(_restaurantIdKey);
  }

  Future<void> setRestaurantId(String value) async {
    await (await _instance).setString(_restaurantIdKey, value);
  }

  Future<String?> getBranchId() async {
    return (await _instance).getString(_branchIdKey);
  }

  Future<void> setBranchId(String? value) async {
    final prefs = await _instance;

    if (value == null || value.isEmpty) {
      await prefs.remove(_branchIdKey);
      return;
    }

    await prefs.setString(_branchIdKey, value);
  }

  // ---------------------------------------------------------------------------
  // Restaurant / branch display information
  // ---------------------------------------------------------------------------

  Future<String?> getRestaurantName() async {
    return (await _instance).getString(_restaurantNameKey);
  }

  Future<void> setRestaurantName(String? value) async {
    await _setNullableString(_restaurantNameKey, value);
  }

  Future<String?> getBranchName() async {
    return (await _instance).getString(_branchNameKey);
  }

  Future<void> setBranchName(String? value) async {
    await _setNullableString(_branchNameKey, value);
  }

  Future<String?> getBranchCode() async {
    return (await _instance).getString(_branchCodeKey);
  }

  Future<void> setBranchCode(String? value) async {
    await _setNullableString(_branchCodeKey, value);
  }

  // ---------------------------------------------------------------------------
  // Agent display information
  // ---------------------------------------------------------------------------

  Future<String?> getAgentName() async {
    return (await _instance).getString(_agentNameKey);
  }

  Future<void> setAgentName(String? value) async {
    await _setNullableString(_agentNameKey, value);
  }

  Future<String?> getPlatform() async {
    return (await _instance).getString(_platformKey);
  }

  Future<void> setPlatform(String? value) async {
    await _setNullableString(_platformKey, value);
  }

  // ---------------------------------------------------------------------------
  // Bulk pairing data
  // ---------------------------------------------------------------------------

  Future<void> saveAgent({
    required String credential,
    required String agentId,
    required String deviceId,
    required String restaurantId,
    String? branchId,
    String? restaurantName,
    String? branchName,
    String? branchCode,
    String? agentName,
    String? platform,
    String? websocketUrl,
  }) async {
    await setCredential(credential);
    await setAgentId(agentId);
    await setDeviceId(deviceId);
    await setRestaurantId(restaurantId);

    await setBranchId(branchId);
    await setRestaurantName(restaurantName);
    await setBranchName(branchName);
    await setBranchCode(branchCode);
    await setAgentName(agentName);
    await setPlatform(platform);

    if (websocketUrl != null && websocketUrl.isNotEmpty) {
      await setWebSocketUrl(websocketUrl);
    }
  }

  // ---------------------------------------------------------------------------
  // Reset
  // ---------------------------------------------------------------------------

  Future<void> clear() async {
    final prefs = await _instance;

    await Future.wait([
      prefs.remove(_credentialKey),
      prefs.remove(_websocketUrlKey),
      prefs.remove(_agentIdKey),
      prefs.remove(_deviceIdKey),
      prefs.remove(_restaurantIdKey),
      prefs.remove(_branchIdKey),
      prefs.remove(_restaurantNameKey),
      prefs.remove(_branchNameKey),
      prefs.remove(_branchCodeKey),
      prefs.remove(_agentNameKey),
      prefs.remove(_platformKey),
    ]);
  }

  Future<void> _setNullableString(String key, String? value) async {
    final prefs = await _instance;

    if (value == null || value.isEmpty) {
      await prefs.remove(key);
      return;
    }

    await prefs.setString(key, value);
  }
}
