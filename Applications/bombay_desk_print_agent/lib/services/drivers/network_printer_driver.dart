import 'dart:async';
import 'dart:io';

import '../../models/printer.dart';
import '../printer_driver.dart';

class NetworkPrinterDriver implements PrinterDriver {
  NetworkPrinterDriver({
    this.scanPort = 9100,
    this.timeout = const Duration(milliseconds: 350),
  });

  final int scanPort;
  final Duration timeout;

  final Map<String, Socket> _connections = {};

  @override
  Future<List<PrinterDevice>> discover() async {
    final localIp = await _getLocalIp();

    if (localIp == null) {
      return [];
    }

    final subnet = _getSubnet(localIp);

    final results = <PrinterDevice>[];

    // Keep the first version controlled.
    // /24 = 254 possible addresses.
    final futures = <Future<PrinterDevice?>>[];

    for (var host = 1; host <= 254; host++) {
      final ip = '$subnet.$host';

      if (ip == localIp) {
        continue;
      }

      futures.add(_probePrinter(ip));
    }

    final scanned = await Future.wait(futures);

    for (final printer in scanned) {
      if (printer != null) {
        results.add(printer);
      }
    }

    return results;
  }

  Future<PrinterDevice?> _probePrinter(String ip) async {
    Socket? socket;

    try {
      socket = await Socket.connect(
        ip,
        scanPort,
        timeout: timeout,
      );

      return PrinterDevice(
        id: 'network-$ip-$scanPort',
        name: 'Network Printer',
        type: PrinterType.network,
        status: PrinterStatus.ready,
        isDefault: false,
        isConnected: false,
        supportedPaperSizes: const [
          '58mm',
          '80mm',
        ],
        address: '$ip:$scanPort',
      );
    } catch (_) {
      return null;
    } finally {
      socket?.destroy();
    }
  }

  @override
  Future<bool> connect(PrinterDevice printer) async {
    final address = printer.address;

    if (address == null || address.isEmpty) {
      return false;
    }

    final parts = address.split(':');

    if (parts.length != 2) {
      return false;
    }

    final ip = parts[0];
    final port = int.tryParse(parts[1]);

    if (port == null) {
      return false;
    }

    try {
      final socket = await Socket.connect(
        ip,
        port,
        timeout: const Duration(seconds: 3),
      );

      _connections[printer.id] = socket;

      return true;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<void> disconnect(PrinterDevice printer) async {
    final socket = _connections.remove(printer.id);

    await socket?.flush();
    socket?.destroy();
  }

  @override
  Future<PrinterStatus> getStatus(
    PrinterDevice printer,
  ) async {
    final address = printer.address;

    if (address == null) {
      return PrinterStatus.unknown;
    }

    final parts = address.split(':');

    if (parts.length != 2) {
      return PrinterStatus.error;
    }

    final ip = parts[0];
    final port = int.tryParse(parts[1]);

    if (port == null) {
      return PrinterStatus.error;
    }

    Socket? socket;

    try {
      socket = await Socket.connect(
        ip,
        port,
        timeout: const Duration(seconds: 2),
      );

      return PrinterStatus.ready;
    } catch (_) {
      return PrinterStatus.offline;
    } finally {
      socket?.destroy();
    }
  }

  @override
  Future<void> testPrint(
    PrinterDevice printer,
  ) async {
    final address = printer.address;

    if (address == null) {
      throw Exception('Printer address is missing.');
    }

    final parts = address.split(':');

    if (parts.length != 2) {
      throw Exception('Invalid printer address.');
    }

    final ip = parts[0];
    final port = int.tryParse(parts[1]);

    if (port == null) {
      throw Exception('Invalid printer port.');
    }

    Socket? socket;

    try {
      socket = await Socket.connect(
        ip,
        port,
        timeout: const Duration(seconds: 3),
      );

      // ESC/POS:
      // Initialize
      // Print test message
      // Feed paper
      // Cut paper
      final bytes = <int>[
        0x1B,
        0x40,
        ...'BOMBAY DESK\n'.codeUnits,
        ...'Network Printer Test\n'.codeUnits,
        ...'--------------------\n'.codeUnits,
        ...'Printer connected successfully.\n'.codeUnits,
        ...'\n\n\n'.codeUnits,
        0x1D,
        0x56,
        0x00,
      ];

      socket.add(bytes);
      await socket.flush();
    } finally {
      socket?.destroy();
    }
  }

  Future<String?> _getLocalIp() async {
    try {
      final interfaces = await NetworkInterface.list(
        includeLoopback: false,
        type: InternetAddressType.IPv4,
      );

      for (final interface in interfaces) {
        for (final address in interface.addresses) {
          final ip = address.address;

          if (_isPrivateIpv4(ip)) {
            return ip;
          }
        }
      }
    } catch (_) {
      return null;
    }

    return null;
  }

  String _getSubnet(String ip) {
    final parts = ip.split('.');

    if (parts.length != 4) {
      throw Exception('Invalid IPv4 address.');
    }

    return '${parts[0]}.${parts[1]}.${parts[2]}';
  }

  bool _isPrivateIpv4(String ip) {
    final parts = ip.split('.');

    if (parts.length != 4) {
      return false;
    }

    final a = int.tryParse(parts[0]);
    final b = int.tryParse(parts[1]);

    if (a == null || b == null) {
      return false;
    }

    return a == 10 ||
        (a == 172 && b >= 16 && b <= 31) ||
        (a == 192 && b == 168);
  }
}