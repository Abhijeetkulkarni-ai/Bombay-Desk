import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';

class TablesPage extends StatefulWidget {
  const TablesPage({super.key});

  @override
  State<TablesPage> createState() => _TablesPageState();
}

class _TablesPageState extends State<TablesPage> {
  _TableFilter selectedFilter = _TableFilter.all;

  final List<_RestaurantTable> tables = [
    _RestaurantTable(
      number: 1,
      seats: 2,
      area: 'Main Hall',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 2,
      seats: 4,
      area: 'Main Hall',
      status: _TableStatus.occupied,
      orderNumber: '#1046',
      guests: 3,
      amount: 2140,
      customer: 'Walk-in Customer',
    ),
    _RestaurantTable(
      number: 3,
      seats: 2,
      area: 'Main Hall',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 4,
      seats: 4,
      area: 'Main Hall',
      status: _TableStatus.occupied,
      orderNumber: '#1048',
      guests: 4,
      amount: 1240,
      customer: 'Walk-in Customer',
    ),
    _RestaurantTable(
      number: 5,
      seats: 4,
      area: 'Main Hall',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 6,
      seats: 6,
      area: 'Main Hall',
      status: _TableStatus.reserved,
      customer: 'Rahul Sharma',
    ),
    _RestaurantTable(
      number: 7,
      seats: 2,
      area: 'Main Hall',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 8,
      seats: 4,
      area: 'Window',
      status: _TableStatus.occupied,
      orderNumber: '#1047',
      guests: 2,
      amount: 860,
      customer: 'Rahul Sharma',
    ),
    _RestaurantTable(
      number: 9,
      seats: 4,
      area: 'Window',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 10,
      seats: 6,
      area: 'Window',
      status: _TableStatus.cleaning,
    ),
    _RestaurantTable(
      number: 11,
      seats: 4,
      area: 'Window',
      status: _TableStatus.occupied,
      orderNumber: '#1045',
      guests: 2,
      amount: 640,
      customer: 'Priya Mehta',
    ),
    _RestaurantTable(
      number: 12,
      seats: 6,
      area: 'Family',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 13,
      seats: 4,
      area: 'Family',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 14,
      seats: 4,
      area: 'Family',
      status: _TableStatus.reserved,
      customer: 'Amit Patel',
    ),
    _RestaurantTable(
      number: 15,
      seats: 8,
      area: 'Family',
      status: _TableStatus.available,
    ),
    _RestaurantTable(
      number: 16,
      seats: 8,
      area: 'Family',
      status: _TableStatus.available,
    ),
  ];

  List<_RestaurantTable> get filteredTables {
    switch (selectedFilter) {
      case _TableFilter.all:
        return tables;

      case _TableFilter.available:
        return tables
            .where((table) => table.status == _TableStatus.available)
            .toList();

      case _TableFilter.occupied:
        return tables
            .where((table) => table.status == _TableStatus.occupied)
            .toList();

      case _TableFilter.reserved:
        return tables
            .where((table) => table.status == _TableStatus.reserved)
            .toList();

      case _TableFilter.cleaning:
        return tables
            .where((table) => table.status == _TableStatus.cleaning)
            .toList();
    }
  }

  int get availableCount =>
      tables.where((table) => table.status == _TableStatus.available).length;

  int get occupiedCount =>
      tables.where((table) => table.status == _TableStatus.occupied).length;

  int get reservedCount =>
      tables.where((table) => table.status == _TableStatus.reserved).length;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,

