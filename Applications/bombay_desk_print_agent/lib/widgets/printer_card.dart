import 'package:flutter/material.dart';

import '../models/printer.dart';

class PrinterCard extends StatelessWidget {
  const PrinterCard({
    super.key,
    required this.printer,
    this.onTap,
    this.onConnect,
    this.onDisconnect,
    this.onTestPrint,
    this.onSetDefault,
    this.onRemove,
    this.isConnecting = false,
    this.isTesting = false,
  });

  final PrinterDevice printer;

  final VoidCallback? onTap;
  final VoidCallback? onConnect;
  final VoidCallback? onDisconnect;
  final VoidCallback? onTestPrint;
  final VoidCallback? onSetDefault;
  final VoidCallback? onRemove;

  final bool isConnecting;
  final bool isTesting;

  Color _statusColor() {
    switch (printer.status) {
      case PrinterStatus.ready:
        return Colors.green.shade600;

      case PrinterStatus.connecting:
        return Colors.orange.shade700;

      case PrinterStatus.offline:
        return Colors.grey.shade600;

      case PrinterStatus.error:
        return Colors.red.shade600;

      case PrinterStatus.unknown:
        return Colors.black45;
    }
  }

  IconData _statusIcon() {
    switch (printer.status) {
      case PrinterStatus.ready:
        return Icons.check_circle_rounded;

      case PrinterStatus.connecting:
        return Icons.sync_rounded;

      case PrinterStatus.offline:
        return Icons.cloud_off_rounded;

      case PrinterStatus.error:
        return Icons.error_rounded;

      case PrinterStatus.unknown:
        return Icons.help_outline_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final statusColor = _statusColor();

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: Colors.black.withOpacity(.06),
            ),
          ),
          child: Row(
            children: [
              // ===========================================================
              // PRINTER ICON
              // ===========================================================

              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: statusColor.withOpacity(.08),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  Icons.print_rounded,
                  color: statusColor,
                  size: 23,
                ),
              ),

              const SizedBox(width: 14),

              // ===========================================================
              // PRINTER INFORMATION
              // ===========================================================

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            printer.name,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),

                        if (printer.isDefault) ...[
                          const SizedBox(width: 7),

                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF1F0FF),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: const Text(
                              'DEFAULT',
                              style: TextStyle(
                                fontSize: 8,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF635BFF),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),

                    const SizedBox(height: 5),

                    Text(
                      '${printer.typeLabel} • ${printer.statusLabel}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Colors.black45,
                        fontWeight: FontWeight.w500,
                      ),
                    ),

                    if (printer.address != null &&
                        printer.address!.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        printer.address!,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10,
                          color: Colors.black38,
                        ),
                      ),
                    ],
                  ],
                ),
              ),

              const SizedBox(width: 10),

              // ===========================================================
              // STATUS
              // ===========================================================

              if (isConnecting || isTesting)
                const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                  ),
                )
              else
                Icon(
                  _statusIcon(),
                  color: statusColor,
                  size: 20,
                ),

              const SizedBox(width: 8),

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