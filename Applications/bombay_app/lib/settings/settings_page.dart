import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';

class SettingsPage extends StatefulWidget {
  const SettingsPage({super.key});

  @override
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> {
  bool _autoPrintKot = false;
  bool _manualPrintKot = true;
  bool _printPreview = true;
  bool _autoPrintBill = false;
  bool _orderNotifications = true;
  bool _soundNotifications = true;
  bool _darkMode = false;

  String _kotCopies = '1';
  String _defaultPayment = 'UPI';
  String _currency = 'INR (₹)';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        backgroundColor: AppTheme.background,
        elevation: 0,
        scrolledUnderElevation: 0,
        titleSpacing: 20,
        toolbarHeight: 72,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Settings',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Manage your restaurant and application',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w500,
                color: Color(0xFF7B8982),
              ),
            ),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 110),
        children: [
          _SectionTitle(
            title: 'Restaurant',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsItem(
                icon: Icons.storefront_outlined,
                title: 'Restaurant Profile',
                subtitle: 'Name, address, phone and business details',
                onTap: () {
                  _showRestaurantProfile();
                },
              ),
              _SettingsItem(
                icon: Icons.account_tree_outlined,
                title: 'Branch',
                subtitle: 'Andheri West',
                onTap: () {
                  _showBranchSettings();
                },
              ),
              _SettingsItem(
                icon: Icons.business_outlined,
                title: 'Business Information',
                subtitle: 'GSTIN, legal name and registration',
                onTap: () {
                  _showBusinessInformation();
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Orders',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsSwitch(
                icon: Icons.notifications_outlined,
                title: 'Order Notifications',
                subtitle: 'Show notifications for new orders',
                value: _orderNotifications,
                onChanged: (value) {
                  setState(() {
                    _orderNotifications = value;
                  });
                },
              ),
              _SettingsSwitch(
                icon: Icons.volume_up_outlined,
                title: 'Notification Sound',
                subtitle: 'Play sound for new orders',
                value: _soundNotifications,
                onChanged: (value) {
                  setState(() {
                    _soundNotifications = value;
                  });
                },
              ),
              _SettingsItem(
                icon: Icons.payment_outlined,
                title: 'Default Payment',
                subtitle: _defaultPayment,
                onTap: () {
                  _showPaymentMethodPicker();
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Kitchen & KOT',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsSwitch(
                icon: Icons.print_outlined,
                title: 'Auto Print KOT',
                subtitle: 'Automatically print KOT after confirmation',
                value: _autoPrintKot,
                onChanged: (value) {
                  setState(() {
                    _autoPrintKot = value;
                  });
                },
              ),
              _SettingsSwitch(
                icon: Icons.touch_app_outlined,
                title: 'Manual Print KOT',
                subtitle: 'Allow staff to manually print KOT',
                value: _manualPrintKot,
                onChanged: (value) {
                  setState(() {
                    _manualPrintKot = value;
                  });
                },
              ),
              _SettingsSwitch(
                icon: Icons.preview_outlined,
                title: 'Print Preview',
                subtitle: 'Show preview before printing',
                value: _printPreview,
                onChanged: (value) {
                  setState(() {
                    _printPreview = value;
                  });
                },
              ),
              _SettingsItem(
                icon: Icons.copy_outlined,
                title: 'KOT Copies',
                subtitle: '$_kotCopies copy',
                onTap: () {
                  _showKotCopiesPicker();
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Bills & Tax',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsSwitch(
                icon: Icons.receipt_long_outlined,
                title: 'Auto Print Bill',
                subtitle: 'Print bill automatically after payment',
                value: _autoPrintBill,
                onChanged: (value) {
                  setState(() {
                    _autoPrintBill = value;
                  });
                },
              ),
              _SettingsItem(
                icon: Icons.percent_outlined,
                title: 'Tax Settings',
                subtitle: 'CGST, SGST and tax configuration',
                onTap: () {
                  _showTaxSettings();
                },
              ),
              _SettingsItem(
                icon: Icons.currency_rupee_outlined,
                title: 'Currency',
                subtitle: _currency,
                onTap: () {
                  _showCurrencyPicker();
                },
              ),
              _SettingsItem(
                icon: Icons.receipt_outlined,
                title: 'Bill Format',
                subtitle: 'Configure bill layout',
                onTap: () {
                  _showComingSoon('Bill format');
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Hardware',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsItem(
                icon: Icons.print_outlined,
                title: 'Printers',
                subtitle: 'Print agents and connected printers',
                onTap: () {
                  _showComingSoon('Printer management');
                },
              ),
              _SettingsItem(
                icon: Icons.devices_outlined,
                title: 'Print Agents',
                subtitle: 'Manage connected devices',
                onTap: () {
                  _showComingSoon('Print agent management');
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Application',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsSwitch(
                icon: Icons.dark_mode_outlined,
                title: 'Dark Mode',
                subtitle: 'Use dark appearance',
                value: _darkMode,
                onChanged: (value) {
                  setState(() {
                    _darkMode = value;
                  });

                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Theme switching will be available soon.',
                      ),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
              _SettingsItem(
                icon: Icons.language_outlined,
                title: 'Language',
                subtitle: 'English',
                onTap: () {
                  _showComingSoon('Language settings');
                },
              ),
              _SettingsItem(
                icon: Icons.sync_outlined,
                title: 'Sync & Data',
                subtitle: 'Manage application synchronization',
                onTap: () {
                  _showSyncSettings();
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'Account',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsItem(
                icon: Icons.person_outline_rounded,
                title: 'My Profile',
                subtitle: 'Manage your account information',
                onTap: () {
                  _showComingSoon('Profile settings');
                },
              ),
              _SettingsItem(
                icon: Icons.lock_outline_rounded,
                title: 'Security',
                subtitle: 'Password and account security',
                onTap: () {
                  _showComingSoon('Security settings');
                },
              ),
            ],
          ),

          const SizedBox(height: 20),

          _SectionTitle(
            title: 'About',
          ),
          const SizedBox(height: 8),

          _SettingsCard(
            children: [
              _SettingsItem(
                icon: Icons.info_outline_rounded,
                title: 'About Bombay',
                subtitle: 'Version 1.0.0',
                onTap: () {
                  showAboutDialog(
                    context: context,
                    applicationName: 'Bombay',
                    applicationVersion: '1.0.0',
                    applicationLegalese: 'Bombay Desk',
                    children: const [
                      SizedBox(height: 12),
                      Text(
                        'Restaurant POS and management application.',
                      ),
                    ],
                  );
                },
              ),
              _SettingsItem(
                icon: Icons.description_outlined,
                title: 'Terms & Privacy',
                subtitle: 'Legal information',
                onTap: () {
                  _showComingSoon('Terms and privacy');
                },
              ),
            ],
          ),

          const SizedBox(height: 24),

          SizedBox(
            width: double.infinity,
            height: 48,
            child: OutlinedButton.icon(
              onPressed: _showLogoutConfirmation,
              icon: const Icon(
                Icons.logout_rounded,
              ),
              label: const Text(
                'Log Out',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                ),
              ),
              style: OutlinedButton.styleFrom(
                foregroundColor: const Color(0xFFB53B3B),
                side: const BorderSide(
                  color: Color(0xFFE7CACA),
                ),
                backgroundColor: const Color(0xFFFFF8F8),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),

          const SizedBox(height: 18),

          const Center(
            child: Text(
              'Bombay • v1.0.0',
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w600,
                color: Color(0xFF9AA49F),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showRestaurantProfile() {
    final nameController =
        TextEditingController(text: 'Bombay Spice');

    final phoneController =
        TextEditingController(text: '+91 98765 43210');

    final addressController =
        TextEditingController(text: 'Andheri West, Mumbai');

    _showFormSheet(
      title: 'Restaurant Profile',
      children: [
        TextField(
          controller: nameController,
          decoration: const InputDecoration(
            labelText: 'Restaurant name',
            prefixIcon: Icon(Icons.storefront_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: phoneController,
          keyboardType: TextInputType.phone,
          decoration: const InputDecoration(
            labelText: 'Phone',
            prefixIcon: Icon(Icons.phone_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: addressController,
          maxLines: 2,
          decoration: const InputDecoration(
            labelText: 'Address',
            prefixIcon: Icon(Icons.location_on_outlined),
          ),
        ),
      ],
    );
  }

  void _showBranchSettings() {
    _showFormSheet(
      title: 'Branch',
      children: [
        const TextField(
          decoration: InputDecoration(
            labelText: 'Branch name',
            prefixIcon: Icon(Icons.store_outlined),
            hintText: 'Andheri West',
          ),
        ),
        const SizedBox(height: 12),
        const TextField(
          decoration: InputDecoration(
            labelText: 'Branch code',
            prefixIcon: Icon(Icons.tag_outlined),
            hintText: 'AND-01',
          ),
        ),
        const SizedBox(height: 12),
        const TextField(
          decoration: InputDecoration(
            labelText: 'Address',
            prefixIcon: Icon(Icons.location_on_outlined),
          ),
        ),
      ],
    );
  }

  void _showBusinessInformation() {
    _showFormSheet(
      title: 'Business Information',
      children: [
        const TextField(
          decoration: InputDecoration(
            labelText: 'Legal business name',
            prefixIcon: Icon(Icons.business_outlined),
          ),
        ),
        const SizedBox(height: 12),
        const TextField(
          decoration: InputDecoration(
            labelText: 'GSTIN',
            prefixIcon: Icon(Icons.receipt_long_outlined),
            hintText: '22AAAAA0000A1Z5',
          ),
        ),
        const SizedBox(height: 12),
        const TextField(
          decoration: InputDecoration(
            labelText: 'PAN',
            prefixIcon: Icon(Icons.badge_outlined),
          ),
        ),
      ],
    );
  }

  void _showTaxSettings() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) {
        bool cgst = true;
        bool sgst = true;

        return StatefulBuilder(
          builder: (context, setSheetState) {
            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(
                  20,
                  8,
                  20,
                  28,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Tax Settings',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF293830),
                      ),
                    ),
                    const SizedBox(height: 18),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'CGST',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      subtitle: const Text(
                        '2.5%',
                        style: TextStyle(fontSize: 10),
                      ),
                      value: cgst,
                      onChanged: (value) {
                        setSheetState(() {
                          cgst = value;
                        });
                      },
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'SGST',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      subtitle: const Text(
                        '2.5%',
                        style: TextStyle(fontSize: 10),
                      ),
                      value: sgst,
                      onChanged: (value) {
                        setSheetState(() {
                          sgst = value;
                        });
                      },
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: FilledButton(
                        onPressed: () {
                          Navigator.pop(context);

                          ScaffoldMessenger.of(
                            this.context,
                          ).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Tax settings saved',
                              ),
                              behavior:
                                  SnackBarBehavior.floating,
                            ),
                          );
                        },
                        style: FilledButton.styleFrom(
                          backgroundColor: AppTheme.primary,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius:
                                BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'Save Changes',
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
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
      },
    );
  }

  void _showPaymentMethodPicker() {
    const methods = [
      'Cash',
      'UPI',
      'Card',
      'Other',
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  8,
                  20,
                  10,
                ),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    'Default Payment Method',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),
                ),
              ),
              ...methods.map(
                (method) => ListTile(
                  leading: Icon(
                    method == _defaultPayment
                        ? Icons.radio_button_checked
                        : Icons.radio_button_off,
                    color: method == _defaultPayment
                        ? AppTheme.primary
                        : const Color(0xFF9AA49F),
                  ),
                  title: Text(
                    method,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  onTap: () {
                    setState(() {
                      _defaultPayment = method;
                    });

                    Navigator.pop(context);
                  },
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        );
      },
    );
  }

  void _showKotCopiesPicker() {
    const copies = [
      '1',
      '2',
      '3',
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  8,
                  20,
                  10,
                ),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    'KOT Copies',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),
                ),
              ),
              ...copies.map(
                (copy) => ListTile(
                  leading: Icon(
                    copy == _kotCopies
                        ? Icons.radio_button_checked
                        : Icons.radio_button_off,
                    color: copy == _kotCopies
                        ? AppTheme.primary
                        : const Color(0xFF9AA49F),
                  ),
                  title: Text(
                    '$copy ${copy == '1' ? 'copy' : 'copies'}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  onTap: () {
                    setState(() {
                      _kotCopies = copy;
                    });

                    Navigator.pop(context);
                  },
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        );
      },
    );
  }

  void _showCurrencyPicker() {
    const currencies = [
      'INR (₹)',
      'USD (\$)',
      'AED (د.إ)',
      'GBP (£)',
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  8,
                  20,
                  10,
                ),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    'Currency',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),
                ),
              ),
              ...currencies.map(
                (currency) => ListTile(
                  leading: Icon(
                    currency == _currency
                        ? Icons.radio_button_checked
                        : Icons.radio_button_off,
                    color: currency == _currency
                        ? AppTheme.primary
                        : const Color(0xFF9AA49F),
                  ),
                  title: Text(
                    currency,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  onTap: () {
                    setState(() {
                      _currency = currency;
                    });

                    Navigator.pop(context);
                  },
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        );
      },
    );
  }

  void _showSyncSettings() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(
              20,
              8,
              20,
              28,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Sync & Data',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF293830),
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Data synchronization with Bombay Desk backend.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Color(0xFF7B8982),
                  ),
                ),
                const SizedBox(height: 18),
                _InfoLine(
                  label: 'Connection',
                  value: 'Connected',
                  valueColor: Color(0xFF2F8F5B),
                ),
                _InfoLine(
                  label: 'Last sync',
                  value: 'Just now',
                ),
                _InfoLine(
                  label: 'Data mode',
                  value: 'Cloud',
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);

                      ScaffoldMessenger.of(
                        this.context,
                      ).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Sync started',
                          ),
                          behavior:
                              SnackBarBehavior.floating,
                        ),
                      );
                    },
                    icon: const Icon(
                      Icons.sync_rounded,
                    ),
                    label: const Text(
                      'Sync Now',
                    ),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppTheme.primary,
                      side: const BorderSide(
                        color: Color(0xFFD7E0DA),
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius:
                            BorderRadius.circular(14),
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

  void _showLogoutConfirmation() {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text(
            'Log out?',
            style: TextStyle(
              fontWeight: FontWeight.w800,
            ),
          ),
          content: const Text(
            'Are you sure you want to log out of Bombay?',
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(context);
              },
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                Navigator.pop(context);

                ScaffoldMessenger.of(this.context).showSnackBar(
                  const SnackBar(
                    content: Text(
                      'Logout will be connected to authentication soon.',
                    ),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFFB53B3B),
              ),
              child: const Text('Log Out'),
            ),
          ],
        );
      },
    );
  }

  void _showComingSoon(String feature) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$feature will be available soon.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showFormSheet({
    required String title,
    required List<Widget> children,
  }) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) {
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
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF293830),
                    ),
                  ),
                  const SizedBox(height: 18),
                  ...children,
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: FilledButton(
                      onPressed: () {
                        Navigator.pop(context);

                        ScaffoldMessenger.of(
                          this.context,
                        ).showSnackBar(
                          const SnackBar(
                            content: Text(
                              'Changes saved',
                            ),
                            behavior:
                                SnackBarBehavior.floating,
                          ),
                        );
                      },
                      style: FilledButton.styleFrom(
                        backgroundColor: AppTheme.primary,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius:
                              BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text(
                        'Save Changes',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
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
}

class _SettingsCard extends StatelessWidget {
  final List<Widget> children;

  const _SettingsCard({
    required this.children,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(
          color: const Color(0xFFE1E8E3),
        ),
      ),
      child: Column(
        children: children,
      ),
    );
  }
}

class _SettingsItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _SettingsItem({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 12,
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: const Color(0xFFEEF7F1),
                borderRadius: BorderRadius.circular(11),
              ),
              child: Icon(
                icon,
                size: 19,
                color: AppTheme.primary,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment:
                    CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF34423A),
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 9,
                      color: Color(0xFF89958F),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            const Icon(
              Icons.chevron_right_rounded,
              size: 20,
              color: Color(0xFF9AA49F),
            ),
          ],
        ),
      ),
    );
  }
}

class _SettingsSwitch extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  const _SettingsSwitch({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: 14,
        vertical: 8,
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: const Color(0xFFEEF7F1),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(
              icon,
              size: 19,
              color: AppTheme.primary,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment:
                  CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF34423A),
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 9,
                    color: Color(0xFF89958F),
                  ),
                ),
              ],
            ),
          ),
          Switch.adaptive(
            value: value,
            onChanged: onChanged,
            activeTrackColor: AppTheme.primary,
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

class _InfoLine extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;

  const _InfoLine({
    required this.label,
    required this.value,
    this.valueColor,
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
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: valueColor ??
                  const Color(0xFF34423A),
            ),
          ),
        ],
      ),
    );
  }
}