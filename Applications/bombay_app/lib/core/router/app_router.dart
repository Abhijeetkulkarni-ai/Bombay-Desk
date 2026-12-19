import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../auth/login_page.dart';
import '../../dashboard/dashboard_page.dart';
import '../../kitchen/kitchen_page.dart';
import '../../more/more_page.dart';
import '../../orders/orders_page.dart';
import '../../pos/pos_page.dart';
import '../../splash/splash_page.dart';
import '../navigation/main_shell.dart';
import '../config/branch_config.dart';

final GoRouter appRouter = GoRouter(
  initialLocation: '/splash',

  redirect: (context, state) {
    final session = Supabase.instance.client.auth.currentSession;

    final isLoggedIn = session != null;

    final location = state.uri.path;

    final isSplash = location == '/splash';
    final isLogin = location == '/login';

    // Let splash decide where to go.
    if (isSplash) {
      return null;
    }

    // Not logged in → login.
    if (!isLoggedIn && !isLogin) {
      return '/login';
    }

    // Already logged in → don't show login again.
    if (isLoggedIn && isLogin) {
      return '/dashboard';
    }

    return null;
  },

  routes: [
    // ============================================================
    // SPLASH
    // ============================================================

    GoRoute(
      path: '/splash',
      builder: (context, state) {
        return const SplashPage();
      },
    ),

    // ============================================================
    // LOGIN
    // ============================================================
    GoRoute(
      path: '/login',
      builder: (context, state) {
        return const LoginPage();
      },
    ),

    // ============================================================
    // MAIN APP
    // ============================================================
    ShellRoute(
      builder: (context, state, child) {
        return MainShell(child: child);
      },
      routes: [
        GoRoute(
          path: '/dashboard',
          builder: (context, state) {
            return const DashboardPage();
          },
        ),

        GoRoute(
          path: '/pos',
          builder: (context, state) {
            return PosPage(branchId: BranchConfig.branchId);
          },
        ),

        GoRoute(
          path: '/orders',
          builder: (context, state) {
            return const OrdersPage();
          },
        ),

        GoRoute(
          path: '/kitchen',
          builder: (context, state) {
            return const KitchenPage();
          },
        ),

        GoRoute(
          path: '/more',
          builder: (context, state) {
            return const MorePage();
          },
        ),
      ],
    ),
  ],
);
