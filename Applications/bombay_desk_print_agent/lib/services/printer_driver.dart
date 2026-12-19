import '../models/printer.dart';

abstract class PrinterDriver {
  Future<List<PrinterDevice>> discover();

  Future<bool> connect(
    PrinterDevice printer,
  );

  Future<void> disconnect(
    PrinterDevice printer,
  );

  Future<PrinterStatus> getStatus(
    PrinterDevice printer,
  );

  Future<void> testPrint(
    PrinterDevice printer,
  );
}