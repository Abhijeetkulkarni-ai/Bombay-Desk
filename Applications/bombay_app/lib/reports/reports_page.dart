import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';

class ReportsPage extends StatefulWidget {
  const ReportsPage({super.key});

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  _ReportPeriod selectedPeriod = _ReportPeriod.today;

  final List<_TopItem> topItems = const [
    _TopItem(
      name: 'Chicken Biryani',
      category: 'Main Course',
      quantity: 48,
      sales: 15360,
    ),
    _TopItem(
      name: 'Paneer Tikka',
      category: 'Starters',
      quantity: 42,
      sales: 11760,
    ),
    _TopItem(
      name: 'Butter Chicken',
      category: 'Main Course',
      quantity: 31,
      sales: 11160,
    ),
    _TopItem(
      name: 'Chicken Tikka',
      category: 'Starters',
      quantity: 28,
      sales: 8960,
    ),
    _TopItem(name: 'Fresh Lime', category: 'Drinks', quantity: 37, sales: 3330),
  ];

  final List<_PaymentReport> payments = const [
    _PaymentReport(
      method: 'UPI',
      amount: 58420,
      percentage: 48,
      icon: Icons.qr_code_rounded,
    ),
    _PaymentReport(
      method: 'Cash',
      amount: 35280,
      percentage: 29,
      icon: Icons.payments_outlined,
    ),
    _PaymentReport(
      method: 'Card',
      amount: 26740,
      percentage: 22,
      icon: Icons.credit_card_outlined,
    ),
    _PaymentReport(
      method: 'Other',
      amount: 1210,
      percentage: 1,
      icon: Icons.more_horiz_rounded,
    ),
  ];

  final List<_HourlySale> hourlySales = const [
    _HourlySale(hour: '10 AM', sales: 1800),
    _HourlySale(hour: '11 AM', sales: 3200),
    _HourlySale(hour: '12 PM', sales: 6200),
    _HourlySale(hour: '1 PM', sales: 9800),
    _HourlySale(hour: '2 PM', sales: 7400),
    _HourlySale(hour: '3 PM', sales: 4200),
    _HourlySale(hour: '5 PM', sales: 2800),
    _HourlySale(hour: '6 PM', sales: 5100),
    _HourlySale(hour: '7 PM', sales: 8600),
    _HourlySale(hour: '8 PM', sales: 12400),
    _HourlySale(hour: '9 PM', sales: 9800),
    _HourlySale(hour: '10 PM', sales: 5100),
  ];

  final List<_CategoryReport> categories = const [
    _CategoryReport(
      name: 'Main Course',
      sales: 58420,
      percentage: 47,
      icon: Icons.dinner_dining_outlined,
    ),
    _CategoryReport(
      name: 'Starters',
      sales: 32780,
      percentage: 27,
      icon: Icons.restaurant_outlined,
    ),
    _CategoryReport(
      name: 'Drinks',
      sales: 18940,
      percentage: 15,
      icon: Icons.local_drink_outlined,
    ),
    _CategoryReport(
      name: 'Desserts',
      sales: 11510,
      percentage: 9,
      icon: Icons.icecream_outlined,
    ),
  ];

