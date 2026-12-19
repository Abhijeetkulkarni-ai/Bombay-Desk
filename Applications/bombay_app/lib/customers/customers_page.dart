import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/app_theme.dart';

class CustomersPage extends StatefulWidget {
  const CustomersPage({super.key});

  @override
  State<CustomersPage> createState() => _CustomersPageState();
}

class _CustomersPageState extends State<CustomersPage> {
  final TextEditingController _searchController = TextEditingController();

  _CustomerFilter selectedFilter = _CustomerFilter.all;

  final List<_Customer> customers = [
    _Customer(
      id: 'CUS001',
      name: 'Rahul Sharma',
      phone: '+91 98765 43210',
      email: 'rahul@example.com',
      visits: 18,
      totalSpent: 18450,
      lastVisit: 'Today, 08:31 PM',
      favorite: true,
      orders: [
        _CustomerOrder(number: '#1047', date: 'Today, 08:31 PM', amount: 860),
        _CustomerOrder(number: '#1028', date: 'Sep 22, 07:42 PM', amount: 1240),
        _CustomerOrder(number: '#998', date: 'Sep 15, 08:14 PM', amount: 980),
      ],
    ),
    _Customer(
      id: 'CUS002',
      name: 'Priya Mehta',
      phone: '+91 98201 12345',
      email: 'priya@example.com',
      visits: 12,
      totalSpent: 12680,
      lastVisit: 'Today, 08:02 PM',
      favorite: true,
      orders: [
        _CustomerOrder(number: '#1045', date: 'Today, 08:02 PM', amount: 640),
        _CustomerOrder(number: '#1012', date: 'Sep 19, 08:32 PM', amount: 1180),
      ],
    ),
    _Customer(
      id: 'CUS003',
      name: 'Amit Patel',
      phone: '+91 98980 45678',
      email: 'amit@example.com',
      visits: 9,
      totalSpent: 9240,
      lastVisit: 'Yesterday, 07:28 PM',
      favorite: false,
      orders: [
        _CustomerOrder(
          number: '#1043',
          date: 'Yesterday, 07:28 PM',
          amount: 920,
        ),
        _CustomerOrder(number: '#990', date: 'Sep 12, 08:10 PM', amount: 1450),
      ],
    ),
    _Customer(
      id: 'CUS004',
      name: 'Neha Joshi',
      phone: '+91 97654 77881',
      email: 'neha@example.com',
      visits: 7,
      totalSpent: 6840,
      lastVisit: 'Sep 24, 06:58 PM',
      favorite: false,
      orders: [
        _CustomerOrder(number: '#1041', date: 'Sep 24, 06:58 PM', amount: 520),
      ],
    ),
    _Customer(
      id: 'CUS005',
      name: 'Vikram Singh',
      phone: '+91 98190 22446',
      email: 'vikram@example.com',
      visits: 4,
      totalSpent: 4320,
      lastVisit: 'Sep 23, 09:12 PM',
      favorite: false,
      orders: [
        _CustomerOrder(number: '#1038', date: 'Sep 23, 09:12 PM', amount: 1120),
      ],
    ),
    _Customer(
      id: 'CUS006',
      name: 'Sneha Kulkarni',
      phone: '+91 99204 33455',
      email: 'sneha@example.com',
      visits: 3,
      totalSpent: 2860,
      lastVisit: 'Sep 20, 07:45 PM',
      favorite: false,
      orders: [
        _CustomerOrder(number: '#1024', date: 'Sep 20, 07:45 PM', amount: 860),
      ],
    ),
    _Customer(
      id: 'CUS007',
      name: 'Arjun Desai',
      phone: '+91 99301 88776',
      email: 'arjun@example.com',
      visits: 2,
      totalSpent: 1680,
      lastVisit: 'Sep 18, 08:20 PM',
      favorite: false,
      orders: [
        _CustomerOrder(number: '#1018', date: 'Sep 18, 08:20 PM', amount: 840),
      ],
    ),
    _Customer(
      id: 'CUS008',
      name: 'Karan Shah',
      phone: '+91 98200 11223',
      email: 'karan@example.com',
      visits: 1,
      totalSpent: 640,
      lastVisit: 'Sep 16, 08:04 PM',
      favorite: false,
      orders: [
        _CustomerOrder(number: '#1009', date: 'Sep 16, 08:04 PM', amount: 640),
      ],
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<_Customer> get filteredCustomers {
    final query = _searchController.text.trim().toLowerCase();

    List<_Customer> result;

    switch (selectedFilter) {
      case _CustomerFilter.all:
        result = List.from(customers);
        break;

      case _CustomerFilter.frequent:
        result = customers.where((customer) => customer.visits >= 10).toList();
        break;

      case _CustomerFilter.recent:
        result = customers.where((customer) => customer.visits > 1).toList();
        break;

      case _CustomerFilter.favorites:
        result = customers.where((customer) => customer.favorite).toList();
        break;
    }

    if (query.isEmpty) {
      return result;
    }

    return result.where((customer) {
      final nameMatch = customer.name.toLowerCase().contains(query);

      final phoneMatch = customer.phone.toLowerCase().contains(query);

      final emailMatch = customer.email?.toLowerCase().contains(query) ?? false;

      return nameMatch || phoneMatch || emailMatch;
    }).toList();
  }

  int get totalCustomers => customers.length;

  int get frequentCustomers =>
      customers.where((customer) => customer.visits >= 10).length;

  int get returningCustomers =>
      customers.where((customer) => customer.visits > 1).length;

  double get totalRevenue =>
      customers.fold(0, (sum, customer) => sum + customer.totalSpent);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,

      appBar: AppBar(
        backgroundColor: AppTheme.background,
        titleSpacing: 20,
        toolbarHeight: 72,

        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Customers',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Manage your restaurant customers',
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
            onPressed: _showAddCustomer,
            tooltip: 'Add customer',
            icon: const Icon(
              Icons.person_add_alt_1_outlined,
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

          _buildSearch(),

          const SizedBox(height: 10),

          _buildFilters(),

          const SizedBox(height: 8),

          Expanded(
            child: filteredCustomers.isEmpty
                ? _buildEmptyState()
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 110),
                    itemCount: filteredCustomers.length,
                    itemBuilder: (context, index) {
                      final customer = filteredCustomers[index];

                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: _CustomerCard(
                          customer: customer,
                          onTap: () {
                            _showCustomerDetails(customer);
                          },
                          onFavorite: () {
                            setState(() {
                              customer.favorite = !customer.favorite;
                            });
                          },
                        ),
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
      height: 84,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          _CustomerStat(
            label: 'Customers',
            value: '$totalCustomers',
            icon: Icons.people_outline_rounded,
          ),

          const SizedBox(width: 10),

          _CustomerStat(
            label: 'Frequent',
            value: '$frequentCustomers',
            icon: Icons.repeat_rounded,
          ),

          const SizedBox(width: 10),

          _CustomerStat(
            label: 'Returning',
            value: '$returningCustomers',
            icon: Icons.replay_rounded,
          ),

          const SizedBox(width: 10),

          _CustomerStat(
            label: 'Revenue',
            value: _formatAmount(totalRevenue),
            icon: Icons.currency_rupee_rounded,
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
        controller: _searchController,
        onChanged: (_) {
          setState(() {});
        },
        decoration: InputDecoration(
          hintText: 'Search name, phone or email',
          prefixIcon: const Icon(Icons.search_rounded, size: 20),
          suffixIcon: _searchController.text.isNotEmpty
              ? IconButton(
                  onPressed: () {
                    _searchController.clear();
                    setState(() {});
                  },
                  icon: const Icon(Icons.close_rounded, size: 18),
                )
              : null,
        ),
      ),
    );
  }

  // ============================================================
  // FILTERS
  // ============================================================

  Widget _buildFilters() {
    final filters = [
      (label: 'All', value: _CustomerFilter.all),
      (label: 'Frequent', value: _CustomerFilter.frequent),
      (label: 'Returning', value: _CustomerFilter.recent),
      (label: 'Favorites', value: _CustomerFilter.favorites),
    ];

    return SizedBox(
      height: 38,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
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
                Icons.people_outline_rounded,
                size: 32,
                color: AppTheme.primary,
              ),
            ),

            const SizedBox(height: 14),

            const Text(
              'No customers found',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: Color(0xFF34423A),
              ),
            ),

            const SizedBox(height: 5),

            const Text(
              'Try another search or add a new customer.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11, color: Color(0xFF8A9690)),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================
  // CUSTOMER DETAILS
  // ============================================================

  void _showCustomerDetails(_Customer customer) {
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
                    _CustomerAvatar(name: customer.name, size: 54),

                    const SizedBox(width: 12),

                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  customer.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF293830),
                                  ),
                                ),
                              ),
                              if (customer.favorite)
                                const Padding(
                                  padding: EdgeInsets.only(left: 6),
                                  child: Icon(
                                    Icons.star_rounded,
                                    size: 17,
                                    color: Color(0xFFE5A735),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text(
                            customer.phone,
                            style: const TextStyle(
                              fontSize: 10,
                              color: Color(0xFF89958F),
                            ),
                          ),
                        ],
                      ),
                    ),

                    IconButton(
                      onPressed: () {
                        Navigator.pop(context);
                        _showEditCustomer(customer);
                      },
                      icon: const Icon(
                        Icons.edit_outlined,
                        color: AppTheme.primary,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 18),

                _buildCustomerSummary(customer),

                const SizedBox(height: 18),

                const Text(
                  'Recent Orders',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF34423A),
                  ),
                ),

                const SizedBox(height: 9),

                if (customer.orders.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 20),
                    child: Center(
                      child: Text(
                        'No orders yet',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF89958F),
                        ),
                      ),
                    ),
                  )
                else
                  ...customer.orders.take(3).map((order) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _CustomerOrderRow(order: order),
                    );
                  }),

                const SizedBox(height: 10),

                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      context.push('/pos');
                    },
                    icon: const Icon(Icons.add_rounded),
                    label: const Text('New Order'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildCustomerSummary(_Customer customer) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFF7F9F7),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          Expanded(
            child: _SummaryItem(label: 'Visits', value: '${customer.visits}'),
          ),
          Expanded(
            child: _SummaryItem(
              label: 'Spent',
              value: '₹${customer.totalSpent.toStringAsFixed(0)}',
            ),
          ),
          Expanded(
            child: _SummaryItem(
              label: 'Last Visit',
              value: customer.lastVisit.split(',').first,
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // ADD CUSTOMER
  // ============================================================

  void _showAddCustomer() {
    final nameController = TextEditingController();

    final phoneController = TextEditingController();

    final emailController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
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
                'Add Customer',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF293830),
                ),
              ),

              const SizedBox(height: 5),

              const Text(
                'Save customer details for future orders.',
                style: TextStyle(fontSize: 11, color: Color(0xFF89958F)),
              ),

              const SizedBox(height: 18),

              TextField(
                controller: nameController,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(
                  labelText: 'Customer name',
                  prefixIcon: Icon(Icons.person_outline_rounded),
                ),
              ),

              const SizedBox(height: 12),

              TextField(
                controller: phoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Phone number',
                  prefixIcon: Icon(Icons.phone_outlined),
                ),
              ),

              const SizedBox(height: 12),

              TextField(
                controller: emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Email (optional)',
                  prefixIcon: Icon(Icons.email_outlined),
                ),
              ),

              const SizedBox(height: 18),

              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: () {
                    final name = nameController.text.trim();

                    final phone = phoneController.text.trim();

                    final email = emailController.text.trim();

                    if (name.isEmpty || phone.isEmpty) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Name and phone are required.'),
                        ),
                      );
                      return;
                    }

                    if (customers.any((customer) => customer.phone == phone)) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Customer with this phone already exists.',
                          ),
                        ),
                      );
                      return;
                    }

                    setState(() {
                      customers.insert(
                        0,
                        _Customer(
                          id: 'CUS${customers.length + 1}',
                          name: name,
                          phone: phone,
                          email: email.isEmpty ? null : email,
                          visits: 0,
                          totalSpent: 0,
                          lastVisit: 'Never',
                          favorite: false,
                          orders: [],
                        ),
                      );
                    });

                    Navigator.pop(context);

                    _showMessage('$name added successfully');
                  },
                  child: const Text('Add Customer'),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // ============================================================
  // EDIT CUSTOMER
  // ============================================================

  void _showEditCustomer(_Customer customer) {
    final nameController = TextEditingController(text: customer.name);

    final phoneController = TextEditingController(text: customer.phone);

    final emailController = TextEditingController(text: customer.email ?? '');

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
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
                'Edit Customer',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF293830),
                ),
              ),

              const SizedBox(height: 18),

              TextField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Customer name'),
              ),

              const SizedBox(height: 12),

              TextField(
                controller: phoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone number'),
              ),

              const SizedBox(height: 12),

              TextField(
                controller: emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email'),
              ),

              const SizedBox(height: 18),

              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: () {
                    final name = nameController.text.trim();

                    final phone = phoneController.text.trim();

                    if (name.isEmpty || phone.isEmpty) {
                      return;
                    }

                    setState(() {
                      customer.name = name;
                      customer.phone = phone;
                      customer.email = emailController.text.trim().isEmpty
                          ? null
                          : emailController.text.trim();
                    });

                    Navigator.pop(context);

                    _showMessage('Customer updated');
                  },
                  child: const Text('Save Changes'),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // ============================================================
  // HELPERS
  // ============================================================

  String _formatAmount(double amount) {
    if (amount >= 100000) {
      return '₹${(amount / 100000).toStringAsFixed(1)}L';
    }

    if (amount >= 1000) {
      return '₹${(amount / 1000).toStringAsFixed(1)}K';
    }

    return '₹${amount.toStringAsFixed(0)}';
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }
}

