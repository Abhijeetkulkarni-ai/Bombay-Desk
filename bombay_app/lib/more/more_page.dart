import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../customers/customers_page.dart';
import '../menu/menu_page.dart';
import '../printers/printers_page.dart';
import '../reports/reports_page.dart';
import '../settings/settings_page.dart';
import '../tables/tables_page.dart';

class MorePage extends StatelessWidget {
  const MorePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: AppTheme.background,
        titleSpacing: 20,
        toolbarHeight: 72,
        elevation: 0,
        scrolledUnderElevation: 0,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'More',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Manage your restaurant',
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
        padding: const EdgeInsets.fromLTRB(
          20,
          8,
          20,
          110,
        ),
        children: [
          // ====================================================
          // RESTAURANT
          // ====================================================

          const _SectionTitle(
            title: 'Restaurant',
          ),
          const SizedBox(height: 8),

          _MoreItem(
            icon: Icons.storefront_outlined,
            title: 'Restaurant',
            subtitle: 'Manage restaurant and branch',
            onTap: () {
              _showComingSoon(
                context,
                'Restaurant settings',
              );
            },
          ),

          const SizedBox(height: 18),

          // ====================================================
          // OPERATIONS
          // ====================================================

          const _SectionTitle(
            title: 'Operations',
          ),
          const SizedBox(height: 8),

          _MoreItem(
            icon: Icons.table_restaurant_outlined,
            title: 'Tables',
            subtitle: 'Manage restaurant tables',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const TablesPage(),
                ),
              );
            },
          ),

          _MoreItem(
            icon: Icons.restaurant_menu_outlined,
            title: 'Menu',
            subtitle: 'Manage menu items and categories',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const MenuPage(),
                ),
              );
            },
          ),

          _MoreItem(
            icon: Icons.people_outline_rounded,
            title: 'Customers',
            subtitle: 'Customer profiles and order history',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const CustomersPage(),
                ),
              );
            },
          ),

          const SizedBox(height: 18),

          // ====================================================
          // ANALYTICS
          // ====================================================

          const _SectionTitle(
            title: 'Analytics',
          ),
          const SizedBox(height: 8),

          _MoreItem(
            icon: Icons.analytics_outlined,
            title: 'Reports',
            subtitle: 'Sales, payments and business analytics',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const ReportsPage(),
                ),
              );
            },
          ),

          const SizedBox(height: 18),

          // ====================================================
          // HARDWARE
          // ====================================================

          const _SectionTitle(
            title: 'Hardware',
          ),
          const SizedBox(height: 8),

          _MoreItem(
            icon: Icons.print_outlined,
            title: 'Printers',
            subtitle: 'Manage print agents and printers',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const PrintersPage(),
                ),
              );
            },
          ),

          const SizedBox(height: 18),

          // ====================================================
          // SETTINGS
          // ====================================================

          const _SectionTitle(
            title: 'Settings',
          ),
          const SizedBox(height: 8),

          _MoreItem(
            icon: Icons.settings_outlined,
            title: 'Settings',
            subtitle: 'Restaurant and application settings',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const SettingsPage(),
                ),
              );
            },
          ),

          _MoreItem(
            icon: Icons.info_outline_rounded,
            title: 'About Bombay',
            subtitle: 'App information and version',
            onTap: () {
              _showAbout(context);
            },
          ),

          const SizedBox(height: 20),

          // ====================================================
          // APP VERSION
          // ====================================================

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

  // ============================================================
  // COMING SOON
  // ============================================================

  static void _showComingSoon(
    BuildContext context,
    String feature,
  ) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          '$feature will be available soon.',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  // ============================================================
  // ABOUT
  // ============================================================

  static void _showAbout(BuildContext context) {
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
  }
}

// ================================================================
// SECTION TITLE
// ================================================================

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

// ================================================================
// MORE ITEM
// ================================================================

class _MoreItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _MoreItem({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(
        bottom: 10,
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: const Color(0xFFE2E8E4),
        ),
      ),
      child: ListTile(
        onTap: onTap,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 15,
          vertical: 5,
        ),
        leading: Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: const Color(0xFFEEF7F1),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            icon,
            color: AppTheme.primary,
            size: 20,
          ),
        ),
        title: Text(
          title,
          style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: Color(0xFF293830),
          ),
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(
            top: 3,
          ),
          child: Text(
            subtitle,
            style: const TextStyle(
              fontSize: 10,
              color: Color(0xFF8A9690),
            ),
          ),
        ),
        trailing: const Icon(
          Icons.chevron_right_rounded,
          color: Color(0xFF8A9690),
        ),
      ),
    );
  }
}