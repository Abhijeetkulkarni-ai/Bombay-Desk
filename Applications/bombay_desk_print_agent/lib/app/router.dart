import 'package:go_router/go_router.dart';

import '../features/dashboard/dashboard_page.dart';
import '../features/onboarding/onboarding_page.dart';
import '../features/pairing/pairing_page.dart';

final GoRouter appRouter = GoRouter(
  initialLocation: '/',

  routes: [
    GoRoute(
      path: '/',
      name: 'onboarding',
      builder: (context, state) {
        return const OnboardingPage();
      },
    ),

    GoRoute(
      path: '/pairing',
      name: 'pairing',
      builder: (context, state) {
        return const PairingPage();
      },
    ),

    GoRoute(
      path: '/dashboard',
      name: 'dashboard',
      builder: (context, state) {
        return const DashboardPage();
      },
    ),
  ],
);