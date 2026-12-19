import '../models/printer.dart';
import 'printer_driver.dart';

class PrinterService {
  PrinterService({required this._driver});

  final PrinterDriver _driver;

  Future<List<PrinterDevice>> discover() {
    return _driver.discover();
  }

  Future<bool> connect(PrinterDevice printer) {
    return _driver.connect(printer);
  }

  Future<void> disconnect(PrinterDevice printer) {
    return _driver.disconnect(printer);
  }

  Future<PrinterStatus> getStatus(PrinterDevice printer) {
    return _driver.getStatus(printer);
  }

  Future<void> testPrint(PrinterDevice printer) {
    return _driver.testPrint(printer);
  }
}