import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../theme/app_theme.dart';

class MainShell extends StatelessWidget {
  final Widget child;

  const MainShell({
    super.key,
    required this.child,
  });

  static const destinations = [
    _Destination(
      label: 'Home',
      icon: Icons.home_outlined,
      activeIcon: Icons.home,
      path: '/dashboard',
    ),
    _Destination(
      label: 'POS',
      icon: Icons.point_of_sale_outlined,
      activeIcon: Icons.point_of_sale,
      path: '/pos',
    ),
    _Destination(
      label: 'Orders',
      icon: Icons.receipt_long_outlined,
      activeIcon: Icons.receipt_long,
      path: '/orders',
    ),
    _Destination(
      label: 'Kitchen',
      icon: Icons.restaurant_outlined,
      activeIcon: Icons.restaurant,
      path: '/kitchen',
    ),
    _Destination(
      label: 'More',
      icon: Icons.grid_view_outlined,
      activeIcon: Icons.grid_view,
      path: '/more',
    ),
  ];

  int _selectedIndex(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;

    if (location.startsWith('/pos')) {
      return 1;
    }

    if (location.startsWith('/orders')) {
      return 2;
    }

    if (location.startsWith('/kitchen')) {
      return 3;
    }

    if (location.startsWith('/more')) {
      return 4;
    }

    return 0;
  }

  void _navigate(BuildContext context, int index) {
    final destination = destinations[index];

    if (GoRouterState.of(context).uri.path == destination.path) {
      return;
    }

    context.go(destination.path);
  }

  @override
  Widget build(BuildContext context) {
    final selectedIndex = _selectedIndex(context);

    return Scaffold(
      backgroundColor: AppTheme.background,

      body: child,

      bottomNavigationBar: _BottomNavigation(
        selectedIndex: selectedIndex,
        onSelected: (index) {
          _navigate(context, index);
        },
      ),
    );
  }
}

class _BottomNavigation extends StatelessWidget {
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  const _BottomNavigation({
    required this.selectedIndex,
    required this.onSelected,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(
          top: BorderSide(
            color: Color(0xFFE4EAE6),
            width: 1,
          ),
        ),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 68,
          child: Row(
            children: List.generate(
              MainShell.destinations.length,
              (index) {
                final destination =
                    MainShell.destinations[index];

                final selected =
                    selectedIndex == index;

                return Expanded(
                  child: _NavigationItem(
                    destination: destination,
                    selected: selected,
                    onTap: () {
                      onSelected(index);
                    },
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

class _NavigationItem extends StatelessWidget {
  final _Destination destination;
  final bool selected;
  final VoidCallback onTap;

  const _NavigationItem({
    required this.destination,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: SizedBox(
        height: 68,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              curve: Curves.easeOut,

              width: selected ? 44 : 34,
              height: 28,

              decoration: BoxDecoration(
                color: selected
                    ? const Color(0xFFEEF7F1)
                    : Colors.transparent,
                borderRadius: BorderRadius.circular(10),
              ),

              child: Icon(
                selected
                    ? destination.activeIcon
                    : destination.icon,
                size: 20,
                color: selected
                    ? AppTheme.primary
                    : const Color(0xFF8A9690),
              ),
            ),

            const SizedBox(height: 4),

            Text(
              destination.label,
              style: TextStyle(
                fontSize: 10,
                fontWeight: selected
                    ? FontWeight.w700
                    : FontWeight.w500,
                color: selected
                    ? AppTheme.primary
                    : const Color(0xFF8A9690),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Destination {
  final String label;
  final IconData icon;
  final IconData activeIcon;
  final String path;

  const _Destination({
    required this.label,
    required this.icon,
    required this.activeIcon,
    required this.path,
  });
}