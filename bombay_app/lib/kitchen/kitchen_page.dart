import 'dart:async';

import 'package:flutter/material.dart';

import '../core/config/branch_config.dart';

import '../core/theme/app_theme.dart';

import './kitchen_service.dart';

class KitchenPage extends StatefulWidget {
  final String? branchId;

  const KitchenPage({super.key, this.branchId});

  @override
  State<KitchenPage> createState() => _KitchenPageState();
}

class _KitchenPageState extends State<KitchenPage> {
  final KitchenService _kitchenService = KitchenService();

  _KitchenFilter selectedFilter = _KitchenFilter.all;

  final List<_KitchenOrder> orders = [];

  bool _loading = true;

  bool _connecting = false;

  String? _errorMessage;

  StreamSubscription<KitchenRealtimeEvent>? _kitchenSubscription;

  @override
  void initState() {
    super.initState();

    _connectKitchen();
  }

  Future<void> _connectKitchen() async {
    if (_connecting) return;

    setState(() {
      _connecting = true;

      _loading = true;

      _errorMessage = null;
    });

    try {
      final branchId = await _resolveBranchId();

      _kitchenSubscription ??= _kitchenService.events.listen(
        _handleKitchenEvent,
      );

      await _kitchenService.connect(branchId);
    } catch (error) {
      if (!mounted) return;

      setState(() {
        _errorMessage = _friendlyError(error);

        _loading = false;
      });
    } finally {
      if (mounted) {
        setState(() {
          _connecting = false;
        });
      }
    }
  }

  Future<String> _resolveBranchId() async {
    final configuredBranchId = BranchConfig.branchId.trim();

    if (configuredBranchId.isEmpty) {
      throw StateError('BranchConfig.branchId is empty.');
    }

    return configuredBranchId;
  }

  void _handleKitchenEvent(KitchenRealtimeEvent event) {
    if (!mounted) return;

    switch (event.type) {
      case KitchenRealtimeEventType.snapshot:
        _replaceOrders(event.orders);

        break;

      case KitchenRealtimeEventType.orderConfirmed:
        if (event.order != null) {
          _upsertOrder(event.order!, fallbackStatus: _KitchenStatus.newOrder);
        }

        break;

      case KitchenRealtimeEventType.orderPreparing:
        if (event.order != null) {
          _upsertOrder(event.order!, fallbackStatus: _KitchenStatus.preparing);
        }

        break;

      case KitchenRealtimeEventType.orderReady:
        if (event.order != null) {
          _upsertOrder(event.order!, fallbackStatus: _KitchenStatus.ready);
        }

        break;

      case KitchenRealtimeEventType.orderServed:
        if (event.order != null) {
          _upsertOrder(event.order!, fallbackStatus: _KitchenStatus.completed);
        }

        break;

      case KitchenRealtimeEventType.orderCancelled:
        if (event.order != null) {
          _removeOrder(event.order!);
        }

        break;

      case KitchenRealtimeEventType.orderUpdated:
        if (event.order != null) {
          _upsertOrder(event.order!);
        }

        break;

      case KitchenRealtimeEventType.other:
        break;

      case KitchenRealtimeEventType.error:
        _errorMessage = event.message;

        break;
    }

    if (mounted) {
      setState(() {
        _loading = false;
      });
    }
  }

  void _replaceOrders(List<Map<String, dynamic>> rawOrders) {
    final parsed = rawOrders
        .map(_KitchenOrder.fromMap)
        .where((order) => order.id.isNotEmpty)
        .toList();

    parsed.sort(_compareOrders);

    orders
      ..clear()
      ..addAll(parsed);
  }

  void _upsertOrder(
    Map<String, dynamic> rawOrder, {

    _KitchenStatus? fallbackStatus,
  }) {
    final parsed = _KitchenOrder.fromMap(
      rawOrder,

      fallbackStatus: fallbackStatus,
    );

    if (parsed.id.isEmpty) return;

    final index = orders.indexWhere((order) => order.id == parsed.id);

    if (index == -1) {
      orders.add(parsed);
    } else {
      orders[index] = parsed;
    }

    orders.sort(_compareOrders);
  }

  void _removeOrder(Map<String, dynamic> rawOrder) {
    final id = _KitchenOrder.readString(rawOrder, const [
      'id',

      'order_id',

      'orderId',
    ]);

    if (id.isEmpty) return;

    orders.removeWhere((order) => order.id == id);
  }

