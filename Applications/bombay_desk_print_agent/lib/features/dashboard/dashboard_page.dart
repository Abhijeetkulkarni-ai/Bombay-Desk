import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/storage/device_storage.dart';
import '../../services/websocket_service.dart';
import '../printers/printers_page.dart';
import '../../core/storage/printer_storage.dart';
import '../../models/printer.dart';

import 'package:bombay_desk_print_agent/core/config/app_config.dart';

const Color brandGreen = Color(0xFF064E3B);
const Color brandLime = Color(0xFFD9F26A);
const Color brandBackground = Color(0xFFF7F8F3);

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  final DeviceStorage _storage = DeviceStorage();
  final PrinterStorage _printerStorage = PrinterStorage();
  List<PrinterDevice> _printers = [];
  final WebSocketService _webSocketService = WebSocketService();

  StreamSubscription<ConnectionStatus>? _statusSubscription;

  ConnectionStatus _status = ConnectionStatus.disconnected;

  String _agentId = '';
  String _deviceId = '';
  String _restaurantId = '';
  String? _branchId;

  String _restaurantName = '';
  String _branchName = '';
  String _branchCode = '';
  String _agentName = '';
  String _platform = '';

  @override
  void initState() {
    super.initState();

    _statusSubscription = _webSocketService.status.listen((status) {
      if (!mounted) return;

      setState(() {
        _status = status;
      });
    });

    _loadAgent();
  }

  Future<void> _loadPrinters() async {
    final printers = await _printerStorage.getPrinters();

    if (!mounted) return;

    setState(() {
      _printers = printers;
    });
  }

  Future<void> _loadAgent() async {
    final agentId = await _storage.getAgentId();

    final deviceId = await _storage.getDeviceId();

    final restaurantId = await _storage.getRestaurantId();

    final branchId = await _storage.getBranchId();

    final restaurantName = await _storage.getRestaurantName();

    final branchName = await _storage.getBranchName();

    final branchCode = await _storage.getBranchCode();

    final agentName = await _storage.getAgentName();

    final platform = await _storage.getPlatform();

    if (!mounted) return;

    setState(() {
      _agentId = agentId ?? '';
      _deviceId = deviceId ?? '';
      _restaurantId = restaurantId ?? '';
      _branchId = branchId;

      _restaurantName = restaurantName ?? '';

      _branchName = branchName ?? '';

      _branchCode = branchCode ?? '';

      _agentName = agentName ?? '';

      _platform = platform ?? '';
    });

    await _loadPrinters();
    await _connect();
  }

  Future<void> _connect() async {
    final credential = await _storage.getCredential();

    if (credential == null || credential.isEmpty) {
      return;
    }

    if (_agentId.isEmpty || _deviceId.isEmpty || _restaurantId.isEmpty) {
      return;
    }

    try {
      await _webSocketService.connect(
        credential: credential,
        agentId: _agentId,
        deviceId: _deviceId,
        restaurantId: _restaurantId,
        branchId: _branchId,
        name: _agentName,
        platform: _platform,
        websocketUrl: AppConfig.printAgentWebSocketUrl,
      );
    } catch (_) {
      // Status is exposed by WebSocketService.
    }
  }

  String get _statusText {
    switch (_status) {
      case ConnectionStatus.connected:
        return 'Online';

      case ConnectionStatus.connecting:
        return 'Connecting';

      case ConnectionStatus.error:
        return 'Connection error';

      case ConnectionStatus.disconnected:
        return 'Offline';
    }
  }

  String get _connectionDescription {
    switch (_status) {
      case ConnectionStatus.connected:
        return 'Connected to BombayDesk';

      case ConnectionStatus.connecting:
        return 'Connecting to BombayDesk';

      case ConnectionStatus.error:
        return 'Unable to maintain connection';

      case ConnectionStatus.disconnected:
        return 'Print agent is offline';
    }
  }

  Color get _statusColor {
    switch (_status) {
      case ConnectionStatus.connected:
        return const Color(0xFF16805C);

      case ConnectionStatus.connecting:
        return const Color(0xFFB7791F);

      case ConnectionStatus.error:
        return const Color(0xFFC24141);

      case ConnectionStatus.disconnected:
        return const Color(0xFF777777);
    }
  }

  IconData get _statusIcon {
    switch (_status) {
      case ConnectionStatus.connected:
        return Icons.check_rounded;

      case ConnectionStatus.connecting:
        return Icons.sync_rounded;

      case ConnectionStatus.error:
        return Icons.error_outline_rounded;

      case ConnectionStatus.disconnected:
        return Icons.cloud_off_rounded;
    }
  }

  @override
  void dispose() {
    _statusSubscription?.cancel();
    _webSocketService.dispose();
    super.dispose();
  }

  Future<void> _openPrinters() async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => const PrintersPage()));

    await _loadPrinters();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: brandBackground,

      appBar: AppBar(
        backgroundColor: brandBackground,
        elevation: 0,
        scrolledUnderElevation: 0,

        titleSpacing: 20,

        title: const Row(
          children: [
            _BrandMark(),

            SizedBox(width: 10),

            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'BOMBAY DESK',
                  style: TextStyle(
                    fontSize: 14,
                    letterSpacing: .8,
                    fontWeight: FontWeight.w800,
                    color: brandGreen,
                  ),
                ),
                Text(
                  'PRINT AGENT',
                  style: TextStyle(
                    fontSize: 9,
                    letterSpacing: 1.1,
                    fontWeight: FontWeight.w600,
                    color: Colors.black45,
                  ),
                ),
              ],
            ),
          ],
        ),

        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 18),
            child: _StatusPill(
              text: _statusText,
              color: _statusColor,
              icon: _statusIcon,
            ),
          ),
        ],
      ),

      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          children: [
            // =============================================================
            // BRANCH
            // =============================================================

            _BranchCard(
              restaurantName: _restaurantName,
              branchName: _branchName,
              branchCode: _branchCode,
            ),

            const SizedBox(height: 20),

            // =============================================================
            // PRINT SYSTEM
            // =============================================================
            _SectionHeader(
              title: 'Print system',
              action: TextButton(
                onPressed: _openPrinters,
                style: TextButton.styleFrom(
                  foregroundColor: brandGreen,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                ),
                child: const Text(
                  'Manage',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ),

            const SizedBox(height: 8),

            _PrinterCard(printers: _printers, onManage: _openPrinters),

            const SizedBox(height: 20),

            // =============================================================
            // CONNECTION
            // =============================================================
            const _SectionHeader(title: 'Connection'),

            const SizedBox(height: 8),

            _ConnectionCard(
              status: _status,
              statusText: _statusText,
              description: _connectionDescription,
              color: _statusColor,
              icon: _statusIcon,
              onReconnect: _status == ConnectionStatus.connected
                  ? null
                  : _connect,
            ),

            const SizedBox(height: 20),

            // =============================================================
            // DEVICE
            // =============================================================
            const _SectionHeader(title: 'Device'),

            const SizedBox(height: 8),

            _DeviceCard(
              deviceId: _deviceId,
              agentName: _agentName,
              platform: _platform,
            ),

            const SizedBox(height: 14),

            // =============================================================
            // TECHNICAL
            // =============================================================
            _TechnicalInfo(
              agentId: _agentId,
              deviceId: _deviceId,
              restaurantId: _restaurantId,
              branchId: _branchId,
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

class _BrandMark extends StatelessWidget {
  const _BrandMark();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 34,
      height: 34,
      decoration: BoxDecoration(
        color: brandGreen,
        borderRadius: BorderRadius.circular(10),
      ),
      child: const Icon(Icons.print_rounded, color: brandLime, size: 18),
    );
  }
}

// =============================================================================
// BRANCH CARD
// =============================================================================

class _BranchCard extends StatelessWidget {
  const _BranchCard({
    required this.restaurantName,
    required this.branchName,
    required this.branchCode,
  });

  final String restaurantName;
  final String branchName;
  final String branchCode;

  @override
  Widget build(BuildContext context) {
    final restaurant = restaurantName.isEmpty ? 'Restaurant' : restaurantName;

    final branch = branchName.isEmpty ? 'Branch' : branchName;

    return Container(
      padding: const EdgeInsets.all(20),

      decoration: BoxDecoration(
        color: brandGreen,
        borderRadius: BorderRadius.circular(22),
      ),

      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: brandLime,
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(
                  Icons.storefront_rounded,
                  color: brandGreen,
                  size: 21,
                ),
              ),

              const Spacer(),

              if (branchCode.isNotEmpty)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: .10),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    branchCode,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            ],
          ),

          const SizedBox(height: 18),

          Text(
            restaurant,
            style: const TextStyle(
              fontFamily: 'Georgia',
              fontSize: 23,
              fontWeight: FontWeight.w700,
              color: Colors.white,
              letterSpacing: -.4,
            ),
          ),

          const SizedBox(height: 5),

          Row(
            children: [
              const Icon(
                Icons.location_on_outlined,
                size: 15,
                color: Colors.white60,
              ),

              const SizedBox(width: 4),

              Flexible(
                child: Text(
                  branch,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Colors.white70,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// SECTION HEADER
// =============================================================================

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, this.action});

  final String title;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(
          title.toUpperCase(),
          style: const TextStyle(
            fontSize: 10,
            letterSpacing: 1.1,
            fontWeight: FontWeight.w800,
            color: Colors.black45,
          ),
        ),

        const Spacer(),

        ?action,
      ],
    );
  }
}

