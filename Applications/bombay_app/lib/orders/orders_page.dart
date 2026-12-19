import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';

enum _OrderFilter { all, active, preparing, ready, served, paid }

enum _OrderStatus { confirmed, preparing, ready, served, paid }

class OrdersPage extends StatefulWidget {
  const OrdersPage({super.key});

  @override
  State<OrdersPage> createState() => _OrdersPageState();
}

class _OrdersPageState extends State<OrdersPage> {
  _OrderFilter selectedFilter = _OrderFilter.all;

  String searchQuery = '';

  final List<_Order> orders = const [
    _Order(
      number: '#1048',
      table: 'Table 04',
      customer: 'Walk-in Customer',
      items: 4,
      amount: 1240,
      status: _OrderStatus.preparing,
      time: '08:42 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1047',
      table: 'Table 08',
      customer: 'Rahul Sharma',
      items: 3,
      amount: 860,
      status: _OrderStatus.ready,
      time: '08:31 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1046',
      table: 'Table 02',
      customer: 'Walk-in Customer',
      items: 5,
      amount: 2140,
      status: _OrderStatus.confirmed,
      time: '08:18 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1045',
      table: 'Table 11',
      customer: 'Priya Mehta',
      items: 2,
      amount: 640,
      status: _OrderStatus.served,
      time: '08:02 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1044',
      table: 'Table 05',
      customer: 'Walk-in Customer',
      items: 6,
      amount: 1680,
      status: _OrderStatus.paid,
      time: '07:46 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1043',
      table: 'Table 09',
      customer: 'Amit Patel',
      items: 3,
      amount: 920,
      status: _OrderStatus.paid,
      time: '07:28 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1042',
      table: 'Table 12',
      customer: 'Walk-in Customer',
      items: 4,
      amount: 840,
      status: _OrderStatus.preparing,
      time: '07:12 PM',
      orderType: 'Dine In',
    ),
    _Order(
      number: '#1041',
      table: 'Table 03',
      customer: 'Neha Joshi',
      items: 2,
      amount: 520,
      status: _OrderStatus.ready,
      time: '06:58 PM',
      orderType: 'Dine In',
    ),
  ];

  List<_Order> get filteredOrders {
    return orders.where((order) {
      final matchesFilter = switch (selectedFilter) {
        _OrderFilter.all => true,

        _OrderFilter.active => order.status != _OrderStatus.paid,

        _OrderFilter.preparing =>
          order.status == _OrderStatus.preparing ||
              order.status == _OrderStatus.confirmed,

        _OrderFilter.ready => order.status == _OrderStatus.ready,

        _OrderFilter.served => order.status == _OrderStatus.served,

        _OrderFilter.paid => order.status == _OrderStatus.paid,
      };

      if (!matchesFilter) {
        return false;
      }

      if (searchQuery.trim().isEmpty) {
        return true;
      }

      final query = searchQuery.trim().toLowerCase();

      return order.number.toLowerCase().contains(query) ||
          order.table.toLowerCase().contains(query) ||
          order.customer.toLowerCase().contains(query);
    }).toList();
  }

  int get activeCount {
    return orders.where((order) => order.status != _OrderStatus.paid).length;
  }

  int get preparingCount {
    return orders
        .where(
          (order) =>
              order.status == _OrderStatus.preparing ||
              order.status == _OrderStatus.confirmed,
        )
        .length;
  }

  int get readyCount {
    return orders.where((order) => order.status == _OrderStatus.ready).length;
  }

