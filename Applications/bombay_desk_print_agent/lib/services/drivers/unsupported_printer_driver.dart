import '../../models/printer.dart';
import '../printer_driver.dart';

class UnsupportedPrinterDriver
    implements PrinterDriver {
  @override
  Future<List<PrinterDevice>> discover() async {
    return const [];
  }

  @override
  Future<bool> connect(
    PrinterDevice printer,
  ) async {
    return false;
  }

  @override
  Future<void> disconnect(
    PrinterDevice printer,
  ) async {}

  @override
  Future<PrinterStatus> getStatus(
    PrinterDevice printer,
  ) async {
    return PrinterStatus.unknown;
  }

  @override
  Future<void> testPrint(
    PrinterDevice printer,
  ) async {
    throw UnsupportedError(
      'Printer driver is not available on this platform yet.',
    );
  }
}