// ============================================================
// CUSTOMER CARD
// ============================================================

class _CustomerCard extends StatelessWidget {
  final _Customer customer;
  final VoidCallback onTap;
  final VoidCallback onFavorite;

  const _CustomerCard({
    required this.customer,
    required this.onTap,
    required this.onFavorite,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(17),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(17),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(17),
            border: Border.all(color: const Color(0xFFE1E7E3)),
          ),
          child: Row(
            children: [
              _CustomerAvatar(name: customer.name),

              const SizedBox(width: 11),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            customer.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF34423A),
                            ),
                          ),
                        ),

                        if (customer.visits >= 10)
                          Container(
                            margin: const EdgeInsets.only(left: 6),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEAF7EF),
                              borderRadius: BorderRadius.circular(5),
                            ),
                            child: const Text(
                              'VIP',
                              style: TextStyle(
                                fontSize: 7,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF397653),
                              ),
                            ),
                          ),
                      ],
                    ),

                    const SizedBox(height: 4),

                    Text(
                      customer.phone,
                      style: const TextStyle(
                        fontSize: 10,
                        color: Color(0xFF89958F),
                      ),
                    ),

                    const SizedBox(height: 8),

                    Row(
                      children: [
                        _MiniInfo(
                          icon: Icons.repeat_rounded,
                          text: '${customer.visits} visits',
                        ),
                        const SizedBox(width: 10),
                        _MiniInfo(
                          icon: Icons.currency_rupee_rounded,
                          text: '₹${customer.totalSpent.toStringAsFixed(0)}',
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              Column(
                children: [
                  IconButton(
                    onPressed: onFavorite,
                    visualDensity: VisualDensity.compact,
                    icon: Icon(
                      customer.favorite
                          ? Icons.star_rounded
                          : Icons.star_border_rounded,
                      size: 19,
                      color: customer.favorite
                          ? const Color(0xFFE5A735)
                          : const Color(0xFF9AA49F),
                    ),
                  ),

                  const Icon(
                    Icons.chevron_right_rounded,
                    size: 20,
                    color: Color(0xFF9AA49F),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================
// AVATAR
// ============================================================

class _CustomerAvatar extends StatelessWidget {
  final String name;
  final double size;

  const _CustomerAvatar({required this.name, this.size = 44});

  @override
  Widget build(BuildContext context) {
    final initials = name
        .trim()
        .split(' ')
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();

    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: const Color(0xFFEEF6F1),
        borderRadius: BorderRadius.circular(size * .28),
      ),
      child: Text(
        initials,
        style: TextStyle(
          fontSize: size * .30,
          fontWeight: FontWeight.w800,
          color: AppTheme.primary,
        ),
      ),
    );
  }
}

// ============================================================
// MINI INFO
// ============================================================

class _MiniInfo extends StatelessWidget {
  final IconData icon;
  final String text;

  const _MiniInfo({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 12, color: const Color(0xFF89958F)),
        const SizedBox(width: 3),
        Text(
          text,
          style: const TextStyle(
            fontSize: 9,
            fontWeight: FontWeight.w600,
            color: Color(0xFF89958F),
          ),
        ),
      ],
    );
  }
}

// ============================================================
// STATS
// ============================================================

class _CustomerStat extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _CustomerStat({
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
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 15,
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
// SUMMARY
// ============================================================

class _SummaryItem extends StatelessWidget {
  final String label;
  final String value;

  const _SummaryItem({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          value,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: Color(0xFF34423A),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: const TextStyle(fontSize: 9, color: Color(0xFF89958F)),
        ),
      ],
    );
  }
}

// ============================================================
// ORDER ROW
// ============================================================

class _CustomerOrderRow extends StatelessWidget {
  final _CustomerOrder order;

  const _CustomerOrderRow({required this.order});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFF7F9F7),
        borderRadius: BorderRadius.circular(11),
      ),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: const Color(0xFFEEF6F1),
              borderRadius: BorderRadius.circular(9),
            ),
            child: const Icon(
              Icons.receipt_long_outlined,
              size: 16,
              color: AppTheme.primary,
            ),
          ),

          const SizedBox(width: 9),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  order.number,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF34423A),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  order.date,
                  style: const TextStyle(fontSize: 9, color: Color(0xFF89958F)),
                ),
              ],
            ),
          ),

          Text(
            '₹${order.amount.toStringAsFixed(0)}',
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: AppTheme.primary,
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================
// MODELS
// ============================================================

enum _CustomerFilter { all, frequent, recent, favorites }

class _Customer {
  final String id;

  String name;
  String phone;
  String? email;

  int visits;
  double totalSpent;
  String lastVisit;

  bool favorite;

  final List<_CustomerOrder> orders;

  _Customer({
    required this.id,
    required this.name,
    required this.phone,
    this.email,
    required this.visits,
    required this.totalSpent,
    required this.lastVisit,
    required this.favorite,
    required this.orders,
  });
}

class _CustomerOrder {
  final String number;
  final String date;
  final double amount;

  _CustomerOrder({
    required this.number,
    required this.date,
    required this.amount,
  });
}