      appBar: AppBar(
        backgroundColor: AppTheme.background,
        automaticallyImplyLeading: true,
        titleSpacing: 0,

        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Tables',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Manage restaurant tables',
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
            onPressed: _showAddTable,
            tooltip: 'Add table',
            icon: const Icon(
              Icons.add_circle_outline_rounded,
              color: AppTheme.primary,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),

      body: Column(
        children: [
          _buildStats(),

          const SizedBox(height: 14),

          _buildFilters(),

          const SizedBox(height: 12),

          Expanded(
            child: filteredTables.isEmpty
                ? _buildEmptyState()
                : GridView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 100),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          crossAxisSpacing: 12,
                          mainAxisSpacing: 12,
                          childAspectRatio: 1.08,
                        ),
                    itemCount: filteredTables.length,
                    itemBuilder: (context, index) {
                      final table = filteredTables[index];

                      return _TableCard(
                        table: table,
                        onTap: () {
                          _showTableDetails(table);
                        },
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // STATS
  // ============================================================

  Widget _buildStats() {
    return SizedBox(
      height: 82,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          _TableStat(
            label: 'Available',
            value: '$availableCount',
            icon: Icons.event_seat_outlined,
          ),

          const SizedBox(width: 10),

          _TableStat(
            label: 'Occupied',
            value: '$occupiedCount',
            icon: Icons.people_outline_rounded,
          ),

          const SizedBox(width: 10),

          _TableStat(
            label: 'Reserved',
            value: '$reservedCount',
            icon: Icons.bookmark_border_rounded,
          ),

          const SizedBox(width: 10),

          _TableStat(
            label: 'Total',
            value: '${tables.length}',
            icon: Icons.table_restaurant_outlined,
          ),
        ],
      ),
    );
  }

  // ============================================================
  // FILTERS
  // ============================================================

  Widget _buildFilters() {
    final filters = [
      (label: 'All', value: _TableFilter.all),
      (label: 'Available', value: _TableFilter.available),
      (label: 'Occupied', value: _TableFilter.occupied),
      (label: 'Reserved', value: _TableFilter.reserved),
      (label: 'Cleaning', value: _TableFilter.cleaning),
    ];

    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: filters.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final filter = filters[index];

          final selected = selectedFilter == filter.value;

          return GestureDetector(
            onTap: () {
              setState(() {
                selectedFilter = filter.value;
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
                  color: selected ? Colors.white : const Color(0xFF65726B),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  // ============================================================
  // EMPTY
  // ============================================================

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
                Icons.table_restaurant_outlined,
                size: 32,
                color: AppTheme.primary,
              ),
            ),

            const SizedBox(height: 14),

            const Text(
              'No tables found',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: Color(0xFF34423A),
              ),
            ),

            const SizedBox(height: 5),

            const Text(
              'There are no tables in this section.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11, color: Color(0xFF8A9690)),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================
  // TABLE DETAILS
  // ============================================================

  void _showTableDetails(_RestaurantTable table) {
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
                    Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF6F1),
                        borderRadius: BorderRadius.circular(15),
                      ),
                      child: const Icon(
                        Icons.table_restaurant_outlined,
                        color: AppTheme.primary,
                        size: 26,
                      ),
                    ),

                    const SizedBox(width: 12),

                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Table ${table.number}',
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF293830),
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            '${table.seats} seats • ${table.area}',
                            style: const TextStyle(
                              fontSize: 11,
                              color: Color(0xFF89958F),
                            ),
                          ),
                        ],
                      ),
                    ),

                    _TableStatusBadge(status: table.status),
                  ],
                ),

                const SizedBox(height: 20),

                if (table.status == _TableStatus.occupied)
                  _buildOccupiedInfo(table)
                else if (table.status == _TableStatus.reserved)
                  _buildReservedInfo(table)
                else if (table.status == _TableStatus.cleaning)
                  _buildCleaningInfo()
                else
                  _buildAvailableInfo(table),

                const SizedBox(height: 18),

                _buildTableActions(table),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildOccupiedInfo(_RestaurantTable table) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFF7F9F7),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          _InfoRow(
            icon: Icons.receipt_long_outlined,
            label: 'Order',
            value: table.orderNumber ?? '-',
          ),
          const SizedBox(height: 10),
          _InfoRow(
            icon: Icons.person_outline_rounded,
            label: 'Customer',
            value: table.customer ?? '-',
          ),
          const SizedBox(height: 10),
          _InfoRow(
            icon: Icons.people_outline_rounded,
            label: 'Guests',
            value: '${table.guests ?? 0}',
          ),
          const SizedBox(height: 10),
          _InfoRow(
            icon: Icons.currency_rupee_rounded,
            label: 'Bill',
            value: '₹${table.amount?.toStringAsFixed(0) ?? '0'}',
          ),
        ],
      ),
    );
  }

  Widget _buildReservedInfo(_RestaurantTable table) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF7E8),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          const Icon(Icons.bookmark_outline_rounded, color: Color(0xFFA06C20)),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Reserved table',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF805719),
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  table.customer ?? 'Reservation',
                  style: const TextStyle(
                    fontSize: 10,
                    color: Color(0xFF9A6A2E),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCleaningInfo() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFFF0F2F1),
        borderRadius: BorderRadius.circular(14),
      ),
      child: const Row(
        children: [
          Icon(Icons.cleaning_services_outlined, color: Color(0xFF68756E)),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              'Table is currently being cleaned.',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Color(0xFF68756E),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAvailableInfo(_RestaurantTable table) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFFEAF7EF),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.check_circle_outline_rounded,
            color: Color(0xFF3D805A),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Table is available for ${table.seats} guests.',
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Color(0xFF39714F),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // ACTIONS
  // ============================================================

  Widget _buildTableActions(_RestaurantTable table) {
    if (table.status == _TableStatus.occupied) {
      return Column(
        children: [
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: () {
                Navigator.pop(context);
                context.push('/pos');
              },
              icon: const Icon(Icons.point_of_sale_outlined),
              label: Text('Open ${table.orderNumber ?? 'Order'}'),
            ),
          ),

          const SizedBox(height: 8),

          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: () {
                Navigator.pop(context);
                _changeStatus(table, _TableStatus.cleaning);
              },
              child: const Text('Mark for Cleaning'),
            ),
          ),
        ],
      );
    }

    if (table.status == _TableStatus.reserved) {
      return Column(
        children: [
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: () {
                Navigator.pop(context);
                _changeStatus(table, _TableStatus.occupied);
              },
              child: const Text('Seat Guests'),
            ),
          ),

          const SizedBox(height: 8),

          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: () {
                Navigator.pop(context);
                _changeStatus(table, _TableStatus.available);
              },
              child: const Text('Cancel Reservation'),
            ),
          ),
        ],
      );
    }

    if (table.status == _TableStatus.cleaning) {
      return SizedBox(
        width: double.infinity,
        child: FilledButton.icon(
          onPressed: () {
            Navigator.pop(context);
            _changeStatus(table, _TableStatus.available);
          },
          icon: const Icon(Icons.check_rounded),
          label: const Text('Mark Available'),
        ),
      );
    }

    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            onPressed: () {
              Navigator.pop(context);
              context.push('/pos');
            },
            icon: const Icon(Icons.add_rounded),
            label: const Text('Start New Order'),
          ),
        ),

        const SizedBox(height: 8),

        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            onPressed: () {
              Navigator.pop(context);
              _reserveTable(table);
            },
            icon: const Icon(Icons.bookmark_outline_rounded),
            label: const Text('Reserve Table'),
          ),
        ),
      ],
    );
  }

  // ============================================================
  // STATUS CHANGE
  // ============================================================

  void _changeStatus(_RestaurantTable table, _TableStatus status) {
    setState(() {
      table.status = status;

      if (status == _TableStatus.available) {
        table.orderNumber = null;
        table.customer = null;
        table.guests = null;
        table.amount = null;
      }
    });

    _showMessage('Table ${table.number} is now ${_statusLabel(status)}');
  }

  void _reserveTable(_RestaurantTable table) {
    setState(() {
      table.status = _TableStatus.reserved;
      table.customer = 'Reservation';
    });

    _showMessage('Table ${table.number} reserved');
  }

  // ============================================================
  // ADD TABLE
  // ============================================================

  void _showAddTable() {
    final numberController = TextEditingController(
      text: '${tables.length + 1}',
    );

    final seatsController = TextEditingController(text: '4');

    String area = 'Main Hall';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                4,
                20,
                MediaQuery.viewInsetsOf(context).bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Add Table',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),

                  const SizedBox(height: 5),

                  const Text(
                    'Create a new restaurant table.',
                    style: TextStyle(fontSize: 11, color: Color(0xFF89958F)),
                  ),

                  const SizedBox(height: 18),

                  TextField(
                    controller: numberController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'Table number',
                    ),
                  ),

                  const SizedBox(height: 12),

                  TextField(
                    controller: seatsController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'Number of seats',
                    ),
                  ),

                  const SizedBox(height: 12),

                  DropdownButtonFormField<String>(
                    initialValue: area,
                    decoration: const InputDecoration(labelText: 'Area'),
                    items: const [
                      DropdownMenuItem(
                        value: 'Main Hall',
                        child: Text('Main Hall'),
                      ),
                      DropdownMenuItem(value: 'Window', child: Text('Window')),
                      DropdownMenuItem(value: 'Family', child: Text('Family')),
                      DropdownMenuItem(
                        value: 'Outdoor',
                        child: Text('Outdoor'),
                      ),
                    ],
                    onChanged: (value) {
                      if (value == null) return;

                      setModalState(() {
                        area = value;
                      });
                    },
                  ),

                  const SizedBox(height: 18),

                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () {
                        final number = int.tryParse(
                          numberController.text.trim(),
                        );

                        final seats = int.tryParse(seatsController.text.trim());

                        if (number == null ||
                            seats == null ||
                            number <= 0 ||
                            seats <= 0) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Enter valid table details.'),
                            ),
                          );
                          return;
                        }

                        if (tables.any((table) => table.number == number)) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Table number already exists.'),
                            ),
                          );
                          return;
                        }

                        setState(() {
                          tables.add(
                            _RestaurantTable(
                              number: number,
                              seats: seats,
                              area: area,
                              status: _TableStatus.available,
                            ),
                          );
                        });

                        Navigator.pop(context);

                        _showMessage('Table $number added');
                      },
                      child: const Text('Add Table'),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  String _statusLabel(_TableStatus status) {
    switch (status) {
      case _TableStatus.available:
        return 'available';

      case _TableStatus.occupied:
        return 'occupied';

      case _TableStatus.reserved:
        return 'reserved';

      case _TableStatus.cleaning:
        return 'cleaning';
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }
}

