class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://192.168.1.5:4000/api/v1',
  );
}

class BranchConfig {
  static const String branchId = 'e1f07fda-faa1-447a-afa5-54cc1a38e05a';
}