// =============================================================================
// PRINTER CARD
// =============================================================================

class _PrinterCard extends StatelessWidget {
  const _PrinterCard({required this.printers, required this.onManage});

  final List<PrinterDevice> printers;
  final VoidCallback onManage;

  @override
  Widget build(BuildContext context) {
    final total = printers.length;

    final connected = printers.where((printer) => printer.isConnected).length;

    final ready = printers.where((printer) => printer.isReady).length;

    String title;
    String subtitle;

    if (total == 0) {
      title = 'Printers';
      subtitle = 'No printers configured yet';
    } else if (total == 1) {
      title = printers.first.name;

      subtitle = printers.first.address ?? printers.first.typeLabel;
    } else {
      title = '$total Printers';

      subtitle = '$ready ready • $connected connected';
    }

    final bool hasReadyPrinter = ready > 0;

    return InkWell(
      onTap: onManage,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.all(17),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.black.withValues(alpha: .06)),
        ),
        child: Row(
          children: [
            Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                color: const Color(0xFFEFF5F0),
                borderRadius: BorderRadius.circular(14),
              ),
              child: const Icon(
                Icons.print_rounded,
                color: brandGreen,
                size: 22,
              ),
            ),

            const SizedBox(width: 13),

            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: brandGreen,
                    ),
                  ),

                  const SizedBox(height: 4),

                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11, color: Colors.black45),
                  ),
                ],
              ),
            ),

            if (total > 0) ...[
              const SizedBox(width: 8),

              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                decoration: BoxDecoration(
                  color: hasReadyPrinter
                      ? const Color(0xFFE8F6EE)
                      : const Color(0xFFF1F1F1),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  hasReadyPrinter ? 'READY' : 'OFFLINE',
                  style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w800,
                    color: hasReadyPrinter
                        ? const Color(0xFF16805C)
                        : Colors.black45,
                  ),
                ),
              ),
            ],

            const SizedBox(width: 5),

            const Icon(Icons.chevron_right_rounded, color: Colors.black26),
          ],
        ),
      ),
    );
  }
}