// ============================================================
// TABLE CARD
// ============================================================

class _TableCard extends StatelessWidget {
  final _RestaurantTable table;
  final VoidCallback onTap;

  const _TableCard({required this.table, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final colors = _statusColors(table.status);

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFE1E7E3)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: colors.background,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '${table.number}',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: colors.foreground,
                      ),
                    ),
                  ),

                  const Spacer(),

                  Container(
                    width: 9,
                    height: 9,
                    decoration: BoxDecoration(
                      color: colors.foreground,
                      shape: BoxShape.circle,
                    ),
                  ),
                ],
              ),

              const Spacer(),

              Text(
                'Table ${table.number}',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF2D3B33),
                ),
              ),

              const SizedBox(height: 4),

              Row(
                children: [
                  const Icon(
                    Icons.people_outline_rounded,
                    size: 13,
                    color: Color(0xFF8A9690),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${table.seats} seats',
                    style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF8A9690),
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      table.area,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF8A9690),
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 9),

              Text(
                _statusLabelStatic(table.status),
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w800,
                  color: colors.foreground,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _statusLabelStatic(_TableStatus status) {
    switch (status) {
      case _TableStatus.available:
        return 'AVAILABLE';

      case _TableStatus.occupied:
        return 'OCCUPIED';

      case _TableStatus.reserved:
        return 'RESERVED';

      case _TableStatus.cleaning:
        return 'CLEANING';
    }
  }

  static _StatusColors _statusColors(_TableStatus status) {
    switch (status) {
      case _TableStatus.available:
        return const _StatusColors(
          background: Color(0xFFEAF7EF),
          foreground: Color(0xFF397653),
        );

      case _TableStatus.occupied:
        return const _StatusColors(
          background: Color(0xFFFFEAEA),
          foreground: Color(0xFFB34C4C),
        );

      case _TableStatus.reserved:
        return const _StatusColors(
          background: Color(0xFFFFF3DD),
          foreground: Color(0xFFA06C20),
        );

      case _TableStatus.cleaning:
        return const _StatusColors(
          background: Color(0xFFF0F2F1),
          foreground: Color(0xFF68756E),
        );
    }
  }
}

