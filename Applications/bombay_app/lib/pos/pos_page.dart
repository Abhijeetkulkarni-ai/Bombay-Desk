import 'dart:async';

import 'package:flutter/material.dart';

import './pos_service.dart';

/// Responsive Bombay Desk POS screen.

/// Pass the selected branch ID: PosPage(branchId: selectedBranchId)*

class PosPage extends StatefulWidget {
  const PosPage({super.key, required this.branchId, this.service});

  final String branchId;

  final PosBackendService? service;

  @override
  State<PosPage> createState() => _PosPageState();
}

class _CartLine {
  _CartLine(this.item) : note = null, quantity = 1;

  final PosMenuItem item;

  int quantity;

  String? note;

  double get total => item.price * quantity;
}

class _PosPageState extends State<PosPage> {
  late final PosBackendService _service;

  late final bool _ownsService;

  StreamSubscription<PosRealtimeEvent>? _eventsSub;

  PosBootstrap? _bootstrap;

  bool _loading = true;

  bool _busy = false;

  String? _error;

  String _screen = 'POS';

  String _category = 'All';

  String _search = '';

  String _orderType = 'dine_in';

  String? _selectedTableId;

  String? _activeOrderId;

  String? _activeSessionId;

  final Map<String, _CartLine> _cart = {};

  List<PosOrder> _openOrders = [];

  // Table IDs with a confirmed open session.
  final Set<String> _activeSessionTableIds = <String>{};

  final _discountController = TextEditingController(text: '0');

  @override
  void initState() {
    super.initState();

    _ownsService = widget.service == null;

    _service = widget.service ?? PosBackendService();

    _load();
  }