// =============================================================================
// CONNECTION
// =============================================================================

class _ConnectionCard extends StatelessWidget {
  const _ConnectionCard({
    required this.status,
    required this.statusText,
    required this.description,
    required this.color,
    required this.icon,
    required this.onReconnect,
  });

  final ConnectionStatus status;
  final String statusText;
  final String description;
  final Color color;
  final IconData icon;
  final VoidCallback? onReconnect;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(17),

      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.black.withValues(alpha: .06)),
      ),

      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: color.withValues(alpha: .09),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: color, size: 21),
          ),

          const SizedBox(width: 13),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  statusText,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),

                const SizedBox(height: 3),

                Text(
                  description,
                  style: const TextStyle(fontSize: 11, color: Colors.black45),
                ),
              ],
            ),
          ),

          if (status != ConnectionStatus.connected)
            TextButton(
              onPressed: onReconnect,
              style: TextButton.styleFrom(foregroundColor: brandGreen),
              child: const Text(
                'Reconnect',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
              ),
            )
          else
            const Icon(
              Icons.check_circle_rounded,
              color: Color(0xFF16805C),
              size: 20,
            ),
        ],
      ),
    );
  }
}

// =============================================================================
// DEVICE
// =============================================================================

class _DeviceCard extends StatelessWidget {
  const _DeviceCard({
    required this.deviceId,
    required this.agentName,
    required this.platform,
  });