// ============================================================
// STATUS BADGE
// ============================================================

class _TableStatusBadge extends StatelessWidget {
  final _TableStatus status;

  const _TableStatusBadge({required this.status});

  @override
  Widget build(BuildContext context) {
    final colors = _TableCard._statusColors(status);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
      decoration: BoxDecoration(
        color: colors.background,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        _TableCard._statusLabelStatic(status),
        style: TextStyle(
          fontSize: 8,
          fontWeight: FontWeight.w800,
          color: colors.foreground,
        ),
      ),
    );
  }
}

// ============================================================
// STAT CARD
// ============================================================

class _TableStat extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _TableStat({
    required this.label,
    required this.value,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 118,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE3E9E5)),
      ),
      child: Row(
        children: [
          Container(
            width: 31,
            height: 31,
            decoration: BoxDecoration(
              color: const Color(0xFFEEF6F1),
              borderRadius: BorderRadius.circular(9),
            ),
            child: Icon(icon, size: 16, color: AppTheme.primary),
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

// ============================================================
// INFO ROW
// ============================================================

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 16, color: const Color(0xFF87938D)),
        const SizedBox(width: 8),
        Text(
          label,
          style: const TextStyle(fontSize: 10, color: Color(0xFF89958F)),
        ),
        const Spacer(),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: Color(0xFF34423A),
            ),
          ),
        ),
      ],
    );
  }
}

// ============================================================
// MODELS
// ============================================================

enum _TableFilter { all, available, occupied, reserved, cleaning }

enum _TableStatus { available, occupied, reserved, cleaning }

class _RestaurantTable {
  final int number;
  final int seats;
  final String area;

  _TableStatus status;

  String? orderNumber;
  String? customer;
  int? guests;
  double? amount;

  _RestaurantTable({
    required this.number,
    required this.seats,
    required this.area,
    required this.status,
    this.orderNumber,
    this.customer,
    this.guests,
    this.amount,
  });
}

class _StatusColors {
  final Color background;
  final Color foreground;

  const _StatusColors({required this.background, required this.foreground});
}
