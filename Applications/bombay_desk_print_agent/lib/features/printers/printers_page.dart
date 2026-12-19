import 'package:flutter/material.dart';

import '../../core/storage/printer_storage.dart';
import '../../models/printer.dart';
import '../../services/drivers/network_printer_driver.dart';
import '../../services/printer_service.dart';
import '../../widgets/printer_card.dart';

const Color brandGreen = Color(0xFF064E3B);
const Color brandLime = Color(0xFFD9F26A);
const Color brandBackground = Color(0xFFF7F8F3);

class PrintersPage extends StatefulWidget {
  const PrintersPage({super.key});

  @override
  State<PrintersPage> createState() => _PrintersPageState();
}

class _PrintersPageState extends State<PrintersPage> {
  // =========================================================================
  // SERVICES
  // =========================================================================

  final PrinterStorage _printerStorage = PrinterStorage();

  late final PrinterService _printerService;

  // =========================================================================
  // STATE
  // =========================================================================

  List<PrinterDevice> _printers = [];

  bool _isScanning = false;

  String? _error;

  String? _connectingPrinterId;

  String? _testingPrinterId;

  // =========================================================================
  // INIT
  // =========================================================================

  @override
  void initState() {
    super.initState();

    _printerService = PrinterService(
      driver: NetworkPrinterDriver(),
    );

    _loadSavedPrinters();
  }

  // =========================================================================
  // LOAD SAVED PRINTERS
  // =========================================================================

  Future<void> _loadSavedPrinters() async {
    try {
      final printers = await _printerStorage.getPrinters();

      if (!mounted) return;

      setState(() {
        _printers = printers;
      });
    } catch (error) {
      debugPrint(
        'Failed to load saved printers: $error',
      );
    }
  }

  // =========================================================================
  // DISCOVER PRINTERS
  // =========================================================================

  Future<void> _discoverPrinters() async {
    if (_isScanning) return;

    setState(() {
      _isScanning = true;
      _error = null;
    });

    try {
      final discoveredPrinters =
          await _printerService.discover();

      // ---------------------------------------------------------------------
      // Merge discovered printers with already saved printers.
      // ---------------------------------------------------------------------

      final existingPrinters =
          await _printerStorage.getPrinters();

      final Map<String, PrinterDevice> merged = {
        for (final printer in existingPrinters)
          printer.id: printer,
      };

      for (final printer in discoveredPrinters) {
        final existing = merged[printer.id];

        if (existing != null) {
          merged[printer.id] = PrinterDevice(
            id: printer.id,
            name: printer.name,
            type: printer.type,
            status: printer.status,
            isDefault: existing.isDefault,
            isConnected: printer.isConnected,
            supportedPaperSizes:
                printer.supportedPaperSizes,
            address: printer.address,
          );
        } else {
          merged[printer.id] = printer;
        }
      }

      final printers = merged.values.toList();

      await _printerStorage.savePrinters(
        printers,
      );

      if (!mounted) return;

      setState(() {
        _printers = printers;
      });

      if (printers.isEmpty) {
        _showMessage(
          'No network printers were detected.',
        );
      } else {
        _showMessage(
          '${printers.length} printer${printers.length == 1 ? '' : 's'} detected.',
        );
      }
    } catch (error) {
      debugPrint(
        'Printer discovery failed: $error',
      );

      if (!mounted) return;

      setState(() {
        _error =
            'Unable to discover printers.';
      });

      _showMessage(
        'Unable to discover printers.',
        error: true,
      );
    } finally {
      if (!mounted) return;

      setState(() {
        _isScanning = false;
      });
    }
  }

  // =========================================================================
  // CONNECT
  // =========================================================================

