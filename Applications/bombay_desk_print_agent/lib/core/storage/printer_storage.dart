import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../../models/printer.dart';

class PrinterStorage {
  static const String _printersKey = 'bdpa.printers';

  Future<List<PrinterDevice>> getPrinters() async {
    final prefs = await SharedPreferences.getInstance();

    final raw = prefs.getString(_printersKey);

    if (raw == null || raw.isEmpty) {
      return [];
    }

    try {
      final decoded = jsonDecode(raw);

      if (decoded is! List) {
        return [];
      }

      return decoded
          .whereType<Map>()
          .map(
            (item) => PrinterDevice.fromJson(
              Map<String, dynamic>.from(item),
            ),
          )
          .toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> savePrinters(
    List<PrinterDevice> printers,
  ) async {
    final prefs = await SharedPreferences.getInstance();

    final data = printers
        .map((printer) => printer.toJson())
        .toList();

    await prefs.setString(
      _printersKey,
      jsonEncode(data),
    );
  }

  Future<void> savePrinter(
    PrinterDevice printer,
  ) async {
    final printers = await getPrinters();

    final index = printers.indexWhere(
      (item) => item.id == printer.id,
    );

    if (index >= 0) {
      printers[index] = printer;
    } else {
      printers.add(printer);
    }

    await savePrinters(printers);
  }

  Future<void> removePrinter(String printerId) async {
    final printers = await getPrinters();

    printers.removeWhere(
      (printer) => printer.id == printerId,
    );

    await savePrinters(printers);
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_printersKey);
  }
}