import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';

class PrintersPage extends StatefulWidget {
  const PrintersPage({super.key});

  @override
  State<PrintersPage> createState() => _PrintersPageState();
}

class _PrintersPageState extends State<PrintersPage> {
  final List<_PrintAgent> _agents = [
    _PrintAgent(
      id: 'agent_001',
      name: 'Bombay Desk Print Agent',
      deviceName: 'Abhijeet’s Android',
      platform: 'Android',
      branchName: 'Andheri West',
      online: true,
      printers: [
        _Printer(
          id: 'printer_001',
          name: 'Thermal Printer',
          type: PrinterType.kot,
          connection: 'USB',
          status: PrinterStatus.connected,
          isDefault: true,
          paperSize: '80mm',
        ),
        _Printer(
          id: 'printer_002',
          name: 'Bill Printer',
          type: PrinterType.bill,
          connection: 'Network',
          status: PrinterStatus.connected,
          isDefault: false,
          paperSize: '80mm',
        ),
      ],
    ),
  ];

  Future<void> _refresh() async {
    await Future.delayed(const Duration(milliseconds: 500));

    if (!mounted) return;

    setState(() {});

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Printers refreshed'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _testPrint(_Printer printer) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Test print sent to ${printer.name}'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showPrinterDetails(_Printer printer) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  printer.name,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF293830),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  printer.connection,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF7B8982),
                  ),
                ),
                const SizedBox(height: 20),
                _DetailRow(
                  label: 'Type',
                  value: _printerTypeLabel(printer.type),
                ),
                _DetailRow(
                  label: 'Connection',
                  value: printer.connection,
                ),
                _DetailRow(
                  label: 'Paper',
                  value: printer.paperSize,
                ),
                _DetailRow(
                  label: 'Status',
                  value: _statusLabel(printer.status),
                ),
                _DetailRow(
                  label: 'Default',
                  value: printer.isDefault ? 'Yes' : 'No',
                ),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: FilledButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      _testPrint(printer);
                    },
                    icon: const Icon(Icons.print_outlined),
                    label: const Text('Test Print'),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppTheme.primary,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showAddPrinter() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) {
        return _AddPrinterSheet(
          onAdd: (printer) {
            setState(() {
              if (_agents.isEmpty) {
                _agents.add(
                  _PrintAgent(
                    id: 'agent_001',
                    name: 'Bombay Desk Print Agent',
                    deviceName: 'Current Device',
                    platform: 'Android',
                    branchName: 'Andheri West',
                    online: true,
                    printers: [printer],
                  ),
                );
              } else {
                _agents.first.printers.add(printer);
              }
            });

            Navigator.pop(context);

            ScaffoldMessenger.of(this.context).showSnackBar(
              SnackBar(
                content: Text('${printer.name} added'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          },
        );
      },
    );
  }

  void _setDefaultPrinter(
    _PrintAgent agent,
    _Printer printer,
  ) {
    setState(() {
      for (final item in agent.printers) {
        item.isDefault = item.id == printer.id;
      }
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('${printer.name} set as default'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showAgentMenu(_PrintAgent agent) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(Icons.refresh_rounded),
                title: const Text('Refresh Agent'),
                onTap: () {
                  Navigator.pop(context);

                  ScaffoldMessenger.of(this.context).showSnackBar(
                    const SnackBar(
                      content: Text('Agent refreshed'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
              ListTile(
                leading: const Icon(Icons.link_off_rounded),
                title: const Text('Disconnect Agent'),
                onTap: () {
                  Navigator.pop(context);

                  ScaffoldMessenger.of(this.context).showSnackBar(
                    const SnackBar(
                      content: Text('Agent disconnect is not connected yet'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final totalPrinters = _agents.fold<int>(
      0,
      (total, agent) => total + agent.printers.length,
    );

    final onlineAgents = _agents.where((agent) => agent.online).length;

    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        automaticallyImplyLeading: true,
        backgroundColor: AppTheme.background,
        elevation: 0,
        scrolledUnderElevation: 0,
        titleSpacing: 20,
        toolbarHeight: 72,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Printers',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Print agents and connected printers',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w500,
                color: Color(0xFF7B8982),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _refresh,
            icon: const Icon(
              Icons.refresh_rounded,
              color: AppTheme.primary,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showAddPrinter,
        backgroundColor: AppTheme.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text(
          'Add Printer',
          style: TextStyle(
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 110),
          children: [
            Row(
              children: [
                Expanded(
                  child: _StatCard(
                    icon: Icons.print_outlined,
                    value: '$totalPrinters',
                    label: 'Printers',
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _StatCard(
                    icon: Icons.devices_outlined,
                    value: '${_agents.length}',
                    label: 'Agents',
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _StatCard(
                    icon: Icons.wifi_rounded,
                    value: '$onlineAgents',
                    label: 'Online',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            const _SectionTitle(
              title: 'Print Agents',
            ),
            const SizedBox(height: 10),
            if (_agents.isEmpty)
              _EmptyState(
                icon: Icons.print_disabled_outlined,
                title: 'No print agents',
                subtitle:
                    'Connect Bombay Desk Print Agent to start printing.',
                actionLabel: 'Connect Agent',
                onAction: _showConnectAgent,
              )
            else
              ..._agents.map(
                (agent) => _AgentCard(
                  agent: agent,
                  onMenu: () => _showAgentMenu(agent),
                  onPrinterTap: _showPrinterDetails,
                  onSetDefault: (printer) {
                    _setDefaultPrinter(agent, printer);
                  },
                  onTestPrint: _testPrint,
                ),
              ),
            const SizedBox(height: 24),
            _InfoCard(
              icon: Icons.info_outline_rounded,
              title: 'How printing works',
              description:
                  'Bombay Desk sends print jobs to your Print Agent. '
                  'The agent connects to your local printers and handles '
                  'KOT, bills and other print jobs.',
            ),
          ],
        ),
      ),
    );
  }

  void _showConnectAgent() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Connect Print Agent',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF293830),
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Open Bombay Desk Print Agent on the device connected '
                  'to your printer and enter the pairing code.',
                  style: TextStyle(
                    fontSize: 12,
                    height: 1.5,
                    color: Color(0xFF7B8982),
                  ),
                ),
                const SizedBox(height: 20),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF5F8F6),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: const Color(0xFFE1E8E3),
                    ),
                  ),
                  child: const Column(
                    children: [
                      Icon(
                        Icons.qr_code_2_rounded,
                        size: 80,
                        color: AppTheme.primary,
                      ),
                      SizedBox(height: 12),
                      Text(
                        'Pairing code',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF7B8982),
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        '------',
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 4,
                          color: AppTheme.primary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                    },
                    icon: const Icon(Icons.close),
                    label: const Text('Close'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppTheme.primary,
                      side: const BorderSide(
                        color: Color(0xFFD7E0DA),
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _AgentCard extends StatelessWidget {
  final _PrintAgent agent;
  final VoidCallback onMenu;
  final void Function(_Printer printer) onPrinterTap;
  final void Function(_Printer printer) onSetDefault;
  final void Function(_Printer printer) onTestPrint;

  const _AgentCard({
    required this.agent,
    required this.onMenu,
    required this.onPrinterTap,
    required this.onSetDefault,
    required this.onTestPrint,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: const Color(0xFFE1E8E3),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(15),
        child: Column(
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: agent.online
                        ? const Color(0xFFEEF7F1)
                        : const Color(0xFFF2F3F3),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: Icon(
                    Icons.print_rounded,
                    color: agent.online
                        ? AppTheme.primary
                        : const Color(0xFF8A9690),
                    size: 21,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        agent.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF293830),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${agent.deviceName} • ${agent.platform}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10,
                          color: Color(0xFF8A9690),
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: onMenu,
                  icon: const Icon(
                    Icons.more_vert_rounded,
                    size: 20,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                _StatusBadge(
                  online: agent.online,
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF5F7F5),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    agent.branchName,
                    style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF69766F),
                    ),
                  ),
                ),
                const Spacer(),
                Text(
                  '${agent.printers.length} printer${agent.printers.length == 1 ? '' : 's'}',
                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF89958F),
                  ),
                ),
              ],
            ),
            if (agent.printers.isNotEmpty) ...[
              const SizedBox(height: 14),
              const Divider(
                height: 1,
                color: Color(0xFFE9EEEA),
              ),
              const SizedBox(height: 8),
              ...agent.printers.map(
                (printer) {
                  return _PrinterTile(
                    printer: printer,
                    onTap: () => onPrinterTap(printer),
                    onSetDefault: () => onSetDefault(printer),
                    onTestPrint: () => onTestPrint(printer),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _PrinterTile extends StatelessWidget {
  final _Printer printer;
  final VoidCallback onTap;
  final VoidCallback onSetDefault;
  final VoidCallback onTestPrint;

  const _PrinterTile({
    required this.printer,
    required this.onTap,
    required this.onSetDefault,
    required this.onTestPrint,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(
          vertical: 9,
        ),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: const Color(0xFFF5F8F6),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                _printerIcon(printer.type),
                size: 18,
                color: AppTheme.primary,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          printer.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF34423A),
                          ),
                        ),
                      ),
                      if (printer.isDefault) ...[
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF7F1),
                            borderRadius: BorderRadius.circular(5),
                          ),
                          child: const Text(
                            'DEFAULT',
                            style: TextStyle(
                              fontSize: 7,
                              fontWeight: FontWeight.w900,
                              color: AppTheme.primary,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '${_printerTypeLabel(printer.type)} • ${printer.connection} • ${printer.paperSize}',
                    style: const TextStyle(
                      fontSize: 9,
                      color: Color(0xFF8A9690),
                    ),
                  ),
                ],
              ),
            ),
            PopupMenuButton<String>(
              padding: EdgeInsets.zero,
              icon: const Icon(
                Icons.more_horiz_rounded,
                size: 19,
                color: Color(0xFF89958F),
              ),
              onSelected: (value) {
                if (value == 'default') {
                  onSetDefault();
                }

                if (value == 'test') {
                  onTestPrint();
                }

                if (value == 'details') {
                  onTap();
                }
              },
              itemBuilder: (context) => const [
                PopupMenuItem(
                  value: 'test',
                  child: Text('Test Print'),
                ),
                PopupMenuItem(
                  value: 'default',
                  child: Text('Set as Default'),
                ),
                PopupMenuItem(
                  value: 'details',
                  child: Text('Details'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _AddPrinterSheet extends StatefulWidget {
  final ValueChanged<_Printer> onAdd;

  const _AddPrinterSheet({
    required this.onAdd,
  });

  @override
  State<_AddPrinterSheet> createState() => _AddPrinterSheetState();
}

class _AddPrinterSheetState extends State<_AddPrinterSheet> {
  final _nameController = TextEditingController();
  final _connectionController = TextEditingController();

  PrinterType _type = PrinterType.kot;
  String _paperSize = '80mm';

  @override
  void dispose() {
    _nameController.dispose();
    _connectionController.dispose();
    super.dispose();
  }

  void _submit() {
    final name = _nameController.text.trim();

    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Enter printer name'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    final printer = _Printer(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      name: name,
      type: _type,
      connection: _connectionController.text.trim().isEmpty
          ? 'USB'
          : _connectionController.text.trim(),
      status: PrinterStatus.connected,
      isDefault: false,
      paperSize: _paperSize,
    );

    widget.onAdd(printer);
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          8,
          20,
          20 + MediaQuery.of(context).viewInsets.bottom,
        ),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Add Printer',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF293830),
                ),
              ),
              const SizedBox(height: 18),
              TextField(
                controller: _nameController,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'Printer name',
                  hintText: 'e.g. Kitchen Printer',
                  prefixIcon: Icon(Icons.print_outlined),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<PrinterType>(
                initialValue: _type,
                decoration: const InputDecoration(
                  labelText: 'Printer purpose',
                  prefixIcon: Icon(Icons.category_outlined),
                ),
                items: const [
                  DropdownMenuItem(
                    value: PrinterType.kot,
                    child: Text('KOT / Kitchen'),
                  ),
                  DropdownMenuItem(
                    value: PrinterType.bill,
                    child: Text('Bill / Receipt'),
                  ),
                  DropdownMenuItem(
                    value: PrinterType.a4,
                    child: Text('A4 / Office'),
                  ),
                ],
                onChanged: (value) {
                  if (value != null) {
                    setState(() {
                      _type = value;
                    });
                  }
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _paperSize,
                decoration: const InputDecoration(
                  labelText: 'Paper size',
                  prefixIcon: Icon(Icons.straighten_outlined),
                ),
                items: const [
                  DropdownMenuItem(
                    value: '80mm',
                    child: Text('80mm Thermal'),
                  ),
                  DropdownMenuItem(
                    value: '58mm',
                    child: Text('58mm Thermal'),
                  ),
                  DropdownMenuItem(
                    value: 'A4',
                    child: Text('A4'),
                  ),
                ],
                onChanged: (value) {
                  if (value != null) {
                    setState(() {
                      _paperSize = value;
                    });
                  }
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _connectionController,
                decoration: const InputDecoration(
                  labelText: 'Connection',
                  hintText: 'USB / Network / Bluetooth',
                  prefixIcon: Icon(Icons.cable_outlined),
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 48,
                child: FilledButton.icon(
                  onPressed: _submit,
                  icon: const Icon(Icons.add),
                  label: const Text(
                    'Add Printer',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  style: FilledButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String value;
  final String label;

  const _StatCard({
    required this.icon,
    required this.value,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(15),
        border: Border.all(
          color: const Color(0xFFE1E8E3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            icon,
            size: 17,
            color: AppTheme.primary,
          ),
          const SizedBox(height: 9),
          Text(
            value,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: Color(0xFF293830),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w600,
              color: Color(0xFF8A9690),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  final bool online;

  const _StatusBadge({
    required this.online,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: 9,
        vertical: 5,
      ),
      decoration: BoxDecoration(
        color: online
            ? const Color(0xFFEEF7F1)
            : const Color(0xFFF3F4F4),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              color: online
                  ? const Color(0xFF2F8F5B)
                  : const Color(0xFF929B96),
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 5),
          Text(
            online ? 'Online' : 'Offline',
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w800,
              color: online
                  ? const Color(0xFF26784B)
                  : const Color(0xFF7B8580),
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String description;

  const _InfoCard({
    required this.icon,
    required this.title,
    required this.description,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F6F3),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: const Color(0xFFDCE7E0),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.info_outline_rounded,
            size: 19,
            color: AppTheme.primary,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF34423A),
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  description,
                  style: const TextStyle(
                    fontSize: 10,
                    height: 1.45,
                    color: Color(0xFF75827B),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final String actionLabel;
  final VoidCallback onAction;

  const _EmptyState({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.actionLabel,
    required this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: const Color(0xFFE1E8E3),
        ),
      ),
      child: Column(
        children: [
          Icon(
            icon,
            size: 40,
            color: const Color(0xFF8A9690),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: Color(0xFF34423A),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 10,
              height: 1.4,
              color: Color(0xFF8A9690),
            ),
          ),
          const SizedBox(height: 15),
          OutlinedButton(
            onPressed: onAction,
            child: Text(actionLabel),
          ),
        ],
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;

  const _DetailRow({
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 11,
                color: Color(0xFF89958F),
              ),
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: Color(0xFF34423A),
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final String title;

  const _SectionTitle({
    required this.title,
  });

  @override
  Widget build(BuildContext context) {
    return Text(
      title.toUpperCase(),
      style: const TextStyle(
        fontSize: 9,
        fontWeight: FontWeight.w800,
        letterSpacing: 0.8,
        color: Color(0xFF89958F),
      ),
    );
  }
}

enum PrinterType {
  kot,
  bill,
  a4,
}

enum PrinterStatus {
  connected,
  disconnected,
  error,
}

class _Printer {
  final String id;
  String name;
  PrinterType type;
  String connection;
  PrinterStatus status;
  bool isDefault;
  String paperSize;

  _Printer({
    required this.id,
    required this.name,
    required this.type,
    required this.connection,
    required this.status,
    required this.isDefault,
    required this.paperSize,
  });
}

class _PrintAgent {
  final String id;
  String name;
  String deviceName;
  String platform;
  String branchName;
  bool online;
  final List<_Printer> printers;

  _PrintAgent({
    required this.id,
    required this.name,
    required this.deviceName,
    required this.platform,
    required this.branchName,
    required this.online,
    required this.printers,
  });
}

IconData _printerIcon(PrinterType type) {
  switch (type) {
    case PrinterType.kot:
      return Icons.restaurant_outlined;
    case PrinterType.bill:
      return Icons.receipt_long_outlined;
    case PrinterType.a4:
      return Icons.description_outlined;
  }
}

String _printerTypeLabel(PrinterType type) {
  switch (type) {
    case PrinterType.kot:
      return 'KOT / Kitchen';
    case PrinterType.bill:
      return 'Bill / Receipt';
    case PrinterType.a4:
      return 'A4 / Office';
  }
}

String _statusLabel(PrinterStatus status) {
  switch (status) {
    case PrinterStatus.connected:
      return 'Connected';
    case PrinterStatus.disconnected:
      return 'Disconnected';
    case PrinterStatus.error:
      return 'Error';
  }
}