  final List<_RecentTransaction> recentTransactions = const [
    _RecentTransaction(
      order: '#1048',
      customer: 'Walk-in Customer',
      time: '08:42 PM',
      amount: 1240,
      method: 'UPI',
      status: 'Paid',
    ),
    _RecentTransaction(
      order: '#1047',
      customer: 'Rahul Sharma',
      time: '08:31 PM',
      amount: 860,
      method: 'Card',
      status: 'Paid',
    ),
    _RecentTransaction(
      order: '#1046',
      customer: 'Walk-in Customer',
      time: '08:18 PM',
      amount: 2140,
      method: 'Cash',
      status: 'Paid',
    ),
    _RecentTransaction(
      order: '#1045',
      customer: 'Priya Mehta',
      time: '08:02 PM',
      amount: 640,
      method: 'UPI',
      status: 'Paid',
    ),
    _RecentTransaction(
      order: '#1044',
      customer: 'Walk-in Customer',
      time: '07:46 PM',
      amount: 1680,
      method: 'Cash',
      status: 'Paid',
    ),
  ];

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
              'Reports',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Sales and business analytics',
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
            onPressed: _showExportOptions,
            tooltip: 'Export',
            icon: const Icon(
              Icons.file_download_outlined,
              color: AppTheme.primary,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),

      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 110),
          children: [
            _buildPeriodSelector(),

            const SizedBox(height: 14),

            _buildSalesOverview(),

            const SizedBox(height: 16),

            _buildSalesChart(),

            const SizedBox(height: 16),

            _buildPaymentSection(),

            const SizedBox(height: 16),

            _buildCategorySection(),

            const SizedBox(height: 16),

            _buildTopItemsSection(),

            const SizedBox(height: 16),

            _buildRecentTransactions(),
          ],
        ),
      ),
    );
  }

  // ============================================================
  // PERIOD
  // ============================================================

  Widget _buildPeriodSelector() {
    final periods = [
      (label: 'Today', value: _ReportPeriod.today),
      (label: 'Yesterday', value: _ReportPeriod.yesterday),
      (label: '7 Days', value: _ReportPeriod.sevenDays),
      (label: '30 Days', value: _ReportPeriod.thirtyDays),
    ];

    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: periods.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final period = periods[index];

          final selected = selectedPeriod == period.value;

          return GestureDetector(
            onTap: () {
              setState(() {
                selectedPeriod = period.value;
              });
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
              decoration: BoxDecoration(
                color: selected ? AppTheme.primary : Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: selected ? AppTheme.primary : const Color(0xFFE1E7E3),
                ),
              ),
              child: Text(
                period.label,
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
  // SALES OVERVIEW
  // ============================================================

  Widget _buildSalesOverview() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Sales Overview',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: Color(0xFF34423A),
          ),
        ),

        const SizedBox(height: 10),

        Container(
          padding: const EdgeInsets.all(17),
          decoration: BoxDecoration(
            color: AppTheme.primary,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Total Sales',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFFB8D4C5),
                ),
              ),

              const SizedBox(height: 4),

              const Text(
                '₹1,21,650',
                style: TextStyle(
                  fontSize: 30,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),

              const SizedBox(height: 5),

              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 7,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: .12),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: const Row(
                      children: [
                        Icon(
                          Icons.trending_up_rounded,
                          size: 13,
                          color: Color(0xFFB8E7C9),
                        ),
                        SizedBox(width: 3),
                        Text(
                          '+12.8%',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFFB8E7C9),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 7),
                  const Text(
                    'vs previous period',
                    style: TextStyle(fontSize: 9, color: Color(0xFFB8D4C5)),
                  ),
                ],
              ),

              const SizedBox(height: 18),

              Row(
                children: [
                  Expanded(
                    child: _OverviewMetric(label: 'Orders', value: '86'),
                  ),
                  Expanded(
                    child: _OverviewMetric(
                      label: 'Avg. Order',
                      value: '₹1,415',
                    ),
                  ),
                  Expanded(
                    child: _OverviewMetric(label: 'Customers', value: '64'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ============================================================
  // SALES CHART
  // ============================================================

  Widget _buildSalesChart() {
    const maxSale = 12400.0;

    return _ReportCard(
      title: 'Sales by Hour',
      trailing: 'Today',
      child: Column(
        children: [
          SizedBox(
            height: 180,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: hourlySales.map((item) {
                      final height = (item.sales / maxSale) * 135;

                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 2),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              if (item.sales >= 10000)
                                Text(
                                  '₹${(item.sales / 1000).toStringAsFixed(0)}k',
                                  style: const TextStyle(
                                    fontSize: 7,
                                    fontWeight: FontWeight.w700,
                                    color: AppTheme.primary,
                                  ),
                                ),

                              const SizedBox(height: 3),

                              AnimatedContainer(
                                duration: const Duration(milliseconds: 300),
                                width: double.infinity,
                                height: height,
                                decoration: BoxDecoration(
                                  color: AppTheme.primary,
                                  borderRadius: const BorderRadius.vertical(
                                    top: Radius.circular(5),
                                  ),
                                ),
                              ),

                              const SizedBox(height: 7),

                              Text(
                                item.hour.replaceAll(' ', '\n'),
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  fontSize: 7,
                                  color: Color(0xFF89958F),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // PAYMENTS
  // ============================================================

  Widget _buildPaymentSection() {
    return _ReportCard(
      title: 'Payment Methods',
      trailing: '₹1,21,650',
      child: Column(
        children: payments.map((payment) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 13),
            child: _PaymentRow(payment: payment),
          );
        }).toList(),
      ),
    );
  }

  // ============================================================
  // CATEGORIES
  // ============================================================

  Widget _buildCategorySection() {
    return _ReportCard(
      title: 'Sales by Category',
      trailing: 'Today',
      child: Column(
        children: categories.map((category) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: _CategoryRow(category: category),
          );
        }).toList(),
      ),
    );
  }

  // ============================================================
  // TOP ITEMS
  // ============================================================

  Widget _buildTopItemsSection() {
    return _ReportCard(
      title: 'Top Selling Items',
      trailing: 'By quantity',
      child: Column(
        children: List.generate(topItems.length, (index) {
          final item = topItems[index];

          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(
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
                    '${index + 1}',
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
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF34423A),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        item.category,
                        style: const TextStyle(
                          fontSize: 8,
                          color: Color(0xFF89958F),
                        ),
                      ),
                    ],
                  ),
                ),

                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '${item.quantity} sold',
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF34423A),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '₹${item.sales.toStringAsFixed(0)}',
                      style: const TextStyle(
                        fontSize: 9,
                        color: Color(0xFF89958F),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          );
        }),
      ),
    );
  }

  // ============================================================
  // TRANSACTIONS
  // ============================================================

  Widget _buildRecentTransactions() {
    return _ReportCard(
      title: 'Recent Transactions',
      trailing: 'View all',
      onTrailingTap: _showAllTransactions,
      child: Column(
        children: recentTransactions.map((transaction) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 11),
            child: _TransactionRow(transaction: transaction),
          );
        }).toList(),
      ),
    );
  }

  // ============================================================
  // EXPORT
  // ============================================================

  void _showExportOptions() {
    showModalBottomSheet(
      context: context,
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
                const Text(
                  'Export Report',
                  style: TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF293830),
                  ),
                ),

                const SizedBox(height: 6),

                const Text(
                  'Choose a format for this report.',
                  style: TextStyle(fontSize: 11, color: Color(0xFF89958F)),
                ),

                const SizedBox(height: 18),

                _ExportOption(
                  icon: Icons.table_chart_outlined,
                  title: 'Export CSV',
                  subtitle: 'Spreadsheet compatible data',
                  onTap: () {
                    Navigator.pop(context);
                    _showMessage('CSV export will be available soon.');
                  },
                ),

                const SizedBox(height: 8),

                _ExportOption(
                  icon: Icons.picture_as_pdf_outlined,
                  title: 'Export PDF',
                  subtitle: 'Printable report',
                  onTap: () {
                    Navigator.pop(context);
                    _showMessage('PDF export will be available soon.');
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  // ============================================================
  // ALL TRANSACTIONS
  // ============================================================

  void _showAllTransactions() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
        return SafeArea(
          child: SizedBox(
            height: MediaQuery.sizeOf(context).height * .72,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Transactions',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),

                  const SizedBox(height: 5),

                  const Text(
                    'Recent payment transactions',
                    style: TextStyle(fontSize: 10, color: Color(0xFF89958F)),
                  ),

                  const SizedBox(height: 14),

                  Expanded(
                    child: ListView.separated(
                      itemCount: recentTransactions.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 8),
                      itemBuilder: (context, index) {
                        return _TransactionRow(
                          transaction: recentTransactions[index],
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Future<void> _refresh() async {
    await Future.delayed(const Duration(milliseconds: 500));

    if (mounted) {
      setState(() {});
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }
}

// ============================================================
// REPORT CARD
// ============================================================

class _ReportCard extends StatelessWidget {
  final String title;
  final String? trailing;
  final VoidCallback? onTrailingTap;
  final Widget child;

  const _ReportCard({
    required this.title,
    required this.child,
    this.trailing,
    this.onTrailingTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE1E7E3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF34423A),
                ),
              ),

              const Spacer(),

              if (trailing != null)
                GestureDetector(
                  onTap: onTrailingTap,
                  child: Text(
                    trailing!,
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: onTrailingTap != null
                          ? AppTheme.primary
                          : const Color(0xFF89958F),
                    ),
                  ),
                ),
            ],
          ),

          const SizedBox(height: 15),

          child,
        ],
      ),
    );
  }
}

