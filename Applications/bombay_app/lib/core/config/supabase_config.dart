class SupabaseConfig {
  static const String url = 'https://zqinyvkwhxecyrlnxjmm.supabase.co';

  static const String publishableKey =
      'sb_publishable_qWEvansf5HGHbgLJPVMhRA_J-oQI6m-';

  static bool get isConfigured {
    return url.isNotEmpty &&
        publishableKey.isNotEmpty &&
        !url.contains('YOUR_PROJECT') &&
        !publishableKey.contains('YOUR_SUPABASE');
  }
}