  Future<void> _connectPrinter(
    PrinterDevice printer,
  ) async {
    if (_connectingPrinterId != null) return;

    setState(() {
      _connectingPrinterId = printer.id;
    });

    try {
      final connected =
          await _printerService.connect(
        printer,
      );

      if (!connected) {
        throw Exception(
          'Printer connection failed.',
        );
      }

      final updatedPrinter = PrinterDevice(
        id: printer.id,
        name: printer.name,
        type: printer.type,
        status: PrinterStatus.ready,
        isDefault: printer.isDefault,
        isConnected: true,
        supportedPaperSizes:
            printer.supportedPaperSizes,
        address: printer.address,
      );

      await _printerStorage.savePrinter(
        updatedPrinter,
      );

      if (!mounted) return;

      setState(() {
        _replacePrinter(updatedPrinter);
      });

      _showMessage(
        '${printer.name} connected.',
      );
    } catch (error) {
      debugPrint(
        'Printer connection failed: $error',
      );

      final updatedPrinter = PrinterDevice(
        id: printer.id,
        name: printer.name,
        type: printer.type,
        status: PrinterStatus.error,
        isDefault: printer.isDefault,
        isConnected: false,
        supportedPaperSizes:
            printer.supportedPaperSizes,
        address: printer.address,
      );

      await _printerStorage.savePrinter(
        updatedPrinter,
      );

      if (!mounted) return;

      setState(() {
        _replacePrinter(updatedPrinter);
      });

      _showMessage(
        'Could not connect to ${printer.name}.',
        error: true,
      );
    } finally {
      if (!mounted) return;

      setState(() {
        _connectingPrinterId = null;
      });
    }
  }

  // =========================================================================
  // DISCONNECT
  // =========================================================================

  Future<void> _disconnectPrinter(
    PrinterDevice printer,
  ) async {
    try {
      await _printerService.disconnect(
        printer,
      );

      final updatedPrinter = PrinterDevice(
        id: printer.id,
        name: printer.name,
        type: printer.type,
        status: PrinterStatus.offline,
        isDefault: printer.isDefault,
        isConnected: false,
        supportedPaperSizes:
            printer.supportedPaperSizes,
        address: printer.address,
      );

      await _printerStorage.savePrinter(
        updatedPrinter,
      );

      if (!mounted) return;

      setState(() {
        _replacePrinter(updatedPrinter);
      });

      _showMessage(
        '${printer.name} disconnected.',
      );
    } catch (error) {
      debugPrint(
        'Printer disconnect failed: $error',
      );

      _showMessage(
        'Unable to disconnect printer.',
        error: true,
      );
    }
  }

  // =========================================================================
  // TEST PRINT
  // =========================================================================

  Future<void> _testPrint(
    PrinterDevice printer,
  ) async {
    if (!printer.isConnected) {
      _showMessage(
        'Connect the printer before testing.',
        error: true,
      );
      return;
    }

    if (_testingPrinterId != null) return;

    setState(() {
      _testingPrinterId = printer.id;
    });

    try {
      await _printerService.testPrint(
        printer,
      );

      if (!mounted) return;

      _showMessage(
        'Test print sent to ${printer.name}.',
      );
    } catch (error) {
      debugPrint(
        'Test print failed: $error',
      );

      if (!mounted) return;

      _showMessage(
        'Test print failed.',
        error: true,
      );
    } finally {
      if (!mounted) return;

      setState(() {
        _testingPrinterId = null;
      });
    }
  }

  // =========================================================================
  // SET DEFAULT
  // =========================================================================

  Future<void> _setDefaultPrinter(
    PrinterDevice printer,
  ) async {
    final updatedPrinters =
        _printers.map((item) {
      return PrinterDevice(
        id: item.id,
        name: item.name,
        type: item.type,
        status: item.status,
        isDefault:
            item.id == printer.id,
        isConnected: item.isConnected,
        supportedPaperSizes:
            item.supportedPaperSizes,
        address: item.address,
      );
    }).toList();

    await _printerStorage.savePrinters(
      updatedPrinters,
    );

    if (!mounted) return;

    setState(() {
      _printers = updatedPrinters;
    });

    _showMessage(
      '${printer.name} is now the default printer.',
    );
  }