  int _compareOrders(_KitchenOrder a, _KitchenOrder b) {
    return b.createdAt.compareTo(a.createdAt);
  }

  Future<void> _advanceOrder(_KitchenOrder order) async {
    if (order.status == _KitchenStatus.completed) {
      return;
    }

    try {
      switch (order.status) {
        case _KitchenStatus.newOrder:
          await _kitchenService.startPreparing(order.id);

          break;

        case _KitchenStatus.preparing:
          await _kitchenService.markReady(order.id);

          break;

        case _KitchenStatus.ready:
          await _kitchenService.serveOrder(order.id);

          break;

        case _KitchenStatus.completed:
          break;
      }
    } catch (error) {
      if (mounted) {
        _showMessage(
          'Unable to update ${order.orderNumber}: ${_friendlyError(error)}',
        );
      }
    }
  }

  Future<void> _refresh() async {
    try {
      if (!_kitchenService.isConnected) {
        await _connectKitchen();
      } else {
        await _kitchenService.sync();
      }
    } catch (error) {
      if (mounted) {
        _showMessage(_friendlyError(error));
      }
    }
  }

  String _friendlyError(Object error) {
    final message = error.toString();

    if (message.startsWith('Exception: ')) {
      return message.substring(11);
    }

    return message;
  }

  List<_KitchenOrder> get filteredOrders {
    switch (selectedFilter) {
      case _KitchenFilter.all:
        return orders;

      case _KitchenFilter.newOrders:
        return orders
            .where((order) => order.status == _KitchenStatus.newOrder)
            .toList();

      case _KitchenFilter.preparing:
        return orders
            .where((order) => order.status == _KitchenStatus.preparing)
            .toList();

      case _KitchenFilter.ready:
        return orders
            .where((order) => order.status == _KitchenStatus.ready)
            .toList();

      case _KitchenFilter.completed:
        return orders
            .where((order) => order.status == _KitchenStatus.completed)
            .toList();
    }
  }

  int get newCount =>
      orders.where((order) => order.status == _KitchenStatus.newOrder).length;

  int get preparingCount =>
      orders.where((order) => order.status == _KitchenStatus.preparing).length;

  int get readyCount =>
      orders.where((order) => order.status == _KitchenStatus.ready).length;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,

      appBar: AppBar(
        automaticallyImplyLeading: false,

        backgroundColor: AppTheme.background,

        titleSpacing: 20,

        toolbarHeight: 72,

        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,

          children: [
            Text(
              'Kitchen',

              style: TextStyle(
                fontSize: 21,

                fontWeight: FontWeight.w800,

                color: AppTheme.primary,
              ),
            ),

            SizedBox(height: 2),

            Text(
              'Live kitchen orders',

              style: TextStyle(
                fontSize: 11,

                fontWeight: FontWeight.w500,

                color: Color(0xFF7B8982),
              ),
            ),
          ],
        ),

        actions: [
          if (_kitchenService.isConnected)
            Container(
              margin: const EdgeInsets.only(top: 25, bottom: 25, right: 4),

              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),

              decoration: BoxDecoration(
                color: const Color(0xFFE8F7EF),

                borderRadius: BorderRadius.circular(8),
              ),

              child: const Row(
                children: [
                  Icon(Icons.circle, size: 7, color: Color(0xFF347653)),

                  SizedBox(width: 5),

                  Text(
                    'LIVE',

                    style: TextStyle(
                      fontSize: 8,

                      fontWeight: FontWeight.w800,

                      color: Color(0xFF347653),
                    ),
                  ),
                ],
              ),
            ),

          IconButton(
            onPressed: _refresh,

            tooltip: 'Refresh',

            icon: const Icon(Icons.refresh_rounded, color: AppTheme.primary),
          ),