// ============================================================
// OVERVIEW METRIC
// ============================================================

class _OverviewMetric extends StatelessWidget {
  final String label;
  final String value;

  const _OverviewMetric({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: Colors.white,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          label,
          style: const TextStyle(fontSize: 8, color: Color(0xFFB8D4C5)),
        ),
      ],
    );
  }
}

// ============================================================
// PAYMENT ROW
// ============================================================

class _PaymentRow extends StatelessWidget {
  final _PaymentReport payment;

  const _PaymentRow({required this.payment});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: const Color(0xFFEEF6F1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(payment.icon, size: 17, color: AppTheme.primary),
        ),

        const SizedBox(width: 10),

        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    payment.method,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF34423A),
                    ),
                  ),
                  const Spacer(),
                  Text(
                    '₹${payment.amount.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF34423A),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 6),

              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: LinearProgressIndicator(
                  value: payment.percentage / 100,
                  minHeight: 5,
                  backgroundColor: const Color(0xFFEFF2F0),
                  valueColor: const AlwaysStoppedAnimation(AppTheme.primary),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(width: 10),

        SizedBox(
          width: 28,
          child: Text(
            '${payment.percentage}%',
            textAlign: TextAlign.right,
            style: const TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w700,
              color: Color(0xFF89958F),
            ),
          ),
        ),
      ],
    );
  }
}

