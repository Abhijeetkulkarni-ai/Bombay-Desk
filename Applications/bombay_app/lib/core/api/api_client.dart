import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/api_config.dart';

class ApiClient {
  ApiClient._();

  static final ApiClient instance = ApiClient._();

  Future<Map<String, dynamic>> get(String endpoint) async {
    return _request(method: 'GET', endpoint: endpoint);
  }

  Future<Map<String, dynamic>> post(
    String endpoint, {
    Map<String, dynamic>? body,
  }) async {
    return _request(method: 'POST', endpoint: endpoint, body: body);
  }

  Future<Map<String, dynamic>> _request({
    required String method,
    required String endpoint,
    Map<String, dynamic>? body,
  }) async {
    final supabase = Supabase.instance.client;

    final session = supabase.auth.currentSession;

    if (session == null) {
      throw ApiException('Your session has expired. Please sign in again.');
    }

    final token = session.accessToken;

    final uri = Uri.parse('${ApiConfig.baseUrl}$endpoint');

    final headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };

    late http.Response response;

    try {
      if (method == 'POST') {
        response = await http.post(
          uri,
          headers: headers,
          body: body == null ? null : jsonEncode(body),
        );
      } else {
        response = await http.get(uri, headers: headers);
      }
    } catch (_) {
      throw ApiException('Unable to connect to Bombay Desk backend.');
    }

    dynamic payload;

    try {
      payload = jsonDecode(response.body);
    } catch (_) {
      payload = response.body;
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      String message = 'Request failed (${response.statusCode})';

      if (payload is Map && payload['message'] != null) {
        message = payload['message'].toString();
      }

      throw ApiException(message);
    }

    if (payload is Map<String, dynamic>) {
      return payload;
    }

    return {'data': payload};
  }
}

class ApiException implements Exception {
  final String message;

  ApiException(this.message);

  @override
  String toString() => message;
}