  final String deviceId;
  final String agentName;
  final String platform;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(17),

      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.black.withValues(alpha: .06)),
      ),

      child: Column(
        children: [
          _DeviceRow(
            icon: Icons.smartphone_rounded,
            label: 'Device',
            value: deviceId.isEmpty ? '—' : _shortId(deviceId),
          ),

          const Divider(height: 22),

          _DeviceRow(
            icon: Icons.badge_outlined,
            label: 'Agent',
            value: agentName.isEmpty ? '—' : agentName,
          ),

          const Divider(height: 22),

          _DeviceRow(
            icon: Icons.devices_rounded,
            label: 'Platform',
            value: platform.isEmpty ? '—' : _platformLabel(platform),
          ),
        ],
      ),
    );
  }

  String _shortId(String value) {
    if (value.length <= 16) {
      return value;
    }

    return '${value.substring(0, 8)}…'
        '${value.substring(value.length - 6)}';
  }

  String _platformLabel(String value) {
    switch (value.toLowerCase()) {
      case 'android':
        return 'Android';

      case 'ios':
        return 'iOS';

      case 'windows':
        return 'Windows';

      case 'macos':
        return 'macOS';

      case 'linux':
        return 'Linux';

      default:
        return value;
    }
  }
}

class _DeviceRow extends StatelessWidget {
  const _DeviceRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 18, color: Colors.black38),

        const SizedBox(width: 12),

        Text(
          label,
          style: const TextStyle(fontSize: 11, color: Colors.black45),
        ),

        const Spacer(),

        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );
  }
}

// =============================================================================
// TECHNICAL INFORMATION
// =============================================================================

class _TechnicalInfo extends StatelessWidget {
  const _TechnicalInfo({
    required this.agentId,
    required this.deviceId,
    required this.restaurantId,
    required this.branchId,
  });

  final String agentId;
  final String deviceId;
  final String restaurantId;
  final String? branchId;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.black.withValues(alpha: .05)),
      ),

      child: ExpansionTile(
        tilePadding: const EdgeInsets.symmetric(horizontal: 16),

        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),

        title: const Text(
          'Technical information',
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
        ),

        children: [
          _TechnicalRow(label: 'Agent ID', value: agentId),

          _TechnicalRow(label: 'Device ID', value: deviceId),

          _TechnicalRow(label: 'Restaurant ID', value: restaurantId),

          _TechnicalRow(label: 'Branch ID', value: branchId ?? ''),
        ],
      ),
    );
  }
}

class _TechnicalRow extends StatelessWidget {
  const _TechnicalRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 10, color: Colors.black45),
          ),

          const Spacer(),

          Flexible(
            child: Text(
              value.isEmpty ? '—' : value,
              textAlign: TextAlign.right,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================
// STATUS PILL
// =============================================================================

class _StatusPill extends StatelessWidget {
  const _StatusPill({
    required this.text,
    required this.color,
    required this.icon,
  });

  final String text;
  final Color color;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),

      decoration: BoxDecoration(
        color: color.withValues(alpha: .08),
        borderRadius: BorderRadius.circular(30),
      ),

      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),

          const SizedBox(width: 5),

          Text(
            text,
            style: TextStyle(
              color: color,
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}
