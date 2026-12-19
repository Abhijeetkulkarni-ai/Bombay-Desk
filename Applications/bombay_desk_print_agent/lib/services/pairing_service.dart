import 'dart:io';

import 'package:dio/dio.dart';
import 'package:uuid/uuid.dart';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:dio/dio.dart';
import 'package:uuid/uuid.dart';
import '../core/config/app_config.dart';
import '../core/storage/device_storage.dart';
import '../models/agent.dart';

class PairingService {
  PairingService({
    Dio? dio,
    DeviceStorage? storage,
  })  : _dio = dio ??
            Dio(
              BaseOptions(
                baseUrl: AppConfig.apiBaseUrl,
                connectTimeout: const Duration(seconds: 10),
                receiveTimeout: const Duration(seconds: 15),
                sendTimeout: const Duration(seconds: 10),
              ),
            ),
        _storage = storage ?? DeviceStorage();

  final Dio _dio;
  final DeviceStorage _storage;

  final Uuid _uuid = const Uuid();

  Future<String> getOrCreateDeviceId() async {
    final existingDeviceId = await _storage.getDeviceId();

    if (existingDeviceId != null &&
        existingDeviceId.trim().isNotEmpty) {
      return existingDeviceId;
    }

    final deviceId = _uuid.v4();

    await _storage.saveDeviceId(deviceId);

    return deviceId;
  }

  String getPlatform() {
    if (Platform.isAndroid) {
      return 'android';
    }

    if (Platform.isIOS) {
      return 'ios';
    }

    if (Platform.isWindows) {
      return 'windows';
    }

    if (Platform.isMacOS) {
      return 'macos';
    }

    if (Platform.isLinux) {
      return 'linux';
    }

    return 'unknown';
  }

  Future<PairingResult> pair({
    required String pairingCode,
    String? agentName,
  }) async {
    final normalizedCode =
        pairingCode.replaceAll(RegExp(r'\s+'), '').trim();

    if (!RegExp(r'^\d{6}$').hasMatch(normalizedCode)) {
      throw const PairingException(
        'Enter a valid 6-digit pairing code.',
      );
    }

    final deviceId = await getOrCreateDeviceId();

    final platform = getPlatform();

    try {
      final response = await _dio.post(
        AppConfig.printAgentPairEndpoint,
        data: {
          'pairingCode': normalizedCode,
          'deviceId': deviceId,
          'agentName':
              agentName?.trim().isNotEmpty == true
                  ? agentName!.trim()
                  : AppConfig.defaultAgentName,
          'platform': platform,
        },
      );

      final data = response.data;

      if (data is! Map) {
        throw const PairingException(
          'Invalid response received from the server.',
        );
      }

      final json = Map<String, dynamic>.from(data);

      if (json['success'] != true) {
        throw PairingException(
          json['message']?.toString() ??
              'Pairing failed.',
        );
      }

      final result = PairingResult.fromJson(json);

debugPrint('========== PAIRING RESULT ==========');
debugPrint(
  'Restaurant ID: ${result.agent.restaurantId}',
);
debugPrint(
  'Restaurant Name: ${result.agent.restaurantName}',
);
debugPrint(
  'Branch ID: ${result.agent.branchId}',
);
debugPrint(
  'Branch Name: ${result.agent.branchName}',
);
debugPrint(
  'Branch Code: ${result.agent.branchCode}',
);
debugPrint('====================================');

await _storage.saveAgent(
  agentId: result.agent.agentId,
  deviceId: result.agent.deviceId,
  restaurantId: result.agent.restaurantId,
  branchId: result.agent.branchId,

  restaurantName: result.agent.restaurantName,
  branchName: result.agent.branchName,
  branchCode: result.agent.branchCode,

  name: result.agent.name,
  platform: result.agent.platform,
  credential: result.credential,
  websocketUrl: result.websocketUrl,
);

      return result;
    } on DioException catch (error) {
      final responseData = error.response?.data;

      if (responseData is Map) {
        final message = responseData['message']?.toString();

        if (message != null && message.isNotEmpty) {
          throw PairingException(message);
        }
      }

      throw PairingException(
        error.message ??
            'Unable to connect to the Bombay Desk server.',
      );
    } on PairingException {
      rethrow;
    } on FormatException catch (error) {
      throw PairingException(error.message);
    } catch (error) {
      throw PairingException(
        'Pairing failed: $error',
      );
    }
  }
}

class PairingException implements Exception {
  const PairingException(this.message);

  final String message;

  @override
  String toString() => message;
}