  @override
  void dispose() {
    _eventsSub?.cancel();

    if (_ownsService) _service.dispose();

    _discountController.dispose();

    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;

      _error = null;
    });

    try {
      final data = await _service.loadPos(branchId: widget.branchId);

      if (!mounted) return;

      setState(() => _bootstrap = data);

      await _refreshTableSessions();
      await _refreshOrders();

      _eventsSub ??= _service.events.listen(_onRealtimeEvent);

      await _service.connectRealtime(widget.branchId);
    } catch (e) {
      if (mounted) setState(() => _error = _message(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _message(Object e) => e.toString().replaceFirst('Exception: ', '');

  Future<void> _refreshOrders() async {
    try {
      final orders = await _service.getOpenOrders(branchId: widget.branchId);

      if (!mounted) return;

      setState(() => _openOrders = orders);
    } catch (_) {
      // Keep the menu available if the open-orders endpoint is temporarily unavailable.
    }
  }

  Future<void> _refreshTableSessions() async {
    final tables = _bootstrap?.tables ?? <PosTable>[];
    if (tables.isEmpty) return;

    final results = await Future.wait<String?>(
      tables.map((table) async {
        try {
          final response = await _service.getTableSession(
            tableId: table.id,
            branchId: widget.branchId,
          );
          final session = response['session'];
          if (session is Map) {
            final id = session['id']?.toString();
            if (id != null && id.isNotEmpty) return table.id;
          }
          return null;
        } catch (_) {
          // Do not mark a previously occupied table available on API failure.
          return _activeSessionTableIds.contains(table.id) ? table.id : null;
        }
      }),
    );

    if (!mounted) return;
    setState(() {
      _activeSessionTableIds
        ..clear()
        ..addAll(results.whereType<String>());
    });
  }

  void _onRealtimeEvent(PosRealtimeEvent event) {
    if (!mounted) return;

    if (event.branchId != null && event.branchId != widget.branchId) return;

    if (event.type.startsWith('order.') || event.type == 'connection.ready') {
      _refreshOrders();
    }

    if (event.type.startsWith('table.') ||
        event.type.startsWith('session.') ||
        event.type.startsWith('order.') ||
        event.type == 'tables.sync' ||
        event.type == 'connection.ready') {
      _refreshTableSessions();
    }
  }

  List<PosMenuItem> get _visibleItems {
    final items = _bootstrap?.menuItems ?? <PosMenuItem>[];

    return items.where((item) {
      final categoryMatch = _category == 'All' || item.category == _category;

      final q = _search.trim().toLowerCase();

      return categoryMatch &&
          (q.isEmpty || item.name.toLowerCase().contains(q));
    }).toList();
  }

  double get _subtotal => _cart.values.fold(0, (sum, line) => sum + line.total);

  double get _discount => (double.tryParse(_discountController.text) ?? 0)
      .clamp(0, _subtotal)
      .toDouble();

  double get _tax => _cart.values.fold(
    0.0,

    (sum, line) => sum + line.total * line.item.taxRate / 100,
  );

  double get _total =>
      (_subtotal - _discount + _tax).clamp(0, double.infinity).toDouble();

  int get _itemCount =>
      _cart.values.fold(0, (sum, line) => sum + line.quantity);

  void _add(PosMenuItem item) {
    setState(() {
      final line = _cart[item.id];

      if (line == null) {
        _cart[item.id] = _CartLine(item);
      } else {
        line.quantity++;
      }
    });
  }

  void _changeQty(String id, int delta) {
    setState(() {
      final line = _cart[id];

      if (line == null) return;

      line.quantity += delta;

      if (line.quantity <= 0) _cart.remove(id);
    });
  }

  Future<void> _run(Future<void> Function() action) async {
    if (_busy) return;

    setState(() => _busy = true);

    try {
      await action();
    } catch (e) {
      if (mounted) _snack(_message(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _snack(String message) =>
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(message)));

  Future<void> _openTable(PosTable table) async {
    setState(() {
      _selectedTableId = table.id;

      _orderType = 'dine_in';
    });

    await _run(() async {
      final session = await _service.getTableSession(
        tableId: table.id,

        branchId: widget.branchId,
      );

      final raw = session['session'];

      if (raw is Map && raw['id'] != null) {
        _activeSessionTableIds.add(table.id);
        _activeSessionId = raw['id'].toString();
        if (mounted) setState(() {});

        if (_activeSessionId != null && _activeSessionId!.isNotEmpty) {
          final bill = await _service.getSessionBill(
            sessionId: _activeSessionId!,

            branchId: widget.branchId,
          );

          final rawItems = bill['items'];

          if (rawItems is List) {
            // Existing session lines are shown in the bill screen; avoid silently duplicating them in a new cart.
          }
        }
      } else {
        final opened = await _service.openSession(
          tableId: table.id,

          branchId: widget.branchId,
        );

        final openedSession = opened['session'];

        _activeSessionId = openedSession is Map
            ? openedSession['id']?.toString()
            : opened['id']?.toString();

        if (_activeSessionId != null && _activeSessionId!.isNotEmpty) {
          _activeSessionTableIds.add(table.id);
          if (mounted) setState(() {});
        }
      }
    });
  }

  Future<void> _submitOrder() async {
    if (_cart.isEmpty) {
      _snack('Add at least one item first.');

      return;
    }

    await _run(() async {
      final order = await _service.createOrder(
        branchId: widget.branchId,

        tableId: _orderType == 'dine_in' ? _selectedTableId : null,

        orderType: _orderType,

        discount: _discount,

        items: _cart.values
            .map(
              (line) => PosCreateOrderItem(
                menuItemId: line.item.id,

                itemName: line.item.name,

                quantity: line.quantity,

                unitPrice: line.item.price,

                taxRate: line.item.taxRate,

                discount: 0,

                notes: line.note,
              ),
            )
            .toList(),
      );

      await _service.sendToKitchen(order.id);

      if (!mounted) return;

      setState(() {
        _cart.clear();

        _discountController.text = '0';

        _activeOrderId = order.id;
      });

      await _refreshOrders();

      await _showSuccessAnimation(
        title: 'Order confirmed!',

        message: 'Your order has been sent to the kitchen.',

        icon: Icons.restaurant,
      );
    });
  }

  Future<void> _showSuccessAnimation({
    required String title,

    required String message,

    required IconData icon,
  }) async {
    if (!mounted) return;

    await showGeneralDialog<void>(
      context: context,

      barrierDismissible: false,

      barrierLabel: 'Success',

      barrierColor: Colors.black54,

      transitionDuration: const Duration(milliseconds: 280),

      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return Center(
          child: Material(
            color: Colors.transparent,

            child: Container(
              width: 320,

              margin: const EdgeInsets.all(24),

              padding: const EdgeInsets.fromLTRB(24, 28, 24, 22),

              decoration: BoxDecoration(
                color: Colors.white,

                borderRadius: BorderRadius.circular(28),
              ),

              child: Column(
                mainAxisSize: MainAxisSize.min,

                children: [
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0.35, end: 1),

                    duration: const Duration(milliseconds: 550),

                    curve: Curves.elasticOut,

                    builder: (context, value, child) =>
                        Transform.scale(scale: value, child: child),

                    child: Container(
                      width: 88,

                      height: 88,

                      decoration: BoxDecoration(
                        color: const Color(0xFFE1F7EA),

                        shape: BoxShape.circle,

                        border: Border.all(
                          color: const Color(0xFFB7EACB),

                          width: 2,
                        ),
                      ),

                      child: Icon(
                        icon,

                        color: const Color(0xFF16834A),

                        size: 42,
                      ),
                    ),
                  ),

                  const SizedBox(height: 20),

                  Text(
                    title,

                    textAlign: TextAlign.center,

                    style: const TextStyle(
                      fontSize: 22,

                      fontWeight: FontWeight.w800,
                    ),
                  ),

                  const SizedBox(height: 8),

                  Text(
                    message,

                    textAlign: TextAlign.center,

                    style: const TextStyle(
                      color: Color(0xFF667085),

                      height: 1.4,
                    ),
                  ),

                  const SizedBox(height: 24),

                  SizedBox(
                    width: double.infinity,

                    child: FilledButton(
                      onPressed: () => Navigator.of(dialogContext).pop(),

                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF16834A),

                        padding: const EdgeInsets.symmetric(vertical: 14),

                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),

                      child: const Text('Continue'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },

      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final curved = CurvedAnimation(
          parent: animation,

          curve: Curves.easeOutBack,
        );

        return FadeTransition(
          opacity: animation,

          child: ScaleTransition(scale: curved, child: child),
        );
      },
    );
  }

  void _returnToPosHome() {
    if (!mounted) return;

    setState(() {
      _screen = 'POS';

      _cart.clear();

      _discountController.text = '0';

      _selectedTableId = null;

      _activeOrderId = null;

      _activeSessionId = null;

      _orderType = 'dine_in';
    });
  }

  Future<void> _payOrder(PosOrder order) async {
    // Orders attached to a table session must settle the entire session bill.

    final sessionId = order.sessionId;

    Map<String, dynamic>? sessionBill;

    double billTotal = order.total;

    double alreadyPaid = order.paidAmount;

    double due = order.remainingAmount;

    if (sessionId != null && sessionId.trim().isNotEmpty) {
      sessionBill = await _service.getSessionBill(
        sessionId: sessionId,

        branchId: widget.branchId,
      );

      final rawBill = sessionBill['bill'];

      if (rawBill is Map) {
        sessionBill = Map<String, dynamic>.from(rawBill);
      }

      double? readAmount(Iterable<String> keys) {
        for (final key in keys) {
          final value = sessionBill?[key];

          final parsed = double.tryParse(value?.toString() ?? '');

          if (parsed != null) return parsed;
        }

        return null;
      }

      billTotal =
          readAmount(['total', 'total_amount', 'grand_total']) ?? billTotal;

      alreadyPaid =
          readAmount(['paid_amount', 'paid', 'amount_paid']) ?? alreadyPaid;

      due =
          readAmount([
            'remaining_amount',

            'remaining',

            'balance_due',

            'due_amount',
          ]) ??
          (billTotal - alreadyPaid);
    }

    if (due <= 0.009) {
      await _refreshOrders();

      _snack('This bill is already paid.');

      return;
    }

    final isSessionBill = sessionId != null && sessionId.trim().isNotEmpty;

    final method = await showModalBottomSheet<String>(
      context: context,

      showDragHandle: true,

      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),

          child: Column(
            mainAxisSize: MainAxisSize.min,

            crossAxisAlignment: CrossAxisAlignment.stretch,

            children: [
              Text(
                isSessionBill
                    ? 'Settle ${order.tableLabel ?? 'table'} session'
                    : 'Settle ${order.orderNumber.isEmpty ? 'order' : order.orderNumber}',

                style: Theme.of(context).textTheme.titleLarge,
              ),

              const SizedBox(height: 8),

              Text('Bill total: ${_money(billTotal)}'),

              Text('Already paid: ${_money(alreadyPaid)}'),

              Text(
                'Amount due: ${_money(due)}',

                style: const TextStyle(fontWeight: FontWeight.w800),
              ),

              if (isSessionBill) ...[
                const SizedBox(height: 4),

                const Text(
                  'This payment settles the complete table session bill.',
                ),
              ],

              const SizedBox(height: 16),

              for (final m in ['cash', 'upi', 'card'])
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),

                  child: OutlinedButton(
                    onPressed: () => Navigator.pop(context, m),

                    child: Text('Pay by ${m.toUpperCase()}'),
                  ),
                ),
            ],
          ),
        ),
      ),
    );

    if (method == null) return;

    await _run(() async {
      if (isSessionBill) {
        await _service.paySession(
          sessionId: sessionId,

          branchId: widget.branchId,

          method: method,

          amount: due,
        );
      } else {
        await _service.payOrder(
          orderId: order.id,

          branchId: widget.branchId,

          method: method,

          amount: due,
        );
      }

      await _refreshOrders();

      if (mounted) {
        await _showSuccessAnimation(
          title: 'Bill paid successfully!',

          message: isSessionBill
              ? 'The complete table session bill has been settled.'
              : 'The order payment has been completed.',

          icon: Icons.check_rounded,
        );

        _returnToPosHome();
      }
    });
  }

  String _money(num value) => '₹${value.toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);

    final wide = size.width >= 900;

    final compact = size.width < 600;

    return Theme(
      data: Theme.of(context).copyWith(
        scaffoldBackgroundColor: const Color(0xFFEAF5F7),

        cardTheme: CardThemeData(
          color: Colors.white,

          elevation: 0,

          margin: EdgeInsets.zero,

          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),

            side: const BorderSide(color: Color(0xFFDCE9EC)),
          ),
        ),

        inputDecorationTheme: InputDecorationTheme(
          filled: true,

          fillColor: Colors.white,

          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,

            vertical: 14,
          ),

          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),

            borderSide: const BorderSide(color: Color(0xFFDCE9EC)),
          ),

          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),

            borderSide: const BorderSide(color: Color(0xFFDCE9EC)),
          ),

          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),

            borderSide: const BorderSide(color: Color(0xFF08758A), width: 1.5),
          ),
        ),

        colorScheme: Theme.of(context).colorScheme.copyWith(
          primary: const Color(0xFF08758A),

          secondary: const Color(0xFF9ADBE1),

          surface: Colors.white,
        ),
      ),

      child: Scaffold(
        backgroundColor: const Color(0xFFEAF5F7),

        appBar: AppBar(
          backgroundColor: const Color(0xFFEAF5F7),

          surfaceTintColor: Colors.transparent,

          elevation: 0,

          titleSpacing: compact ? 12 : 20,

          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,

            children: [
              Text(
                _bootstrap?.restaurant?.name ?? '',

                maxLines: 1,

                overflow: TextOverflow.ellipsis,
              ),

              Text(
                _bootstrap?.branch?.name ?? '',

                style: Theme.of(context).textTheme.labelSmall,
              ),
            ],
          ),

          actions: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),

              child: Center(
                child: _ConnectionPill(connected: _service.isConnected),
              ),
            ),

            IconButton(
              tooltip: 'Refresh',

              onPressed: _load,

              icon: const Icon(Icons.refresh),
            ),

            if (!compact) const SizedBox(width: 8),
          ],
        ),

        body: Column(
          children: [
            _sectionNavigation(compact: compact),

            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 260),

                switchInCurve: Curves.easeOutCubic,

                switchOutCurve: Curves.easeInCubic,

                child: _loading
                    ? const Center(
                        key: ValueKey('loading'),

                        child: CircularProgressIndicator(),
                      )
                    : _error != null && _bootstrap == null
                    ? _ErrorView(
                        key: const ValueKey('error'),

                        message: _error!,

                        onRetry: _load,
                      )
                    : _screen == 'POS'
                    ? (wide
                          ? Row(
                              key: const ValueKey('pos-wide'),

                              children: [
                                Expanded(flex: 7, child: _menuPane()),

                                SizedBox(width: 370, child: _cartPane()),
                              ],
                            )
                          : Column(
                              key: const ValueKey('pos-compact'),

                              children: [
                                Expanded(child: _menuPane()),

                                if (_cart.isNotEmpty) _mobileCartBar(),
                              ],
                            ))
                    : _screen == 'Tables'
                    ? KeyedSubtree(
                        key: const ValueKey('tables'),

                        child: _tablesView(),
                      )
                    : KeyedSubtree(
                        key: const ValueKey('open-bills'),

                        child: _openBillsView(),
                      ),
              ),
            ),
          ],
        ),

        floatingActionButton:
            size.width >= 600 && !wide && _screen == 'POS' && _cart.isNotEmpty
            ? FloatingActionButton.extended(
                onPressed: () => _showCartSheet(),

                icon: const Icon(Icons.shopping_basket),

                label: Text('$_itemCount · ${_money(_total)}'),
              )
            : null,
      ),
    );
  }

  Widget _sectionNavigation({required bool compact}) {
    const sections = [
      ('POS', Icons.point_of_sale_rounded),

      ('Tables', Icons.table_restaurant_rounded),

      ('Open bills', Icons.receipt_long_rounded),
    ];

    return SizedBox(
      height: 56,

      child: ListView.separated(
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 12 : 20,

          vertical: 6,
        ),

        scrollDirection: Axis.horizontal,

        itemCount: sections.length,

        separatorBuilder: (_, _) => const SizedBox(width: 8),

        itemBuilder: (context, index) {
          final section = sections[index];

          final selected = _screen == section.$1;

          return ChoiceChip(
            selected: selected,

            showCheckmark: false,

            avatar: Icon(
              section.$2,

              size: 17,

              color: selected ? Colors.white : const Color(0xFF547078),
            ),

            label: Text(section.$1),

            labelStyle: TextStyle(
              fontWeight: FontWeight.w700,

              color: selected ? Colors.white : const Color(0xFF547078),
            ),

            backgroundColor: Colors.white,

            selectedColor: const Color(0xFF08758A),

            side: BorderSide(
              color: selected
                  ? const Color(0xFF08758A)
                  : const Color(0xFFDCE9EC),
            ),

            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),

            onSelected: (_) => setState(() => _screen = section.$1),
          );
        },
      ),
    );
  }

  Widget _menuPane() {
    final categories = [
      'All',

      ...?_bootstrap?.categories.where((c) => c != 'All'),
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,

      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),

          child: TextField(
            onChanged: (v) => setState(() => _search = v),

            decoration: InputDecoration(
              hintText: 'Search menu items',

              prefixIcon: const Icon(Icons.search),

              suffixIcon: _search.isEmpty
                  ? null
                  : IconButton(
                      onPressed: () => setState(() => _search = ''),

                      icon: const Icon(Icons.close),
                    ),

              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),

        SizedBox(
          height: 48,

          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),

            scrollDirection: Axis.horizontal,

            itemCount: categories.length,

            separatorBuilder: (_, _) => const SizedBox(width: 8),

            itemBuilder: (_, i) => ChoiceChip(
              label: Text(categories[i]),

              selected: _category == categories[i],

              onSelected: (_) => setState(() => _category = categories[i]),
            ),
          ),
        ),

        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final width = constraints.maxWidth;

              final count = width >= 900
                  ? 4
                  : width >= 620
                  ? 3
                  : width >= 390
                  ? 2
                  : 1;

              return GridView.builder(
                padding: const EdgeInsets.all(16),

                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: count,

                  crossAxisSpacing: 12,

                  mainAxisSpacing: 12,

                  childAspectRatio: width < 390
                      ? 3.1
                      : width >= 900
                      ? 1.35
                      : 1.15,
                ),

                itemCount: _visibleItems.length,

                itemBuilder: (_, i) {
                  final item = _visibleItems[i];

                  final qty = _cart[item.id]?.quantity ?? 0;

                  return Card(
                    clipBehavior: Clip.antiAlias,

                    child: InkWell(
                      borderRadius: BorderRadius.circular(20),

                      onTap: () => _add(item),

                      child: Padding(
                        padding: const EdgeInsets.all(14),

                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,

                          children: [
                            Expanded(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,

                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,

                                      children: [
                                        Text(
                                          item.name,

                                          maxLines: 2,

                                          overflow: TextOverflow.ellipsis,

                                          style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),

                                        const SizedBox(height: 4),

                                        Text(
                                          item.category,

                                          maxLines: 1,

                                          overflow: TextOverflow.ellipsis,

                                          style: Theme.of(context)
                                              .textTheme
                                              .bodySmall,
                                        ),
                                      ],
                                    ),
                                  ),

                                  if (qty > 0)
                                    CircleAvatar(
                                      radius: 13,

                                      backgroundColor: const Color(0xFF08758A),

                                      child: Text(
                                        '$qty',

                                        style: const TextStyle(
                                          fontSize: 12,

                                          color: Colors.white,

                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),

                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    _money(item.price),

                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),

                                IconButton(
                                  onPressed: () => _add(item),

                                  visualDensity: VisualDensity.compact,

                                  icon: const Icon(
                                    Icons.add_circle,

                                    color: Color(0xFF7C3AED),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _cartPane() => Container(
    decoration: BoxDecoration(
      border: Border(left: BorderSide(color: Theme.of(context).dividerColor)),
    ),

    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,

      children: [
        Padding(
          padding: const EdgeInsets.all(16),

          child: Row(
            children: [
              const Expanded(
                child: Text(
                  'Current order',

                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                ),
              ),

              TextButton(
                onPressed: _cart.isEmpty ? null : () => setState(_cart.clear),

                child: const Text('Clear'),
              ),
            ],
          ),
        ),

        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),

          child: SegmentedButton<String>(
            segments: const [
              ButtonSegment(
                value: 'dine_in',

                label: Text('Dine in'),

                icon: Icon(Icons.table_restaurant),
              ),

              ButtonSegment(
                value: 'takeaway',

                label: Text('Takeaway'),

                icon: Icon(Icons.takeout_dining),
              ),
            ],

            selected: {_orderType},

            onSelectionChanged: (s) => setState(() {
              _orderType = s.first;

              if (_orderType != 'dine_in') _selectedTableId = null;
            }),
          ),
        ),

        if (_orderType == 'dine_in')
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),

            child: _tableSelector(),
          ),

        const Divider(height: 24),

        Expanded(
          child: _cart.isEmpty
              ? const Center(child: Text('Tap a menu item to add it'))
              : ListView(
                  children: _cart.values
                      .map(
                        (line) => ListTile(
                          title: Text(
                            line.item.name,

                            maxLines: 2,

                            overflow: TextOverflow.ellipsis,
                          ),

                          subtitle: Text('${_money(line.item.price)} each'),

                          leading: IconButton(
                            onPressed: () => _changeQty(line.item.id, -1),

                            icon: const Icon(Icons.remove_circle_outline),
                          ),

                          trailing: SizedBox(
                            width: 100,

                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.end,

                              children: [
                                Text('${line.quantity}'),

                                IconButton(
                                  onPressed: () => _changeQty(line.item.id, 1),

                                  icon: const Icon(Icons.add_circle_outline),
                                ),
                              ],
                            ),
                          ),
                        ),
                      )
                      .toList(),
                ),
        ),

        Padding(
          padding: const EdgeInsets.all(16),

          child: Column(
            children: [
              _summaryRow('Subtotal', _money(_subtotal)),

              Row(
                children: [
                  const Expanded(child: Text('Discount (₹)')),

                  SizedBox(
                    width: 100,

                    child: TextField(
                      controller: _discountController,

                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                      ),

                      textAlign: TextAlign.end,

                      decoration: const InputDecoration(
                        isDense: true,

                        hintText: '0',
                      ),

                      onChanged: (_) => setState(() {}),
                    ),
                  ),
                ],
              ),

              _summaryRow('Tax (estimated)', _money(_tax)),

              const Divider(),

              _summaryRow('Total', _money(_total), bold: true),

              const SizedBox(height: 12),

              SizedBox(
                width: double.infinity,

                child: FilledButton.icon(
                  onPressed:
                      _busy ||
                          _cart.isEmpty ||
                          (_orderType == 'dine_in' && _selectedTableId == null)
                      ? null
                      : _submitOrder,

                  icon: _busy
                      ? const SizedBox(
                          width: 18,

                          height: 18,

                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.send_rounded),

                  label: Text(_busy ? 'Submitting order…' : 'Send order'),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );

  Widget _tableSelector() {
    final tables = _bootstrap?.tables ?? <PosTable>[];

    return DropdownButtonFormField<String>(
      initialValue: tables.any((t) => t.id == _selectedTableId)
          ? _selectedTableId
          : null,

      decoration: const InputDecoration(
        labelText: 'Select table',

        border: OutlineInputBorder(),
      ),

      items: tables
          .map(
            (t) => DropdownMenuItem(
              value: t.id,

              child: Text('Table ${t.number} · ${t.status}'),
            ),
          )
          .toList(),

      onChanged: (id) => setState(() => _selectedTableId = id),
    );
  }

  Widget _mobileCartBar() => Material(
    elevation: 4,

    child: Padding(
      padding: const EdgeInsets.all(12),

      child: Row(
        children: [
          Expanded(
            child: Text(
              '$_itemCount items  ·  ${_money(_total)}',

              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
          ),

          FilledButton(
            onPressed: _showCartSheet,

            child: const Text('View order'),
          ),
        ],
      ),
    ),
  );

  void _showCartSheet() => showModalBottomSheet<void>(
    context: context,

    isScrollControlled: true,

    useSafeArea: true,

    showDragHandle: true,

    builder: (_) => FractionallySizedBox(heightFactor: .92, child: _cartPane()),
  );

  Widget _tablesView() {
    final tables = _bootstrap?.tables ?? <PosTable>[];

    return RefreshIndicator(
      onRefresh: _load,

      child: GridView.builder(
        padding: const EdgeInsets.all(16),

        gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
          maxCrossAxisExtent: 220,

          mainAxisExtent: 132,

          crossAxisSpacing: 12,

          mainAxisSpacing: 12,
        ),

        itemCount: tables.length,

        itemBuilder: (_, i) {
          final t = tables[i];

          final occupied =
              t.status.toLowerCase() == 'occupied' ||
              _activeSessionTableIds.contains(t.id);

          return Card(
            child: InkWell(
              borderRadius: BorderRadius.circular(12),

              onTap: () => _openTable(t),

              child: Padding(
                padding: const EdgeInsets.all(14),

                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Icon(
                      Icons.table_restaurant,

                      color: occupied ? Colors.orange : Colors.green,
                    ),

                    const Spacer(),

                    Text(
                      'Table ${t.number}',

                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),

                    Text(
                      '${t.capacity} seats · ${occupied ? 'Occupied' : 'Available'}',
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _openBillsView() => RefreshIndicator(
    onRefresh: _load,

    child: _openOrders.isEmpty
        ? ListView(
            children: const [
              SizedBox(height: 120),

              Center(child: Text('No open bills found')),
            ],
          )
        : ListView.separated(
            padding: const EdgeInsets.all(16),

            itemCount: _openOrders.length,

            separatorBuilder: (_, _) => const SizedBox(height: 8),

            itemBuilder: (_, i) {
              final order = _openOrders[i];

              return Card(
                clipBehavior: Clip.antiAlias,

                child: InkWell(
                  onTap: () => _payOrder(order),

                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,

                      vertical: 12,
                    ),

                    child: Row(
                      children: [
                        const CircleAvatar(child: Icon(Icons.receipt_long)),

                        const SizedBox(width: 12),

                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,

                            mainAxisSize: MainAxisSize.min,

                            children: [
                              Text(
                                order.orderType == 'dine_in' &&
                                        order.sessionId != null
                                    ? (order.tableLabel ?? 'Table Session')
                                    : '${order.orderType == 'delivery' ? 'Delivery' : 'Takeaway'} · ${order.orderNumber.isEmpty ? 'Order ${order.id.substring(0, order.id.length > 8 ? 8 : order.id.length)}' : order.orderNumber}',

                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),

                              const SizedBox(height: 4),

                              Text(
                                '${order.orderType == 'dine_in'
                                    ? 'Table session'
                                    : order.orderType == 'delivery'
                                    ? 'Delivery order'
                                    : 'Takeaway order'} · ${order.status}',

                                maxLines: 1,

                                overflow: TextOverflow.ellipsis,
                              ),

                              const SizedBox(height: 4),

                              Text(
                                'Paid: ${_money(order.paidAmount)} · Due: ${_money(order.remainingAmount)}',
                              ),
                            ],
                          ),
                        ),

                        const SizedBox(width: 8),

                        Column(
                          mainAxisSize: MainAxisSize.min,

                          crossAxisAlignment: CrossAxisAlignment.end,

                          children: [
                            Text(
                              _money(order.remainingAmount),

                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                              ),
                            ),

                            const SizedBox(height: 2),

                            Text(
                              'Pay',

                              style: TextStyle(
                                color: Theme.of(context).colorScheme.primary,

                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
  );

  Widget _summaryRow(String label, String value, {bool bold = false}) =>
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),

        child: Row(
          children: [
            Expanded(
              child: Text(
                label,

                style: TextStyle(
                  fontWeight: bold ? FontWeight.w800 : FontWeight.normal,
                ),
              ),
            ),

            Text(
              value,

              style: TextStyle(
                fontWeight: bold ? FontWeight.w800 : FontWeight.normal,

                fontSize: bold ? 18 : 14,
              ),
            ),
          ],
        ),
      );
}

class _ConnectionPill extends StatelessWidget {
  const _ConnectionPill({required this.connected});

  final bool connected;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),

    decoration: BoxDecoration(
      color: connected
          ? Colors.green.withValues(alpha: .12)
          : Colors.orange.withValues(alpha: .12),

      borderRadius: BorderRadius.circular(30),
    ),

    child: Row(
      mainAxisSize: MainAxisSize.min,

      children: [
        Icon(
          Icons.circle,

          size: 8,

          color: connected ? Colors.green : Colors.orange,
        ),

        const SizedBox(width: 6),

        Text(
          connected ? 'Live' : 'Offline',

          style: const TextStyle(fontSize: 12),
        ),
      ],
    ),
  );
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({super.key, required this.message, required this.onRetry});

  final String message;

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),

      child: Column(
        mainAxisSize: MainAxisSize.min,

        children: [
          const Icon(Icons.cloud_off, size: 42),

          const SizedBox(height: 12),

          Text(message, textAlign: TextAlign.center),

          const SizedBox(height: 16),

          FilledButton.icon(
            onPressed: onRetry,

            icon: const Icon(Icons.refresh),

            label: const Text('Retry'),
          ),
        ],
      ),
    ),
  );
}