// ============================================================
// CATEGORY ROW
// ============================================================

class _CategoryRow extends StatelessWidget {
  final _CategoryReport category;

  const _CategoryRow({required this.category});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: const Color(0xFFEEF6F1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(category.icon, size: 17, color: AppTheme.primary),
        ),

        const SizedBox(width: 10),

        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    category.name,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF34423A),
                    ),
                  ),
                  const Spacer(),
                  Text(
                    '₹${category.sales.toStringAsFixed(0)}',
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF34423A),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 6),

              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: LinearProgressIndicator(
                  value: category.percentage / 100,
                  minHeight: 5,
                  backgroundColor: const Color(0xFFEFF2F0),
                  valueColor: const AlwaysStoppedAnimation(AppTheme.primary),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(width: 10),

        Text(
          '${category.percentage}%',
          style: const TextStyle(
            fontSize: 9,
            fontWeight: FontWeight.w700,
            color: Color(0xFF89958F),
          ),
        ),
      ],
    );
  }
}

// ============================================================
// TRANSACTION
// ============================================================

class _TransactionRow extends StatelessWidget {
  final _RecentTransaction transaction;

  const _TransactionRow({required this.transaction});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFF7F9F7),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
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
                  transaction.order,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF34423A),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${transaction.customer} • ${transaction.time}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 8, color: Color(0xFF89958F)),
                ),
              ],
            ),
          ),

          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '₹${transaction.amount.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF34423A),
                ),
              ),
              const SizedBox(height: 3),
              Text(
                transaction.method,
                style: const TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF89958F),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ============================================================
// EXPORT OPTION
// ============================================================

class _ExportOption extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _ExportOption({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: const Color(0xFFF7F9F7),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: const Color(0xFFEEF6F1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, size: 19, color: AppTheme.primary),
            ),

            const SizedBox(width: 10),

            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF34423A),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 9,
                      color: Color(0xFF89958F),
                    ),
                  ),
                ],
              ),
            ),

            const Icon(Icons.chevron_right_rounded, color: Color(0xFF89958F)),
          ],
        ),
      ),
    );
  }
}

// ============================================================
// MODELS
// ============================================================

enum _ReportPeriod { today, yesterday, sevenDays, thirtyDays }

class _TopItem {
  final String name;
  final String category;
  final int quantity;
  final double sales;

  const _TopItem({
    required this.name,
    required this.category,
    required this.quantity,
    required this.sales,
  });
}

class _PaymentReport {
  final String method;
  final double amount;
  final int percentage;
  final IconData icon;

  const _PaymentReport({
    required this.method,
    required this.amount,
    required this.percentage,
    required this.icon,
  });
}

class _HourlySale {
  final String hour;
  final double sales;

  const _HourlySale({required this.hour, required this.sales});
}

class _CategoryReport {
  final String name;
  final double sales;
  final int percentage;
  final IconData icon;

  const _CategoryReport({
    required this.name,
    required this.sales,
    required this.percentage,
    required this.icon,
  });
}

class _RecentTransaction {
  final String order;
  final String customer;
  final String time;
  final double amount;
  final String method;
  final String status;

  const _RecentTransaction({
    required this.order,
    required this.customer,
    required this.time,
    required this.amount,
    required this.method,
    required this.status,
  });
}