  // =========================================================================
  // REMOVE
  // =========================================================================

  Future<void> _removePrinter(
    PrinterDevice printer,
  ) async {
    final confirmed =
        await _showRemoveConfirmation(
      printer,
    );

    if (!confirmed) return;

    try {
      if (printer.isConnected) {
        try {
          await _printerService.disconnect(
            printer,
          );
        } catch (_) {
          // The printer can still be removed
          // even if disconnect fails.
        }
      }

      await _printerStorage.removePrinter(
        printer.id,
      );

      if (!mounted) return;

      setState(() {
        _printers.removeWhere(
          (item) => item.id == printer.id,
        );
      });

      _showMessage(
        '${printer.name} removed.',
      );
    } catch (error) {
      debugPrint(
        'Remove printer failed: $error',
      );

      _showMessage(
        'Unable to remove printer.',
        error: true,
      );
    }
  }

  // =========================================================================
  // PRINTER DETAILS
  // =========================================================================

  Future<void> _openPrinterActions(
    PrinterDevice printer,
  ) async {
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (context) {
        return _PrinterActionsSheet(
          printer: printer,
          isConnecting:
              _connectingPrinterId ==
                  printer.id,
          isTesting:
              _testingPrinterId ==
                  printer.id,
          onConnect: () {
            Navigator.of(context).pop();
            _connectPrinter(printer);
          },
          onDisconnect: () {
            Navigator.of(context).pop();
            _disconnectPrinter(printer);
          },
          onTestPrint: () {
            Navigator.of(context).pop();
            _testPrint(printer);
          },
          onSetDefault: () {
            Navigator.of(context).pop();
            _setDefaultPrinter(printer);
          },
          onRemove: () {
            Navigator.of(context).pop();
            _removePrinter(printer);
          },
        );
      },
    );
  }

  // =========================================================================
  // CONFIRM REMOVE
  // =========================================================================

  Future<bool> _showRemoveConfirmation(
    PrinterDevice printer,
  ) async {
    final result =
        await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text(
            'Remove printer?',
          ),
          content: Text(
            'Remove "${printer.name}" from Bombay Desk Print Agent?',
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context)
                    .pop(false);
              },
              child: const Text(
                'Cancel',
              ),
            ),
            FilledButton(
              onPressed: () {
                Navigator.of(context)
                    .pop(true);
              },
              style:
                  FilledButton.styleFrom(
                backgroundColor:
                    Colors.red.shade600,
              ),
              child: const Text(
                'Remove',
              ),
            ),
          ],
        );
      },
    );

    return result ?? false;
  }

  // =========================================================================
  // REPLACE PRINTER
  // =========================================================================

  void _replacePrinter(
    PrinterDevice printer,
  ) {
    final index = _printers.indexWhere(
      (item) => item.id == printer.id,
    );

    if (index == -1) {
      _printers.add(printer);
      return;
    }

    _printers[index] = printer;
  }

  // =========================================================================
  // MESSAGE
  // =========================================================================

  void _showMessage(
    String message, {
    bool error = false,
  }) {
    if (!mounted) return;

    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          behavior:
              SnackBarBehavior.floating,
          backgroundColor: error
              ? Colors.red.shade700
              : brandGreen,
        ),
      );
  }

  // =========================================================================
  // BUILD
  // =========================================================================

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: brandBackground,

      appBar: AppBar(
        backgroundColor: brandBackground,
        elevation: 0,
        scrolledUnderElevation: 0,

        leading: IconButton(
          onPressed: () {
            Navigator.of(context).pop();
          },
          icon: const Icon(
            Icons.arrow_back_rounded,
            color: brandLime,
          ),
        ),

        titleSpacing: 0,

        title: const Row(
          children: [
            _BrandMark(),

            SizedBox(width: 10),

            Column(
              crossAxisAlignment:
                  CrossAxisAlignment.start,
              children: [
                Text(
                  'BOMBAY DESK',
                  style: TextStyle(
                    fontSize: 14,
                    letterSpacing: .8,
                    fontWeight:
                        FontWeight.w800,
                    color: brandLime,
                  ),
                ),
                Text(
                  'Hardware',
                  style: TextStyle(
                    fontSize: 10,
                    color: Colors.black45,
                    fontWeight:
                        FontWeight.w500,
                  ),
                ),
              ],
            ),
          ],
        ),

        actions: [
          IconButton(
            tooltip: 'Refresh',

            onPressed: _isScanning
                ? null
                : _discoverPrinters,

            icon: Icon(
              _isScanning
                  ? Icons.sync_rounded
                  : Icons.refresh_rounded,
              color: brandLime,
            ),
          ),

          const SizedBox(width: 8),
        ],
      ),

      body: SafeArea(
        child: ListView(
          padding:
              const EdgeInsets.fromLTRB(
            20,
            8,
            20,
            32,
          ),

          children: [
            // ===============================================================
            // PAGE HEADER
            // ===============================================================

            const Text(
              'Printers',
              style: TextStyle(
                fontFamily: 'Georgia',
                fontSize: 32,
                fontWeight:
                    FontWeight.w700,
                letterSpacing: -.7,
                color: brandLime,
              ),
            ),

            const SizedBox(height: 7),

            const Text(
              'Connect Bombay Desk to the printers '
              'available on this device.',
              style: TextStyle(
                fontSize: 13,
                height: 1.45,
                color: Colors.black54,
              ),
            ),

            const SizedBox(height: 22),

            // ===============================================================
            // PRINT AGENT
            // ===============================================================

            _PrintAgentCard(
              onConnect:
                  _discoverPrinters,
            ),

            const SizedBox(height: 26),

            // ===============================================================
            // SECTION HEADER
            // ===============================================================

            Row(
              children: [
                const Text(
                  'AVAILABLE PRINTERS',
                  style: TextStyle(
                    fontSize: 10,
                    letterSpacing: 1.1,
                    fontWeight:
                        FontWeight.w800,
                    color: Colors.black45,
                  ),
                ),

                const Spacer(),

                _CountBadge(
                  count: _printers.length,
                ),
              ],
            ),

            const SizedBox(height: 10),

            // ===============================================================
            // PRINTER LIST
            // ===============================================================

            if (_printers.isNotEmpty)
              ..._printers.map(
                (printer) => Padding(
                  padding:
                      const EdgeInsets.only(
                    bottom: 10,
                  ),

                  child: PrinterCard(
                    printer: printer,

                    isConnecting:
                        _connectingPrinterId ==
                            printer.id,

                    isTesting:
                        _testingPrinterId ==
                            printer.id,

                    onTap: () {
                      _openPrinterActions(
                        printer,
                      );
                    },
                  ),
                ),
              )
            else
              _EmptyPrinters(
                isScanning: _isScanning,
                error: _error,
                onScan:
                    _discoverPrinters,
              ),

            const SizedBox(height: 22),

            // ===============================================================
            // SUPPORTED CONNECTIONS
            // ===============================================================

            const Text(
              'CONNECTION TYPES',
              style: TextStyle(
                fontSize: 10,
                letterSpacing: 1.1,
                fontWeight:
                    FontWeight.w800,
                color: Colors.black45,
              ),
            ),

            const SizedBox(height: 10),

            const Row(
              children: [
                Expanded(
                  child: _ConnectionType(
                    icon:
                        Icons.wifi_rounded,
                    title: 'Network',
                  ),
                ),

                SizedBox(width: 8),

                Expanded(
                  child: _ConnectionType(
                    icon: Icons
                        .bluetooth_rounded,
                    title: 'Bluetooth',
                  ),
                ),

                SizedBox(width: 8),

                Expanded(
                  child: _ConnectionType(
                    icon:
                        Icons.usb_rounded,
                    title: 'USB',
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// BRAND MARK
// =============================================================================

class _BrandMark
    extends StatelessWidget {
  const _BrandMark();

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      width: 32,
      height: 32,

      decoration: BoxDecoration(
        color: brandGreen,
        borderRadius:
            BorderRadius.circular(10),
      ),

      child: const Icon(
        Icons.print_rounded,
        color: brandLime,
        size: 17,
      ),
    );
  }
}

// =============================================================================
// PRINT AGENT CARD
// =============================================================================

class _PrintAgentCard
    extends StatelessWidget {
  const _PrintAgentCard({
    required this.onConnect,
  });

  final VoidCallback onConnect;

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      padding:
          const EdgeInsets.all(17),

      decoration: BoxDecoration(
        color: brandGreen,
        borderRadius:
            BorderRadius.circular(20),
      ),

      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,

            decoration:
                BoxDecoration(
              color: brandLime,
              borderRadius:
                  BorderRadius.circular(14),
            ),

            child: const Icon(
              Icons.print_rounded,
              color: brandGreen,
              size: 21,
            ),
          ),

          const SizedBox(width: 13),

          const Expanded(
            child: Column(
              crossAxisAlignment:
                  CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'Print Agent',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight:
                            FontWeight.w700,
                      ),
                    ),

                    SizedBox(width: 8),

                    _OnlineBadge(),
                  ],
                ),

                SizedBox(height: 4),

                Text(
                  'This device manages your local printers.',
                  style: TextStyle(
                    color: Colors.white60,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),

          IconButton(
            onPressed: onConnect,

            style:
                IconButton.styleFrom(
              backgroundColor:
                  Colors.white.withOpacity(.1),
            ),

            icon: const Icon(
              Icons.arrow_forward_rounded,
              color: Colors.white,
              size: 19,
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// ONLINE BADGE
// =============================================================================

class _OnlineBadge
    extends StatelessWidget {
  const _OnlineBadge();

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      padding:
          const EdgeInsets.symmetric(
        horizontal: 7,
        vertical: 3,
      ),

      decoration: BoxDecoration(
        color: brandLime,
        borderRadius:
            BorderRadius.circular(20),
      ),

      child: const Row(
        mainAxisSize:
            MainAxisSize.min,

        children: [
          SizedBox(
            width: 5,
            height: 5,

            child: DecoratedBox(
              decoration:
                  BoxDecoration(
                color: brandGreen,
                shape:
                    BoxShape.circle,
              ),
            ),
          ),

          SizedBox(width: 4),

          Text(
            'Connected',
            style: TextStyle(
              fontSize: 8,
              fontWeight:
                  FontWeight.w800,
              color: brandGreen,
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// COUNT
// =============================================================================

class _CountBadge
    extends StatelessWidget {
  const _CountBadge({
    required this.count,
  });

  final int count;

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      constraints:
          const BoxConstraints(
        minWidth: 28,
      ),

      padding:
          const EdgeInsets.symmetric(
        horizontal: 9,
        vertical: 6,
      ),

      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius:
            BorderRadius.circular(20),
        border: Border.all(
          color:
              Colors.black.withOpacity(.07),
        ),
      ),

      child: Text(
        '$count',
        textAlign: TextAlign.center,
        style: const TextStyle(
          fontSize: 11,
          fontWeight:
              FontWeight.w700,
        ),
      ),
    );
  }
}

// =============================================================================
// EMPTY PRINTER STATE
// =============================================================================

class _EmptyPrinters
    extends StatelessWidget {
  const _EmptyPrinters({
    required this.isScanning,
    required this.error,
    required this.onScan,
  });

  final bool isScanning;
  final String? error;
  final VoidCallback onScan;

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      padding:
          const EdgeInsets.symmetric(
        horizontal: 22,
        vertical: 34,
      ),

      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius:
            BorderRadius.circular(20),
        border: Border.all(
          color:
              Colors.black.withOpacity(.06),
        ),
      ),

      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,

            decoration:
                const BoxDecoration(
              color: Color(0xFFF0F2EC),
              shape: BoxShape.circle,
            ),

            child: const Icon(
              Icons.print_disabled_rounded,
              size: 25,
              color: brandGreen,
            ),
          ),

          const SizedBox(height: 15),

          Text(
            error ??
                (isScanning
                    ? 'Scanning for printers'
                    : 'No printers detected'),

            textAlign: TextAlign.center,

            style: const TextStyle(
              fontFamily: 'Georgia',
              fontSize: 17,
              fontWeight:
                  FontWeight.w700,
              color: brandGreen,
            ),
          ),

          const SizedBox(height: 7),

          const Text(
            'Connect a supported printer and '
            'scan again.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 11,
              height: 1.45,
              color: Colors.black45,
            ),
          ),

          const SizedBox(height: 18),

          OutlinedButton.icon(
            onPressed:
                isScanning
                    ? null
                    : onScan,

            style:
                OutlinedButton.styleFrom(
              foregroundColor:
                  brandGreen,

              side: const BorderSide(
                color: brandGreen,
              ),

              padding:
                  const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 12,
              ),

              shape:
                  RoundedRectangleBorder(
                borderRadius:
                    BorderRadius.circular(
                  11,
                ),
              ),
            ),

            icon: Icon(
              isScanning
                  ? Icons.sync_rounded
                  : Icons.radar_rounded,
              size: 17,
            ),

            label: Text(
              isScanning
                  ? 'Scanning...'
                  : 'Scan for Printers',
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// CONNECTION TYPE
// =============================================================================

class _ConnectionType
    extends StatelessWidget {
  const _ConnectionType({
    required this.icon,
    required this.title,
  });

  final IconData icon;
  final String title;

  @override
  Widget build(
    BuildContext context,
  ) {
    return Container(
      padding:
          const EdgeInsets.symmetric(
        vertical: 14,
        horizontal: 10,
      ),

      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius:
            BorderRadius.circular(14),
        border: Border.all(
          color:
              Colors.black.withOpacity(.06),
        ),
      ),

      child: Column(
        children: [
          Icon(
            icon,
            size: 18,
            color: brandGreen,
          ),

          const SizedBox(height: 7),

          Text(
            title,
            style: const TextStyle(
              fontSize: 10,
              fontWeight:
                  FontWeight.w600,
              color: Colors.black54,
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// PRINTER ACTION SHEET
// =============================================================================

class _PrinterActionsSheet
    extends StatelessWidget {
  const _PrinterActionsSheet({
    required this.printer,
    required this.isConnecting,
    required this.isTesting,
    required this.onConnect,
    required this.onDisconnect,
    required this.onTestPrint,
    required this.onSetDefault,
    required this.onRemove,
  });

  final PrinterDevice printer;

  final bool isConnecting;
  final bool isTesting;

  final VoidCallback onConnect;
  final VoidCallback onDisconnect;
  final VoidCallback onTestPrint;
  final VoidCallback onSetDefault;
  final VoidCallback onRemove;

  @override
  Widget build(
    BuildContext context,
  ) {
    final isConnected =
        printer.isConnected &&
        printer.status ==
            PrinterStatus.ready;

    return SafeArea(
      child: Container(
        padding:
            const EdgeInsets.fromLTRB(
          20,
          12,
          20,
          20,
        ),

        decoration:
            const BoxDecoration(
          color: Colors.white,
          borderRadius:
              BorderRadius.vertical(
            top: Radius.circular(28),
          ),
        ),

        child: Column(
          mainAxisSize:
              MainAxisSize.min,

          crossAxisAlignment:
              CrossAxisAlignment.start,

          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,

                decoration:
                    BoxDecoration(
                  color: Colors.black12,
                  borderRadius:
                      BorderRadius.circular(
                    10,
                  ),
                ),
              ),
            ),

            const SizedBox(height: 20),

            Text(
              printer.name,
              style: const TextStyle(
                fontSize: 20,
                fontWeight:
                    FontWeight.w800,
              ),
            ),

            const SizedBox(height: 5),

            Text(
              printer.address ??
                  printer.typeLabel,
              style: const TextStyle(
                fontSize: 12,
                color: Colors.black45,
              ),
            ),

            const SizedBox(height: 20),

            // ---------------------------------------------------------------
            // CONNECT / DISCONNECT
            // ---------------------------------------------------------------

            if (isConnected)
              _ActionButton(
                icon:
                    Icons.link_off_rounded,
                title:
                    'Disconnect',
                subtitle:
                    'Close the printer connection',
                onTap:
                    isConnecting
                        ? null
                        : onDisconnect,
              )
            else
              _ActionButton(
                icon:
                    Icons.link_rounded,
                title:
                    isConnecting
                        ? 'Connecting...'
                        : 'Connect',
                subtitle:
                    'Connect to this printer',
                onTap:
                    isConnecting
                        ? null
                        : onConnect,
              ),

            // ---------------------------------------------------------------
            // TEST PRINT
            // ---------------------------------------------------------------

            _ActionButton(
              icon:
                  Icons.receipt_long_rounded,
              title:
                  isTesting
                      ? 'Printing...'
                      : 'Test Print',
              subtitle:
                  'Send a test receipt',
              onTap:
                  isTesting
                      ? null
                      : onTestPrint,
            ),

            // ---------------------------------------------------------------
            // DEFAULT
            // ---------------------------------------------------------------

            if (!printer.isDefault)
              _ActionButton(
                icon:
                    Icons.star_rounded,
                title:
                    'Set as Default',
                subtitle:
                    'Use this printer by default',
                onTap:
                    onSetDefault,
              ),

            // ---------------------------------------------------------------
            // REMOVE
            // ---------------------------------------------------------------

            _ActionButton(
              icon:
                  Icons.delete_outline_rounded,
              title:
                  'Remove Printer',
              subtitle:
                  'Remove saved printer configuration',
              destructive: true,
              onTap:
                  onRemove,
            ),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// ACTION BUTTON
// =============================================================================

class _ActionButton
    extends StatelessWidget {
  const _ActionButton({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.destructive = false,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback? onTap;
  final bool destructive;

  @override
  Widget build(
    BuildContext context,
  ) {
    final color = destructive
        ? Colors.red.shade600
        : brandGreen;

    return Material(
      color: Colors.transparent,

      child: InkWell(
        onTap: onTap,
        borderRadius:
            BorderRadius.circular(15),

        child: Padding(
          padding:
              const EdgeInsets.symmetric(
            vertical: 13,
          ),

          child: Row(
            children: [
              Container(
                width: 42,
                height: 42,

                decoration: BoxDecoration(
                  color:
                      color.withOpacity(.08),
                  borderRadius:
                      BorderRadius.circular(
                    12,
                  ),
                ),

                child: Icon(
                  icon,
                  color: color,
                  size: 20,
                ),
              ),

              const SizedBox(width: 13),

              Expanded(
                child: Column(
                  crossAxisAlignment:
                      CrossAxisAlignment.start,

                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight:
                            FontWeight.w700,
                        color: onTap == null
                            ? Colors.black38
                            : color,
                      ),
                    ),

                    const SizedBox(height: 3),

                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 10,
                        color: Colors.black45,
                      ),
                    ),
                  ],
                ),
              ),

              const Icon(
                Icons.chevron_right_rounded,
                color: Colors.black26,
              ),
            ],
          ),
        ),
      ),
    );
  }
}