          const SizedBox(width: 8),
        ],
      ),

      body: Column(
        children: [
          if (_errorMessage != null)
            Container(
              width: double.infinity,

              margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),

              padding: const EdgeInsets.all(12),

              decoration: BoxDecoration(
                color: const Color(0xFFFFF3F3),

                borderRadius: BorderRadius.circular(12),

                border: Border.all(color: const Color(0xFFF0D0D0)),
              ),

              child: Row(
                children: [
                  const Icon(
                    Icons.error_outline_rounded,

                    size: 18,

                    color: Color(0xFFB44A4A),
                  ),

                  const SizedBox(width: 8),

                  Expanded(
                    child: Text(
                      _errorMessage!,

                      style: const TextStyle(
                        fontSize: 10,

                        fontWeight: FontWeight.w600,

                        color: Color(0xFF8E3F3F),
                      ),
                    ),
                  ),
                ],
              ),
            ),

          _buildStats(),

          const SizedBox(height: 14),

          _buildFilters(),

          const SizedBox(height: 10),

          Expanded(
            child: RefreshIndicator(
              onRefresh: _refresh,

              child: _loading && orders.isEmpty
                  ? const Center(
                      child: CircularProgressIndicator(color: AppTheme.primary),
                    )
                  : filteredOrders.isEmpty
                  ? ListView(
                      physics: const AlwaysScrollableScrollPhysics(),

                      children: [
                        SizedBox(
                          height: MediaQuery.sizeOf(context).height * .45,

                          child: _buildEmptyState(),
                        ),
                      ],
                    )
                  : ListView.builder(
                      physics: const AlwaysScrollableScrollPhysics(),

                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 110),

                      itemCount: filteredOrders.length,

                      itemBuilder: (context, index) {
                        final order = filteredOrders[index];

                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),

                          child: _KitchenOrderCard(
                            order: order,

                            onAction: () {
                              _advanceOrder(order);
                            },

                            onTap: () {
                              _showOrderDetails(order);
                            },
                          ),
                        );
                      },
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStats() {
    return SizedBox(
      height: 88,

      child: ListView(
        scrollDirection: Axis.horizontal,

        padding: const EdgeInsets.symmetric(horizontal: 16),

        children: [
          _KitchenStat(
            label: 'New',

            value: '$newCount',

            icon: Icons.notifications_active_outlined,
          ),

          const SizedBox(width: 10),

          _KitchenStat(
            label: 'Preparing',

            value: '$preparingCount',

            icon: Icons.local_fire_department_outlined,
          ),

          const SizedBox(width: 10),

          _KitchenStat(
            label: 'Ready',

            value: '$readyCount',

            icon: Icons.check_circle_outline_rounded,
          ),

          const SizedBox(width: 10),

          _KitchenStat(
            label: 'Total',

            value: '${orders.length}',

            icon: Icons.receipt_long_outlined,
          ),
        ],
      ),
    );
  }

  // ============================================================*

  // FILTERS*

  // ============================================================*

  Widget _buildFilters() {
    final filters = [
      (label: 'All', filter: _KitchenFilter.all),

      (label: 'New', filter: _KitchenFilter.newOrders),

      (label: 'Preparing', filter: _KitchenFilter.preparing),

      (label: 'Ready', filter: _KitchenFilter.ready),

      (label: 'Completed', filter: _KitchenFilter.completed),
    ];

    return SizedBox(
      height: 40,

      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),

        scrollDirection: Axis.horizontal,

        itemCount: filters.length,

        separatorBuilder: (_, _) => const SizedBox(width: 8),

        itemBuilder: (context, index) {
          final filter = filters[index];

          final selected = selectedFilter == filter.filter;

          return GestureDetector(
            onTap: () {
              setState(() {
                selectedFilter = filter.filter;
              });
            },

            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),

              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),

              decoration: BoxDecoration(
                color: selected ? AppTheme.primary : Colors.white,

                borderRadius: BorderRadius.circular(20),

                border: Border.all(
                  color: selected ? AppTheme.primary : const Color(0xFFE1E7E3),
                ),
              ),

              child: Text(
                filter.label,

                style: TextStyle(
                  fontSize: 11,

                  fontWeight: FontWeight.w700,

                  color: selected ? Colors.white : const Color(0xFF647169),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  // ============================================================*

  // EMPTY*

  // ============================================================*

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(30),

        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,

          children: [
            Container(
              width: 68,

              height: 68,

              decoration: BoxDecoration(
                color: const Color(0xFFEEF6F1),

                borderRadius: BorderRadius.circular(20),
              ),

              child: const Icon(
                Icons.restaurant_outlined,

                size: 32,

                color: AppTheme.primary,
              ),
            ),

            const SizedBox(height: 14),

            const Text(
              'Kitchen is clear',

              style: TextStyle(
                fontSize: 16,

                fontWeight: FontWeight.w800,

                color: Color(0xFF34423A),
              ),
            ),

            const SizedBox(height: 5),

            const Text(
              'No orders in this section right now.',

              textAlign: TextAlign.center,

              style: TextStyle(fontSize: 11, color: Color(0xFF8A9690)),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================*

  String _actionLabel(_KitchenStatus status) {
    switch (status) {
      case _KitchenStatus.newOrder:
        return 'Start Preparing';

      case _KitchenStatus.preparing:
        return 'Mark Ready';

      case _KitchenStatus.ready:
        return 'Complete';

      case _KitchenStatus.completed:
        return 'Completed';
    }
  }

  // ============================================================*

  // DETAILS*

  // ============================================================*

  void _showOrderDetails(_KitchenOrder order) {
    showModalBottomSheet(
      context: context,

      isScrollControlled: true,

      showDragHandle: true,

      backgroundColor: Colors.white,

      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),

            child: Column(
              mainAxisSize: MainAxisSize.min,

              crossAxisAlignment: CrossAxisAlignment.start,

              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,

                        children: [
                          Text(
                            order.orderNumber,

                            style: const TextStyle(
                              fontSize: 21,

                              fontWeight: FontWeight.w800,

                              color: Color(0xFF25342C),
                            ),
                          ),

                          const SizedBox(height: 4),

                          Text(
                            '${order.table} • ${order.orderType}',

                            style: const TextStyle(
                              fontSize: 11,

                              color: Color(0xFF87938D),
                            ),
                          ),
                        ],
                      ),
                    ),

                    _StatusBadge(status: order.status),
                  ],
                ),

                const SizedBox(height: 20),

                const Text(
                  'Order Items',

                  style: TextStyle(
                    fontSize: 13,

                    fontWeight: FontWeight.w800,

                    color: Color(0xFF34423A),
                  ),
                ),

                const SizedBox(height: 10),

                ...order.items.map((item) {
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),

                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,

                      children: [
                        Container(
                          width: 28,

                          height: 28,

                          alignment: Alignment.center,

                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF6F1),

                            borderRadius: BorderRadius.circular(8),
                          ),

                          child: Text(
                            '${item.quantity}',

                            style: const TextStyle(
                              fontSize: 11,

                              fontWeight: FontWeight.w800,

                              color: AppTheme.primary,
                            ),
                          ),
                        ),

                        const SizedBox(width: 10),

                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,

                            children: [
                              Text(
                                item.name,

                                style: const TextStyle(
                                  fontSize: 13,

                                  fontWeight: FontWeight.w700,
                                ),
                              ),

                              if (item.note != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 3),

                                  child: Text(
                                    item.note!,

                                    style: const TextStyle(
                                      fontSize: 10,

                                      color: Color(0xFF9A6A2E),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                }),

                const SizedBox(height: 8),

                Container(
                  padding: const EdgeInsets.all(12),

                  decoration: BoxDecoration(
                    color: const Color(0xFFF7F9F7),

                    borderRadius: BorderRadius.circular(12),
                  ),

                  child: Row(
                    children: [
                      const Icon(
                        Icons.person_outline_rounded,

                        size: 17,

                        color: Color(0xFF87938D),
                      ),

                      const SizedBox(width: 8),

                      Expanded(
                        child: Text(
                          order.customer,

                          style: const TextStyle(
                            fontSize: 11,

                            fontWeight: FontWeight.w700,

                            color: Color(0xFF526058),
                          ),
                        ),
                      ),

                      Text(
                        order.time,

                        style: const TextStyle(
                          fontSize: 10,

                          color: Color(0xFF87938D),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 18),

                if (order.status != _KitchenStatus.completed)
                  SizedBox(
                    width: double.infinity,

                    child: FilledButton(
                      onPressed: () {
                        Navigator.pop(context);

                        _advanceOrder(order);
                      },

                      child: Text(_actionLabel(order.status)),
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }

  String _statusLabel(_KitchenStatus status) {
    switch (status) {
      case _KitchenStatus.newOrder:
        return 'New';

      case _KitchenStatus.preparing:
        return 'Preparing';

      case _KitchenStatus.ready:
        return 'Ready';

      case _KitchenStatus.completed:
        return 'Completed';
    }
  }
}

// ORDER CARD*

// ============================================================*

class _KitchenOrderCard extends StatelessWidget {
  final _KitchenOrder order;

  final VoidCallback onAction;

  final VoidCallback onTap;

  const _KitchenOrderCard({
    required this.order,

    required this.onAction,

    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,

      borderRadius: BorderRadius.circular(18),

      child: InkWell(
        onTap: onTap,

        borderRadius: BorderRadius.circular(18),

        child: Container(
          padding: const EdgeInsets.all(15),

          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),

            border: Border.all(color: const Color(0xFFE1E7E3)),
          ),

          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,

            children: [
              // HEADER*

              Row(
                children: [
                  Container(
                    width: 43,

                    height: 43,

                    alignment: Alignment.center,

                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF6F1),

                      borderRadius: BorderRadius.circular(13),
                    ),

                    child: const Icon(
                      Icons.restaurant_outlined,

                      size: 21,

                      color: AppTheme.primary,
                    ),
                  ),

                  const SizedBox(width: 11),

                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,

                      children: [
                        Row(
                          children: [
                            Text(
                              order.orderNumber,

                              style: const TextStyle(
                                fontSize: 14,

                                fontWeight: FontWeight.w800,

                                color: Color(0xFF293830),
                              ),
                            ),

                            const SizedBox(width: 7),

                            Text(
                              order.time,

                              style: const TextStyle(
                                fontSize: 9,

                                color: Color(0xFF89958F),
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(height: 4),

                        Text(
                          '${order.table} • ${order.orderType}',

                          style: const TextStyle(
                            fontSize: 10,

                            fontWeight: FontWeight.w600,

                            color: Color(0xFF7A8781),
                          ),
                        ),
                      ],
                    ),
                  ),

                  _StatusBadge(status: order.status),
                ],
              ),

              const SizedBox(height: 14),

              const Divider(height: 1, color: Color(0xFFECEFED)),

              const SizedBox(height: 12),

              // ITEMS*
              ...order.items.map((item) {
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),

                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,

                    children: [
                      Container(
                        width: 24,

                        height: 24,

                        alignment: Alignment.center,

                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F2),

                          borderRadius: BorderRadius.circular(7),
                        ),

                        child: Text(
                          '${item.quantity}',

                          style: const TextStyle(
                            fontSize: 10,

                            fontWeight: FontWeight.w800,

                            color: AppTheme.primary,
                          ),
                        ),
                      ),

                      const SizedBox(width: 9),

                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,

                          children: [
                            Text(
                              item.name,

                              style: const TextStyle(
                                fontSize: 12,

                                fontWeight: FontWeight.w700,

                                color: Color(0xFF34423A),
                              ),
                            ),

                            if (item.note != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 2),

                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.notes_outlined,

                                      size: 11,

                                      color: Color(0xFFB07A35),
                                    ),

                                    const SizedBox(width: 3),

                                    Expanded(
                                      child: Text(
                                        item.note!,

                                        style: const TextStyle(
                                          fontSize: 9,

                                          fontWeight: FontWeight.w600,

                                          color: Color(0xFF9A6A2E),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }),

              const SizedBox(height: 4),

              // ACTION*
              if (order.status != _KitchenStatus.completed)
                SizedBox(
                  width: double.infinity,

                  child: FilledButton(
                    onPressed: onAction,

                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(44),
                    ),

                    child: Text(_actionLabelStatic(order.status)),
                  ),
                )
              else
                Container(
                  width: double.infinity,

                  height: 42,

                  alignment: Alignment.center,

                  decoration: BoxDecoration(
                    color: const Color(0xFFF3F6F4),

                    borderRadius: BorderRadius.circular(11),
                  ),

                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,

                    children: [
                      Icon(
                        Icons.check_circle_rounded,

                        size: 17,

                        color: Color(0xFF4C8767),
                      ),

                      SizedBox(width: 6),

                      Text(
                        'Completed',

                        style: TextStyle(
                          fontSize: 11,

                          fontWeight: FontWeight.w800,

                          color: Color(0xFF4C8767),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  static String _actionLabelStatic(_KitchenStatus status) {
    switch (status) {
      case _KitchenStatus.newOrder:
        return 'Start Preparing';

      case _KitchenStatus.preparing:
        return 'Mark Ready';

      case _KitchenStatus.ready:
        return 'Complete';

      case _KitchenStatus.completed:
        return 'Completed';
    }
  }
}

// ============================================================*

// STATUS BADGE*

// ============================================================*

class _StatusBadge extends StatelessWidget {
  final _KitchenStatus status;

  const _StatusBadge({required this.status});

  @override
  Widget build(BuildContext context) {
    late final String label;

    late final Color background;

    late final Color foreground;

    switch (status) {
      case _KitchenStatus.newOrder:
        label = 'NEW';

        background = const Color(0xFFFFF2D9);

        foreground = const Color(0xFF9A681C);

        break;

      case _KitchenStatus.preparing:
        label = 'PREPARING';

        background = const Color(0xFFEAF1FF);

        foreground = const Color(0xFF456A9D);

        break;

      case _KitchenStatus.ready:
        label = 'READY';

        background = const Color(0xFFE8F7EF);

        foreground = const Color(0xFF347653);

        break;

      case _KitchenStatus.completed:
        label = 'COMPLETED';

        background = const Color(0xFFF0F2F1);

        foreground = const Color(0xFF68756E);

        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),

      decoration: BoxDecoration(
        color: background,

        borderRadius: BorderRadius.circular(8),
      ),

      child: Text(
        label,

        style: TextStyle(
          fontSize: 8,

          fontWeight: FontWeight.w800,

          color: foreground,
        ),
      ),
    );
  }
}

// ============================================================*

// STAT*

// ============================================================*

class _KitchenStat extends StatelessWidget {
  final String label;

  final String value;

  final IconData icon;

  const _KitchenStat({
    required this.label,

    required this.value,

    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 118,

      padding: const EdgeInsets.all(13),

      decoration: BoxDecoration(
        color: Colors.white,

        borderRadius: BorderRadius.circular(16),

        border: Border.all(color: const Color(0xFFE3E9E5)),
      ),

      child: Row(
        children: [
          Container(
            width: 32,

            height: 32,

            decoration: BoxDecoration(
              color: const Color(0xFFEEF6F1),

              borderRadius: BorderRadius.circular(10),
            ),

            child: Icon(icon, size: 17, color: AppTheme.primary),
          ),

          const SizedBox(width: 8),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,

              mainAxisAlignment: MainAxisAlignment.center,

              children: [
                Text(
                  value,

                  style: const TextStyle(
                    fontSize: 17,

                    fontWeight: FontWeight.w800,

                    color: Color(0xFF26352D),
                  ),
                ),

                Text(
                  label,

                  maxLines: 1,

                  overflow: TextOverflow.ellipsis,

                  style: const TextStyle(
                    fontSize: 9,

                    fontWeight: FontWeight.w700,

                    color: Color(0xFF7B8982),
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

// ============================================================*

// ============================================================*

// ENUMS*

// ============================================================*

enum _KitchenFilter { all, newOrders, preparing, ready, completed }

enum _KitchenStatus { newOrder, preparing, ready, completed }

// ============================================================*

// MODELS*

// ============================================================*

class _KitchenOrder {
  final String id;

  final String orderNumber;

  final String table;

  final String orderType;

  final String customer;

  final String time;

  final DateTime createdAt;

  _KitchenStatus status;

  final List<_KitchenItem> items;

  _KitchenOrder({
    required this.id,

    required this.orderNumber,

    required this.table,

    required this.orderType,

    required this.customer,

    required this.time,

    required this.createdAt,

    required this.status,

    required this.items,
  });

  factory _KitchenOrder.fromMap(
    Map<String, dynamic> map, {

    _KitchenStatus? fallbackStatus,
  }) {
    final id = readString(map, const ['id', 'order_id', 'orderId']);

    final status = _parseStatus(
      readString(map, const ['status', 'order_status', 'orderStatus']),

      fallbackStatus: fallbackStatus,
    );

    final createdAt = _parseDate(
      map['created_at'] ?? map['createdAt'] ?? map['order_created_at'],
    );

    final orderNumber = readString(
      map,

      const ['order_number', 'orderNumber', 'number', 'order_no'],

      fallback: id.isEmpty
          ? '#—'
          : '#${id.substring(0, id.length > 6 ? 6 : id.length)}',
    );

    final tableValue = readString(map, const [
      'table_name',

      'tableName',

      'table_number',

      'tableNumber',
    ]);

    final table = tableValue.isEmpty
        ? _nestedString(map, ['table'], const ['name', 'table_name', 'number'])
        : tableValue;

    final orderType = readString(map, const [
      'order_type',

      'orderType',

      'type',
    ], fallback: 'Dine In');

    final customer = readString(map, const [
      'customer_name',

      'customerName',

      'customer',

      'guest_name',
    ], fallback: 'Walk-in');

    final items = _parseItems(
      map['items'] ?? map['order_items'] ?? map['orderItems'],
    );

    return _KitchenOrder(
      id: id,

      orderNumber: orderNumber,

      table: table.isEmpty ? '—' : table,

      orderType: orderType,

      customer: customer,

      time: _formatTime(createdAt),

      createdAt: createdAt,

      status: status,

      items: items,
    );
  }

  static String readString(
    Map<String, dynamic> map,

    List<String> keys, {

    String fallback = '',
  }) {
    for (final key in keys) {
      final value = map[key];

      if (value == null) continue;

      final stringValue = value.toString().trim();

      if (stringValue.isNotEmpty) {
        return stringValue;
      }
    }

    return fallback;
  }

  static String _nestedString(
    Map<String, dynamic> map,

    List<String> parentKeys,

    List<String> childKeys,
  ) {
    for (final parentKey in parentKeys) {
      final parent = map[parentKey];

      if (parent is Map) {
        final nested = Map<String, dynamic>.from(parent);

        final value = readString(nested, childKeys);

        if (value.isNotEmpty) {
          return value;
        }
      }
    }

    return '';
  }

  static List<_KitchenItem> _parseItems(dynamic rawItems) {
    if (rawItems is! List) {
      return [];
    }

    return rawItems
        .whereType<Map>()
        .map((item) => _KitchenItem.fromMap(Map<String, dynamic>.from(item)))
        .toList();
  }

  static _KitchenStatus _parseStatus(
    String rawStatus, {

    _KitchenStatus? fallbackStatus,
  }) {
    final status = rawStatus.trim().toLowerCase();

    switch (status) {
      case 'new':
      case 'new_order':
      case 'confirmed':
      case 'pending':
        return _KitchenStatus.newOrder;

      case 'preparing':
      case 'in_progress':
      case 'cooking':
        return _KitchenStatus.preparing;

      case 'ready':
        return _KitchenStatus.ready;

      case 'served':
      case 'completed':
      case 'complete':
      case 'closed':
        return _KitchenStatus.completed;
    }

    return fallbackStatus ?? _KitchenStatus.newOrder;
  }

  static DateTime _parseDate(dynamic value) {
    if (value is DateTime) {
      return value;
    }

    if (value != null) {
      final parsed = DateTime.tryParse(value.toString());

      if (parsed != null) {
        return parsed;
      }
    }

    return DateTime.now();
  }

  static String _formatTime(DateTime dateTime) {
    final hour = dateTime.hour == 0
        ? 12
        : dateTime.hour > 12
        ? dateTime.hour - 12
        : dateTime.hour;

    final minute = dateTime.minute.toString().padLeft(2, '0');

    final suffix = dateTime.hour >= 12 ? 'PM' : 'AM';

    return '$hour:$minute $suffix';
  }
}

class _KitchenItem {
  final String name;

  final int quantity;

  final String? note;

  _KitchenItem({required this.name, required this.quantity, this.note});

  factory _KitchenItem.fromMap(Map<String, dynamic> map) {
    final name = _KitchenOrder.readString(map, const [
      'name',

      'item_name',

      'itemName',

      'menu_item_name',

      'menuItemName',
    ], fallback: 'Item');

    final rawQuantity = map['quantity'] ?? map['qty'] ?? map['count'];

    final quantity = rawQuantity is num
        ? rawQuantity.toInt()
        : int.tryParse(rawQuantity?.toString() ?? '') ?? 1;

    final note = _KitchenOrder.readString(map, const [
      'note',

      'notes',

      'special_instructions',

      'specialInstructions',

      'instructions',
    ]);

    return _KitchenItem(
      name: name,

      quantity: quantity <= 0 ? 1 : quantity,

      note: note.isEmpty ? null : note,
    );
  }
}