  int get paidCount {
    return orders.where((order) => order.status == _OrderStatus.paid).length;
  }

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
              'Orders',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),

            SizedBox(height: 2),

            Text(
              'Manage today’s restaurant orders',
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
            onPressed: () {
              context.go('/pos');
            },
            tooltip: 'New order',
            icon: const Icon(
              Icons.add_circle_outline_rounded,
              color: AppTheme.primary,
            ),
          ),

          const SizedBox(width: 8),
        ],
      ),

      body: SafeArea(
        top: false,

        child: Column(
          children: [
            _buildSummary(),

            const SizedBox(height: 14),

            _buildSearch(),

            const SizedBox(height: 10),

            _buildFilters(),

            const SizedBox(height: 10),

            Expanded(
              child: filteredOrders.isEmpty
                  ? _buildEmptyState()
                  : RefreshIndicator(
                      color: AppTheme.primary,

                      onRefresh: _refreshOrders,

                      child: ListView.builder(
                        physics: const AlwaysScrollableScrollPhysics(),

                        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),

                        itemCount: filteredOrders.length,

                        itemBuilder: (context, index) {
                          final order = filteredOrders[index];

                          return Padding(
                            padding: const EdgeInsets.only(bottom: 10),

                            child: _OrderCard(
                              order: order,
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
      ),
    );
  }

  // ============================================================
  // SUMMARY
  // ============================================================

  Widget _buildSummary() {
    return SizedBox(
      height: 92,

      child: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16),

        scrollDirection: Axis.horizontal,

        children: [
          _SummaryCard(
            label: 'Active',
            value: '$activeCount',
            icon: Icons.receipt_long_outlined,
          ),

          const SizedBox(width: 10),

          _SummaryCard(
            label: 'Preparing',
            value: '$preparingCount',
            icon: Icons.restaurant_outlined,
          ),

          const SizedBox(width: 10),

          _SummaryCard(
            label: 'Ready',
            value: '$readyCount',
            icon: Icons.check_circle_outline_rounded,
          ),

          const SizedBox(width: 10),

          _SummaryCard(
            label: 'Paid',
            value: '$paidCount',
            icon: Icons.payments_outlined,
          ),
        ],
      ),
    );
  }

  // ============================================================
  // SEARCH
  // ============================================================

  Widget _buildSearch() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),

      child: TextField(
        onChanged: (value) {
          setState(() {
            searchQuery = value;
          });
        },

        decoration: InputDecoration(
          hintText: 'Search order, table or customer',

          prefixIcon: const Icon(Icons.search_rounded, size: 20),

          suffixIcon: searchQuery.isEmpty
              ? null
              : IconButton(
                  onPressed: () {
                    setState(() {
                      searchQuery = '';
                    });
                  },

                  icon: const Icon(Icons.close_rounded, size: 18),
                ),
        ),
      ),
    );
  }

  // ============================================================
  // FILTERS
  // ============================================================

  Widget _buildFilters() {
    final filters = [
      (_OrderFilter.all, 'All'),
      (_OrderFilter.active, 'Active'),
      (_OrderFilter.preparing, 'Preparing'),
      (_OrderFilter.ready, 'Ready'),
      (_OrderFilter.served, 'Served'),
      (_OrderFilter.paid, 'Paid'),
    ];

    return SizedBox(
      height: 42,

      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),

        scrollDirection: Axis.horizontal,

        itemCount: filters.length,

        separatorBuilder: (_, _) {
          return const SizedBox(width: 8);
        },

        itemBuilder: (context, index) {
          final filter = filters[index];

          final selected = selectedFilter == filter.$1;

          return GestureDetector(
            onTap: () {
              setState(() {
                selectedFilter = filter.$1;
              });
            },

            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),

              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),

              decoration: BoxDecoration(
                color: selected ? AppTheme.primary : Colors.white,

                borderRadius: BorderRadius.circular(20),

                border: Border.all(
                  color: selected ? AppTheme.primary : const Color(0xFFE1E7E3),
                ),
              ),

              child: Text(
                filter.$2,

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

  // ============================================================
  // EMPTY STATE
  // ============================================================

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(30),

        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,

          children: [
            Container(
              width: 64,
              height: 64,

              decoration: BoxDecoration(
                color: const Color(0xFFEEF6F1),
                borderRadius: BorderRadius.circular(20),
              ),

              child: const Icon(
                Icons.receipt_long_outlined,
                size: 30,
                color: AppTheme.primary,
              ),
            ),

            const SizedBox(height: 14),

            const Text(
              'No orders found',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: Color(0xFF34423A),
              ),
            ),

            const SizedBox(height: 5),

            const Text(
              'Try another filter or search term.',
              textAlign: TextAlign.center,

              style: TextStyle(fontSize: 11, color: Color(0xFF8A9690)),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================
  // ORDER DETAILS
  // ============================================================

  void _showOrderDetails(_Order order) {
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
                            order.number,

                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF25342C),
                            ),
                          ),

                          const SizedBox(height: 3),

                          Text(
                            '${order.table} • ${order.orderType}',

                            style: const TextStyle(
                              fontSize: 11,
                              color: Color(0xFF89958F),
                            ),
                          ),
                        ],
                      ),
                    ),

                    _StatusBadge(
                      status: _statusLabel(order.status),

                      color: _statusColor(order.status),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                _DetailRow(label: 'Customer', value: order.customer),

                _DetailRow(label: 'Items', value: '${order.items} items'),

                _DetailRow(label: 'Time', value: order.time),

                _DetailRow(
                  label: 'Amount',
                  value: _money(order.amount),
                  bold: true,
                ),

                const SizedBox(height: 16),

                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () {
                          Navigator.pop(context);
                        },

                        child: const Text('Close'),
                      ),
                    ),

                    const SizedBox(width: 10),

                    Expanded(
                      flex: 2,

                      child: FilledButton(
                        onPressed: () {
                          Navigator.pop(context);

                          context.go('/pos');
                        },

                        child: const Text('Open in POS'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  // ============================================================
  // HELPERS
  // ============================================================

  Future<void> _refreshOrders() async {
    await Future<void>.delayed(const Duration(milliseconds: 500));
  }

  String _money(double value) {
    return '₹${value.toStringAsFixed(0)}';
  }

  String _statusLabel(_OrderStatus status) {
    switch (status) {
      case _OrderStatus.confirmed:
        return 'CONFIRMED';

      case _OrderStatus.preparing:
        return 'PREPARING';

      case _OrderStatus.ready:
        return 'READY';

      case _OrderStatus.served:
        return 'SERVED';

      case _OrderStatus.paid:
        return 'PAID';
    }
  }

  Color _statusColor(_OrderStatus status) {
    switch (status) {
      case _OrderStatus.confirmed:
        return const Color(0xFF3675A6);

      case _OrderStatus.preparing:
        return const Color(0xFFB87814);

      case _OrderStatus.ready:
        return const Color(0xFF28764F);

      case _OrderStatus.served:
        return const Color(0xFF536E62);

      case _OrderStatus.paid:
        return const Color(0xFF28764F);
    }
  }
}

// ============================================================
// SUMMARY CARD
// ============================================================

class _SummaryCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _SummaryCard({
    required this.label,
    required this.value,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 112,

      padding: const EdgeInsets.all(13),

      decoration: BoxDecoration(
        color: Colors.white,

        borderRadius: BorderRadius.circular(16),

        border: Border.all(color: const Color(0xFFE3E9E5)),
      ),

      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,

        children: [
          Row(
            children: [
              Icon(icon, size: 16, color: AppTheme.primary),

              const Spacer(),

              Text(
                value,

                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF26352D),
                ),
              ),
            ],
          ),

          const Spacer(),

          Text(
            label,

            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: Color(0xFF7B8982),
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================
// ORDER CARD
// ============================================================

class _OrderCard extends StatelessWidget {
  final _Order order;
  final VoidCallback onTap;

  const _OrderCard({required this.order, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final statusColor = switch (order.status) {
      _OrderStatus.confirmed => const Color(0xFF3675A6),

      _OrderStatus.preparing => const Color(0xFFB87814),

      _OrderStatus.ready => const Color(0xFF28764F),

      _OrderStatus.served => const Color(0xFF536E62),

      _OrderStatus.paid => const Color(0xFF28764F),
    };

    final statusLabel = switch (order.status) {
      _OrderStatus.confirmed => 'Confirmed',
      _OrderStatus.preparing => 'Preparing',
      _OrderStatus.ready => 'Ready',
      _OrderStatus.served => 'Served',
      _OrderStatus.paid => 'Paid',
    };

    return Material(
      color: Colors.white,

      borderRadius: BorderRadius.circular(17),

      child: InkWell(
        onTap: onTap,

        borderRadius: BorderRadius.circular(17),

        child: Container(
          padding: const EdgeInsets.all(15),

          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(17),

            border: Border.all(color: const Color(0xFFE2E8E4)),
          ),

          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,

                decoration: BoxDecoration(
                  color: const Color(0xFFEEF6F1),

                  borderRadius: BorderRadius.circular(13),
                ),

                child: const Icon(
                  Icons.receipt_long_outlined,
                  size: 20,
                  color: AppTheme.primary,
                ),
              ),

              const SizedBox(width: 12),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Row(
                      children: [
                        Text(
                          order.number,

                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF26352D),
                          ),
                        ),

                        const SizedBox(width: 7),

                        Text(
                          order.time,

                          style: const TextStyle(
                            fontSize: 9,
                            color: Color(0xFF9AA49F),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 4),

                    Text(
                      '${order.table} • ${order.customer}',

                      maxLines: 1,

                      overflow: TextOverflow.ellipsis,

                      style: const TextStyle(
                        fontSize: 10,
                        color: Color(0xFF7B8982),
                      ),
                    ),

                    const SizedBox(height: 5),

                    Text(
                      '${order.items} items • ${order.orderType}',

                      style: const TextStyle(
                        fontSize: 9,
                        color: Color(0xFF9AA49F),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              Column(
                crossAxisAlignment: CrossAxisAlignment.end,

                children: [
                  Text(
                    '₹${order.amount.toStringAsFixed(0)}',

                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF26352D),
                    ),
                  ),

                  const SizedBox(height: 5),

                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),

                    decoration: BoxDecoration(
                      color: statusColor.withValues(alpha: 0.10),

                      borderRadius: BorderRadius.circular(20),
                    ),

                    child: Text(
                      statusLabel,

                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w800,
                        color: statusColor,
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(width: 5),

              const Icon(
                Icons.chevron_right_rounded,
                size: 20,
                color: Color(0xFF9AA49F),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================
// STATUS BADGE
// ============================================================

class _StatusBadge extends StatelessWidget {
  final String status;
  final Color color;

  const _StatusBadge({required this.status, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),

      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),

        borderRadius: BorderRadius.circular(20),
      ),

      child: Text(
        status,

        style: TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }
}

// ============================================================
// DETAIL ROW
// ============================================================

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;
  final bool bold;

  const _DetailRow({
    required this.label,
    required this.value,
    this.bold = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),

      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,

        children: [
          Text(
            label,

            style: const TextStyle(fontSize: 11, color: Color(0xFF7B8982)),
          ),

          Text(
            value,

            style: TextStyle(
              fontSize: 11,
              fontWeight: bold ? FontWeight.w800 : FontWeight.w600,
              color: const Color(0xFF34423A),
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================
// ORDER MODEL
// ============================================================

class _Order {
  final String number;
  final String table;
  final String customer;
  final int items;
  final double amount;
  final _OrderStatus status;
  final String time;
  final String orderType;

  const _Order({
    required this.number,
    required this.table,
    required this.customer,
    required this.items,
    required this.amount,
    required this.status,
    required this.time,
    required this.orderType,
  });
}
