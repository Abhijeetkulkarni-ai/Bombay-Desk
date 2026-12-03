import 'dart:async';

import 'package:flutter/material.dart';

import 'package:go_router/go_router.dart';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/api/api_client.dart';

import '../core/config/branch_config.dart';

import '../core/storage/device_storage.dart';

import '../core/theme/app_theme.dart';

import '../services/websocket_service.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  final DeviceStorage _storage = DeviceStorage();

  final WebSocketService _webSocket = WebSocketService();

  StreamSubscription<ConnectionStatus>? _statusSub;

  final ValueNotifier<ConnectionStatus> _status = ValueNotifier(
    ConnectionStatus.disconnected,
  );

  DashboardData? _dashboard;

  String? _error;

  bool _loading = true;

  bool _refreshing = false;

  @override
  void initState() {
    super.initState();

    _statusSub = _webSocket.status.listen((status) {
      debugPrint('🔌 Dashboard WebSocket status: $status');

      if (mounted) {
        _status.value = status;
      }
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadDashboard();

      _connectWebSocket();
    });
  }

  // ---------------------------------------------------------------------------*

  // DASHBOARD API*

  // ---------------------------------------------------------------------------*

  Future<void> _loadDashboard({bool refresh = false}) async {
    if (mounted) {
      setState(() {
        if (refresh) {
          _refreshing = true;
        } else {
          _loading = true;
        }

        _error = null;
      });
    }

    try {
      final session = Supabase.instance.client.auth.currentSession;

      if (session == null) {
        throw Exception('Your session has expired. Please sign in again.');
      }

      debugPrint('📊 Loading dashboard for branch: ${BranchConfig.branchId}');

      final response = await ApiClient.instance.get(
        '/dashboard?branch_id=${Uri.encodeComponent(BranchConfig.branchId)}',
      );

      final dashboard = DashboardData.fromJson(
        Map<String, dynamic>.from(response as Map),
      );

      debugPrint('✅ Dashboard API loaded successfully');

      if (!mounted) return;

      setState(() {
        _dashboard = dashboard;

        _loading = false;

        _refreshing = false;

        _error = null;
      });
    } catch (e, stackTrace) {
      debugPrint('❌ Dashboard API failed: $e');

      debugPrintStack(stackTrace: stackTrace);

      if (!mounted) return;

      setState(() {
        _loading = false;

        _refreshing = false;

        _error = e.toString();
      });
    }
  }

  // ---------------------------------------------------------------------------*

  // WEBSOCKET*

  // ---------------------------------------------------------------------------*

  Future<void> _connectWebSocket() async {
    try {
      final session = Supabase.instance.client.auth.currentSession;

      if (session == null) {
        debugPrint(
          '❌ Cannot connect POS WebSocket: '
          'Supabase session missing',
        );

        _status.value = ConnectionStatus.disconnected;

        return;
      }

      const websocketUrl = 'ws://192.168.1.5:4000/api/v1/ws/pos';

      debugPrint('');

      debugPrint('========== POS DASHBOARD WS ==========');

      debugPrint('WS URL: $websocketUrl');

      debugPrint('Branch ID: ${BranchConfig.branchId}');

      debugPrint('Supabase Session: FOUND');

      debugPrint('======================================');

      await _webSocket.connect(
        websocketUrl: websocketUrl,

        branchId: BranchConfig.branchId,
      );

      debugPrint('✅ POS WebSocket connect() completed');
    } catch (e, stackTrace) {
      debugPrint('❌ POS WebSocket connection failed: $e');

      debugPrintStack(stackTrace: stackTrace);

      if (mounted) {
        _status.value = ConnectionStatus.disconnected;
      }
    }
  }

  // ---------------------------------------------------------------------------*

  // DISPOSE*

  // ---------------------------------------------------------------------------*

  @override
  void dispose() {
    _statusSub?.cancel();

    _webSocket.dispose();

    _status.dispose();

    super.dispose();
  }

  // ---------------------------------------------------------------------------*

  // BUILD*

  // ---------------------------------------------------------------------------*

  @override
  Widget build(BuildContext context) {
    if (_loading && _dashboard == null) {
      return const _Loading();
    }

    if (_dashboard == null) {
      return _Error(
        message: _error ?? 'Unable to load dashboard.',

        onRetry: _loadDashboard,
      );
    }

    return Scaffold(
      backgroundColor: _Colors.background,

      body: LayoutBuilder(
        builder: (context, constraints) {
          final landscape = constraints.maxWidth > constraints.maxHeight;

          final tablet = constraints.maxWidth >= 600;

          if (landscape) {
            return _Landscape(
              dashboard: _dashboard!,

              status: _status,

              refreshing: _refreshing,

              onRefresh: () => _loadDashboard(refresh: true),

              error: _error,
            );
          }

          if (tablet) {
            return _Tablet(
              dashboard: _dashboard!,

              status: _status,

              refreshing: _refreshing,

              onRefresh: () => _loadDashboard(refresh: true),

              error: _error,
            );
          }

          return _Mobile(
            dashboard: _dashboard!,

            status: _status,

            refreshing: _refreshing,

            onRefresh: () => _loadDashboard(refresh: true),

            error: _error,
          );
        },
      ),
    );
  }
}

// =============================================================================*

// MOBILE*

// =============================================================================*

class _Mobile extends StatelessWidget {
  final DashboardData dashboard;

  final ValueNotifier<ConnectionStatus> status;

  final bool refreshing;

  final Future<void> Function() onRefresh;

  final String? error;

  const _Mobile({
    required this.dashboard,

    required this.status,

    required this.refreshing,

    required this.onRefresh,

    required this.error,
  });

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: onRefresh,

      color: AppTheme.primary,

      backgroundColor: Colors.white,

      displacement: 55,

      strokeWidth: 2.5,

      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),

        padding: const EdgeInsets.only(bottom: 30),

        children: [
          _Header(dashboard: dashboard, status: status),

          Padding(
            padding: const EdgeInsets.all(16),

            child: Column(
              children: [
                _Sales(dashboard: dashboard),

                const SizedBox(height: 14),

                _Snapshot(dashboard: dashboard),

                const SizedBox(height: 24),

                _Section(
                  title: 'Restaurant activity',

                  subtitle: 'Latest orders from your branch',

                  action: 'View all',

                  onTap: () => context.go('/orders'),
                ),

                const SizedBox(height: 10),

                _Activity(dashboard: dashboard),

                const SizedBox(height: 24),

                _Section(
                  title: 'Table overview',

                  subtitle: 'Live floor occupancy',

                  action: 'View tables',

                  onTap: () => context.go('/tables'),
                ),

                const SizedBox(height: 10),

                _Tables(dashboard: dashboard),

                const SizedBox(height: 24),

                const _Section(
                  title: 'Quick actions',

                  subtitle: 'Daily workflow',
                ),

                const SizedBox(height: 10),

                const _QuickActions(),

                if (error != null) ...[
                  const SizedBox(height: 20),

                  _InlineError(message: error!, onRetry: onRefresh),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// TABLET*

// =============================================================================*

class _Tablet extends StatelessWidget {
  final DashboardData dashboard;

  final ValueNotifier<ConnectionStatus> status;

  final bool refreshing;

  final Future<void> Function() onRefresh;

  final String? error;

  const _Tablet({
    required this.dashboard,

    required this.status,

    required this.refreshing,

    required this.onRefresh,

    required this.error,
  });

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: onRefresh,

      color: AppTheme.primary,

      backgroundColor: Colors.white,

      displacement: 55,

      strokeWidth: 2.5,

      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),

        padding: const EdgeInsets.only(bottom: 30),

        children: [
          _Header(dashboard: dashboard, status: status),

          Padding(
            padding: const EdgeInsets.fromLTRB(22, 8, 22, 30),

            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Expanded(flex: 6, child: _Sales(dashboard: dashboard)),

                    const SizedBox(width: 14),

                    Expanded(flex: 4, child: _Snapshot(dashboard: dashboard)),
                  ],
                ),

                const SizedBox(height: 24),

                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Expanded(
                      child: _Panel(
                        title: 'Restaurant activity',

                        subtitle: 'Latest orders',

                        action: 'View all',

                        onTap: () => context.go('/orders'),

                        child: _Activity(dashboard: dashboard),
                      ),
                    ),

                    const SizedBox(width: 16),

                    Expanded(
                      child: _Panel(
                        title: 'Table overview',

                        subtitle: 'Live occupancy',

                        action: 'View tables',

                        onTap: () => context.go('/tables'),

                        child: _Tables(dashboard: dashboard),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 24),

                const _Section(
                  title: 'Quick actions',

                  subtitle: 'Daily workflow',
                ),

                const SizedBox(height: 10),

                const _QuickActionsLandscape(),

                if (error != null) ...[
                  const SizedBox(height: 20),

                  _InlineError(message: error!, onRetry: onRefresh),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// LANDSCAPE*

// =============================================================================*

class _Landscape extends StatelessWidget {
  final DashboardData dashboard;

  final ValueNotifier<ConnectionStatus> status;

  final bool refreshing;

  final Future<void> Function() onRefresh;

  final String? error;

  const _Landscape({
    required this.dashboard,

    required this.status,

    required this.refreshing,

    required this.onRefresh,

    required this.error,
  });

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: onRefresh,

      color: AppTheme.primary,

      backgroundColor: Colors.white,

      displacement: 55,

      strokeWidth: 2.5,

      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),

        padding: const EdgeInsets.only(bottom: 30),

        children: [
          _Header(dashboard: dashboard, status: status),

          Padding(
            padding: const EdgeInsets.fromLTRB(24, 8, 24, 30),

            child: Column(
              children: [
                // IMPORTANT:*

                // Fixed height prevents Expanded from*

                // receiving infinite vertical constraints.*
                SizedBox(
                  height: 174,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        flex: 6,
                        child: _Sales(dashboard: dashboard, compact: true),
                      ),
                      const SizedBox(width: 16),
                      Expanded(flex: 4, child: _Kpis(dashboard: dashboard)),
                    ],
                  ),
                ),

                const SizedBox(height: 22),

                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Expanded(
                      flex: 6,

                      child: _Panel(
                        title: 'Restaurant activity',

                        subtitle: 'Latest orders',

                        action: 'View all',

                        onTap: () => context.go('/orders'),

                        child: _Activity(dashboard: dashboard),
                      ),
                    ),

                    const SizedBox(width: 16),

                    Expanded(
                      flex: 4,

                      child: _Panel(
                        title: 'Table overview',

                        subtitle: 'Live occupancy',

                        action: 'View tables',

                        onTap: () => context.go('/tables'),

                        child: _Tables(dashboard: dashboard),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 22),

                const _Section(
                  title: 'Quick actions',

                  subtitle: 'Daily workflow',
                ),

                const SizedBox(height: 10),

                const _QuickActionsLandscape(),

                if (error != null) ...[
                  const SizedBox(height: 20),

                  _InlineError(message: error!, onRetry: onRefresh),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// HEADER*

// =============================================================================*

class _Header extends StatelessWidget {
  final DashboardData dashboard;

  final ValueNotifier<ConnectionStatus> status;

  const _Header({required this.dashboard, required this.status});

  @override
  Widget build(BuildContext context) {
    final user = Supabase.instance.client.auth.currentUser;

    String firstName = 'Admin';

    if (user != null) {
      final metadata = user.userMetadata ?? {};

      final rawName =
          metadata['first_name'] ??
          metadata['firstName'] ??
          metadata['full_name'] ??
          metadata['fullName'] ??
          metadata['name'];

      if (rawName != null && rawName.toString().trim().isNotEmpty) {
        firstName = rawName.toString().trim().split(RegExp(r'\s+')).first;
      }
    }

    return SafeArea(
      bottom: false,

      child: SizedBox(
        height: 86,

        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 14),

          child: Row(
            children: [
              // ---------------------------------------------------------------*

              // BOMBAY DESK LOGO*

              // ---------------------------------------------------------------*
              Container(
                width: 44,

                height: 44,

                decoration: BoxDecoration(
                  color: Colors.white,

                  borderRadius: BorderRadius.circular(12),

                  border: Border.all(color: const Color(0xFFE5E7EB)),
                ),

                clipBehavior: Clip.antiAlias,

                child: Center(
                  child: Image.asset(
                    'assets/splash/bombay_desk_logo.png',

                    width: 26,

                    height: 26,

                    fit: BoxFit.contain,
                  ),
                ),
              ),

              const SizedBox(width: 12),

              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,

                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Text(
                      _greeting(),

                      style: const TextStyle(
                        fontSize: 10,

                        color: _Colors.muted,
                      ),
                    ),

                    Text(
                      firstName,

                      maxLines: 1,

                      overflow: TextOverflow.ellipsis,

                      style: const TextStyle(
                        fontSize: 20,

                        fontWeight: FontWeight.w800,

                        color: _Colors.ink,
                      ),
                    ),

                    // ---------------------------------------------------------*

                    // BRANCH + DYNAMIC CONNECTION DOT*

                    // ---------------------------------------------------------*
                    ValueListenableBuilder<ConnectionStatus>(
                      valueListenable: status,

                      builder: (_, connectionStatus, __) {
                        final connected =
                            connectionStatus == ConnectionStatus.connected;

                        final connecting =
                            connectionStatus == ConnectionStatus.connecting;

                        final color = connected
                            ? _Colors.green
                            : connecting
                            ? _Colors.orange
                            : _Colors.muted;

                        return Row(
                          children: [
                            Icon(Icons.circle, size: 6, color: color),

                            const SizedBox(width: 5),

                            Flexible(
                              child: Text(
                                dashboard.branchName,

                                maxLines: 1,

                                overflow: TextOverflow.ellipsis,

                                style: const TextStyle(
                                  fontSize: 9,

                                  color: _Colors.muted,
                                ),
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              ValueListenableBuilder<ConnectionStatus>(
                valueListenable: status,

                builder: (_, value, __) {
                  return _Status(status: value);
                },
              ),

              const SizedBox(width: 8),
            ],
          ),
        ),
      ),
    );
  }

  String _greeting() {
    final hour = DateTime.now().hour;

    if (hour < 12) {
      return 'Good morning 👋';
    }

    if (hour < 17) {
      return 'Good afternoon 👋';
    }

    return 'Good evening 👋';
  }
}

// =============================================================================*

// STATUS*

// =============================================================================*

class _Status extends StatelessWidget {
  final ConnectionStatus status;

  const _Status({required this.status});

  @override
  Widget build(BuildContext context) {
    final connected = status == ConnectionStatus.connected;

    final connecting = status == ConnectionStatus.connecting;

    final color = connected
        ? _Colors.green
        : connecting
        ? _Colors.orange
        : _Colors.muted;

    final background = connected
        ? _Colors.softGreen
        : connecting
        ? _Colors.softOrange
        : const Color(0xFFF1F1F3);

    final text = connected
        ? 'LIVE'
        : connecting
        ? 'CONNECTING'
        : 'OFFLINE';

    return AnimatedContainer(
      duration: const Duration(milliseconds: 250),

      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),

      decoration: BoxDecoration(
        color: background,

        borderRadius: BorderRadius.circular(20),
      ),

      child: Row(
        mainAxisSize: MainAxisSize.min,

        children: [
          Icon(Icons.circle, size: 7, color: color),

          const SizedBox(width: 5),

          Text(
            text,

            style: TextStyle(
              fontSize: 8,

              fontWeight: FontWeight.w800,

              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// SALES*

// =============================================================================*

class _Sales extends StatelessWidget {
  final DashboardData dashboard;
  final bool compact;

  const _Sales({required this.dashboard, this.compact = false});

  @override
  Widget build(BuildContext context) {
    final padding = compact ? 14.0 : 20.0;
    final salesSize = compact ? 30.0 : 40.0;
    final radius = compact ? 20.0 : 26.0;

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(padding),
      decoration: BoxDecoration(
        color: AppTheme.primary,
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.max,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  "TODAY'S PERFORMANCE",
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 9,
                    letterSpacing: 1.2,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFFD9D0FF),
                  ),
                ),
              ),
              const SizedBox(width: 6),
              const _LiveBadge(compact: true),
            ],
          ),
          SizedBox(height: compact ? 5 : 10),
          Text(
            dashboard.branchName,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: compact ? 10 : 12,
              color: Colors.white,
              fontWeight: FontWeight.w600,
            ),
          ),
          SizedBox(height: compact ? 5 : 17),
          Text(
            _currency(dashboard.sales),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: salesSize,
              height: .9,
              fontWeight: FontWeight.w800,
              color: Colors.white,
            ),
          ),
          SizedBox(height: compact ? 2 : 5),
          const Text(
            'Total sales today',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 9, color: Color(0xFFD9D0FF)),
          ),
          SizedBox(height: compact ? 7 : 18),
          SizedBox(
            height: compact ? 50 : 75,
            child: Row(
              children: [
                Expanded(
                  child: _MiniStat(
                    compact: compact,
                    icon: Icons.shopping_bag_outlined,
                    title: 'Orders',
                    value: dashboard.orders.toString(),
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: _MiniStat(
                    compact: compact,
                    icon: Icons.receipt_long_outlined,
                    title: 'Avg. order',
                    value: _currency(dashboard.averageOrder),
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: _MiniStat(
                    compact: compact,
                    icon: Icons.table_restaurant_outlined,
                    title: 'Occupied',
                    value: dashboard.tableOccupied.toString(),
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

class _LiveBadge extends StatelessWidget {
  final bool compact;

  const _LiveBadge({this.compact = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 7 : 10,
        vertical: compact ? 5 : 7,
      ),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: .12),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.circle, size: 6, color: Color(0xFF7BE3A8)),
          const SizedBox(width: 4),
          Text(
            'LIVE',
            style: TextStyle(
              fontSize: compact ? 8 : 9,
              fontWeight: FontWeight.w800,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniStat extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final bool compact;

  const _MiniStat({
    required this.icon,
    required this.title,
    required this.value,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    if (compact) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: .1),
          borderRadius: BorderRadius.circular(11),
        ),
        child: Row(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: .08),
                borderRadius: BorderRadius.circular(7),
              ),
              child: Icon(icon, size: 12, color: const Color(0xFFD9D0FF)),
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    value,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11,
                      height: 1.0,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 7,
                      height: 1.0,
                      color: Color(0xFFD9D0FF),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: .1),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: const Color(0xFFD9D0FF)),
          const SizedBox(height: 7),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 8, color: Color(0xFFD9D0FF)),
          ),
        ],
      ),
    );
  }
}

class _Snapshot extends StatelessWidget {
  final DashboardData dashboard;

  const _Snapshot({required this.dashboard});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _SnapshotCard(
            title: 'Available',

            value: dashboard.tableAvailable,

            icon: Icons.check_circle_outline,

            color: _Colors.green,

            background: _Colors.softGreen,
          ),
        ),

        const SizedBox(width: 9),

        Expanded(
          child: _SnapshotCard(
            title: 'Reserved',

            value: dashboard.tableReserved,

            icon: Icons.event_available_outlined,

            color: AppTheme.primary,

            background: _Colors.softViolet,
          ),
        ),

        const SizedBox(width: 9),

        Expanded(
          child: _SnapshotCard(
            title: 'Cleaning',

            value: dashboard.tableCleaning,

            icon: Icons.cleaning_services_outlined,

            color: _Colors.orange,

            background: _Colors.softOrange,
          ),
        ),
      ],
    );
  }
}

class _SnapshotCard extends StatelessWidget {
  final String title;

  final int value;

  final IconData icon;

  final Color color;

  final Color background;

  const _SnapshotCard({
    required this.title,

    required this.value,

    required this.icon,

    required this.color,

    required this.background,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),

      decoration: _cardDecoration(),

      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,

        children: [
          Container(
            width: 31,

            height: 31,

            decoration: BoxDecoration(
              color: background,

              borderRadius: BorderRadius.circular(10),
            ),

            child: Icon(icon, size: 16, color: color),
          ),

          const SizedBox(height: 10),

          Text(
            value.toString(),

            style: const TextStyle(
              fontSize: 20,

              fontWeight: FontWeight.w800,

              color: _Colors.ink,
            ),
          ),

          const SizedBox(height: 3),

          Text(
            title,

            style: const TextStyle(fontSize: 9, color: _Colors.muted),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// KPIS*

// =============================================================================*

class _Kpis extends StatelessWidget {
  final DashboardData dashboard;

  const _Kpis({required this.dashboard});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: Row(
            children: [
              Expanded(
                child: _Kpi(
                  title: 'Orders',

                  value: dashboard.orders.toString(),

                  icon: Icons.receipt_long_rounded,

                  color: AppTheme.primary,

                  background: _Colors.softViolet,
                ),
              ),

              const SizedBox(width: 12),

              Expanded(
                child: _Kpi(
                  title: 'Avg. order',

                  value: _currency(dashboard.averageOrder),

                  icon: Icons.payments_outlined,

                  color: _Colors.green,

                  background: _Colors.softGreen,
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 12),

        Expanded(
          child: Row(
            children: [
              Expanded(
                child: _Kpi(
                  title: 'Occupied',

                  value: dashboard.tableOccupied.toString(),

                  icon: Icons.table_restaurant_outlined,

                  color: _Colors.orange,

                  background: _Colors.softOrange,
                ),
              ),

              const SizedBox(width: 12),

              Expanded(
                child: _Kpi(
                  title: 'Tables',

                  value: '${dashboard.tableAvailable}/${dashboard.tableTotal}',

                  icon: Icons.table_bar_outlined,

                  color: const Color(0xFF4169A1),

                  background: const Color(0xFFEAF1FF),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Kpi extends StatelessWidget {
  final String title;

  final String value;

  final IconData icon;

  final Color color;

  final Color background;

  const _Kpi({
    required this.title,

    required this.value,

    required this.icon,

    required this.color,

    required this.background,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),

      decoration: _cardDecoration(),

      child: Row(
        children: [
          Container(
            width: 42,

            height: 42,

            decoration: BoxDecoration(
              color: background,

              borderRadius: BorderRadius.circular(13),
            ),

            child: Icon(icon, size: 19, color: color),
          ),

          const SizedBox(width: 10),

          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,

              crossAxisAlignment: CrossAxisAlignment.start,

              children: [
                Text(
                  value,

                  maxLines: 1,

                  overflow: TextOverflow.ellipsis,

                  style: const TextStyle(
                    fontSize: 19,

                    fontWeight: FontWeight.w800,

                    color: _Colors.ink,
                  ),
                ),

                Text(
                  title,

                  maxLines: 1,

                  overflow: TextOverflow.ellipsis,

                  style: const TextStyle(fontSize: 9, color: _Colors.muted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// SECTION*

// =============================================================================*

class _Section extends StatelessWidget {
  final String title;

  final String? subtitle;

  final String? action;

  final VoidCallback? onTap;

  const _Section({required this.title, this.subtitle, this.action, this.onTap});

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,

      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,

            children: [
              Text(
                title,

                style: const TextStyle(
                  fontSize: 18,

                  fontWeight: FontWeight.w800,

                  color: _Colors.ink,
                ),
              ),

              if (subtitle != null)
                Text(
                  subtitle!,

                  style: const TextStyle(fontSize: 10, color: _Colors.muted),
                ),
            ],
          ),
        ),

        if (action != null)
          GestureDetector(
            onTap: onTap,

            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),

              decoration: BoxDecoration(
                color: _Colors.softViolet,

                borderRadius: BorderRadius.circular(20),
              ),

              child: Text(
                action!,

                style: const TextStyle(
                  fontSize: 9,

                  fontWeight: FontWeight.w800,

                  color: AppTheme.primary,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

// =============================================================================*

// PANEL*

// =============================================================================*

class _Panel extends StatelessWidget {
  final String title;

  final String subtitle;

  final String? action;

  final VoidCallback? onTap;

  final Widget child;

  const _Panel({
    required this.title,

    required this.subtitle,

    required this.child,

    this.action,

    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,

      children: [
        _Section(
          title: title,

          subtitle: subtitle,

          action: action,

          onTap: onTap,
        ),

        const SizedBox(height: 10),

        child,
      ],
    );
  }
}

// =============================================================================*

// ACTIVITY*

// =============================================================================*

class _Activity extends StatelessWidget {
  final DashboardData dashboard;

  const _Activity({required this.dashboard});

  @override
  Widget build(BuildContext context) {
    if (dashboard.recentOrders.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(25),

        decoration: _cardDecoration(),

        child: const Column(
          children: [
            Icon(Icons.receipt_long_outlined, size: 32, color: _Colors.muted),

            SizedBox(height: 8),

            Text(
              'No recent orders',

              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
            ),

            SizedBox(height: 4),

            Text(
              'New orders will appear here.',

              style: TextStyle(fontSize: 10, color: _Colors.muted),
            ),
          ],
        ),
      );
    }

    final orders = dashboard.recentOrders.take(4).toList();

    return Container(
      decoration: _cardDecoration(),

      child: Column(
        children: List.generate(
          orders.length,

          (index) => Column(
            children: [
              _OrderRow(order: orders[index]),

              if (index != orders.length - 1)
                const Divider(
                  height: 1,

                  indent: 16,

                  endIndent: 16,

                  color: _Colors.border,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _OrderRow extends StatelessWidget {
  final DashboardOrder order;

  const _OrderRow({required this.order});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(14),

      child: Row(
        children: [
          Container(
            width: 43,

            height: 43,

            decoration: BoxDecoration(
              color: _Colors.softViolet,

              borderRadius: BorderRadius.circular(13),
            ),

            child: const Icon(
              Icons.receipt_long_rounded,

              size: 18,

              color: AppTheme.primary,
            ),
          ),

          const SizedBox(width: 11),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,

              children: [
                Text(
                  order.number,

                  style: const TextStyle(
                    fontSize: 13,

                    fontWeight: FontWeight.w800,
                  ),
                ),

                const SizedBox(height: 4),

                Text(
                  order.table,

                  maxLines: 1,

                  overflow: TextOverflow.ellipsis,

                  style: const TextStyle(fontSize: 9, color: _Colors.muted),
                ),
              ],
            ),
          ),

          Text(
            _currency(order.amount),

            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
          ),

          const SizedBox(width: 8),

          _StatusChip(status: order.status),
        ],
      ),
    );
  }
}

// =============================================================================*

// STATUS CHIP*

// =============================================================================*

class _StatusChip extends StatelessWidget {
  final String status;

  const _StatusChip({required this.status});

  @override
  Widget build(BuildContext context) {
    final value = status.toLowerCase();

    final completed = value.contains('paid') || value.contains('complete');

    final preparing =
        value.contains('pending') ||
        value.contains('preparing') ||
        value.contains('progress');

    final color = completed
        ? _Colors.green
        : preparing
        ? _Colors.orange
        : _Colors.muted;

    final background = completed
        ? _Colors.softGreen
        : preparing
        ? _Colors.softOrange
        : const Color(0xFFF1F1F3);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),

      decoration: BoxDecoration(
        color: background,

        borderRadius: BorderRadius.circular(20),
      ),

      child: Text(
        status,

        style: TextStyle(
          fontSize: 8,

          fontWeight: FontWeight.w800,

          color: color,
        ),
      ),
    );
  }
}

// =============================================================================*

// TABLES*

// =============================================================================*

class _Tables extends StatelessWidget {
  final DashboardData dashboard;

  const _Tables({required this.dashboard});

  @override
  Widget build(BuildContext context) {
    final total = dashboard.tableTotal;

    final occupied = dashboard.tableOccupied;

    final percentage = total == 0 ? 0.0 : occupied / total;

    return Container(
      padding: const EdgeInsets.all(17),

      decoration: _cardDecoration(),

      child: Column(
        children: [
          Row(
            children: [
              Container(
                width: 45,

                height: 45,

                decoration: BoxDecoration(
                  color: _Colors.softViolet,

                  borderRadius: BorderRadius.circular(14),
                ),

                child: const Icon(
                  Icons.table_restaurant_rounded,

                  color: AppTheme.primary,
                ),
              ),

              const SizedBox(width: 11),

              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Text(
                      'Floor occupancy',

                      style: TextStyle(
                        fontSize: 13,

                        fontWeight: FontWeight.w800,
                      ),
                    ),

                    SizedBox(height: 3),

                    Text(
                      'Current table status',

                      style: TextStyle(fontSize: 10, color: _Colors.muted),
                    ),
                  ],
                ),
              ),

              Text(
                '${(percentage * 100).toStringAsFixed(0)}%',

                style: const TextStyle(
                  fontSize: 21,

                  fontWeight: FontWeight.w800,

                  color: AppTheme.primary,
                ),
              ),
            ],
          ),

          const SizedBox(height: 18),

          ClipRRect(
            borderRadius: BorderRadius.circular(20),

            child: LinearProgressIndicator(
              minHeight: 9,

              value: percentage.clamp(0, 1),

              backgroundColor: const Color(0xFFEDEDF0),

              valueColor: const AlwaysStoppedAnimation(AppTheme.primary),
            ),
          ),

          const SizedBox(height: 15),

          Row(
            children: [
              _Legend('Available', dashboard.tableAvailable, _Colors.green),

              _Legend('Occupied', dashboard.tableOccupied, AppTheme.primary),

              _Legend('Reserved', dashboard.tableReserved, _Colors.orange),

              _Legend('Total', dashboard.tableTotal, _Colors.muted),
            ],
          ),
        ],
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  final String label;

  final int value;

  final Color color;

  const _Legend(this.label, this.value, this.color);

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,

        children: [
          Row(
            children: [
              Container(
                width: 5,

                height: 5,

                decoration: BoxDecoration(color: color, shape: BoxShape.circle),
              ),

              const SizedBox(width: 5),

              Text(
                value.toString(),

                style: const TextStyle(
                  fontSize: 15,

                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),

          Text(
            label,

            style: const TextStyle(fontSize: 8, color: _Colors.muted),
          ),
        ],
      ),
    );
  }
}

// =============================================================================*

// QUICK ACTIONS*

// =============================================================================*

class _QuickActions extends StatelessWidget {
  const _QuickActions();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(height: 102, child: _ActionList());
  }
}

class _ActionList extends StatelessWidget {
  const _ActionList();

  @override
  Widget build(BuildContext context) {
    return ListView(
      scrollDirection: Axis.horizontal,

      physics: const BouncingScrollPhysics(),

      children: [
        _ActionCard(
          title: 'New order',

          subtitle: 'Open POS',

          icon: Icons.add_shopping_cart_rounded,

          accent: AppTheme.primary,

          background: _Colors.softViolet,

          onTap: () => context.go('/pos'),
        ),

        _ActionCard(
          title: 'Orders',

          subtitle: 'Manage sales',

          icon: Icons.receipt_long_rounded,

          accent: _Colors.green,

          background: _Colors.softGreen,

          onTap: () => context.go('/orders'),
        ),

        _ActionCard(
          title: 'Kitchen',

          subtitle: 'Live KOT',

          icon: Icons.restaurant_rounded,

          accent: _Colors.orange,

          background: _Colors.softOrange,

          onTap: () => context.go('/kitchen'),
        ),

        _ActionCard(
          title: 'Tables',

          subtitle: 'Floor plan',

          icon: Icons.table_restaurant_rounded,

          accent: const Color(0xFF4169A1),

          background: const Color(0xFFEAF1FF),

          onTap: () => context.go('/tables'),
        ),
      ],
    );
  }
}

// =============================================================================*

// LANDSCAPE QUICK ACTIONS*

// =============================================================================*

class _QuickActionsLandscape extends StatelessWidget {
  const _QuickActionsLandscape();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(height: 92, child: _LandscapeActions());
  }
}

class _LandscapeActions extends StatelessWidget {
  const _LandscapeActions();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _ActionCard(
            title: 'New order',

            subtitle: 'Open POS',

            icon: Icons.add_shopping_cart_rounded,

            accent: AppTheme.primary,

            background: _Colors.softViolet,

            onTap: () => context.go('/pos'),
          ),
        ),

        const SizedBox(width: 12),

        Expanded(
          child: _ActionCard(
            title: 'Orders',

            subtitle: 'Manage sales',

            icon: Icons.receipt_long_rounded,

            accent: _Colors.green,

            background: _Colors.softGreen,

            onTap: () => context.go('/orders'),
          ),
        ),

        const SizedBox(width: 12),

        Expanded(
          child: _ActionCard(
            title: 'Kitchen',

            subtitle: 'Live KOT',

            icon: Icons.restaurant_rounded,

            accent: _Colors.orange,

            background: _Colors.softOrange,

            onTap: () => context.go('/kitchen'),
          ),
        ),

        const SizedBox(width: 12),

        Expanded(
          child: _ActionCard(
            title: 'Tables',

            subtitle: 'Floor plan',

            icon: Icons.table_restaurant_rounded,

            accent: const Color(0xFF4169A1),

            background: const Color(0xFFEAF1FF),

            onTap: () => context.go('/tables'),
          ),
        ),
      ],
    );
  }
}

// =============================================================================*

// ACTION CARD*

// =============================================================================*

class _ActionCard extends StatelessWidget {
  final String title;

  final String subtitle;

  final IconData icon;

  final Color accent;

  final Color background;

  final VoidCallback onTap;

  const _ActionCard({
    required this.title,

    required this.subtitle,

    required this.icon,

    required this.accent,

    required this.background,

    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 132,

      margin: const EdgeInsets.only(right: 10),

      child: Material(
        color: Colors.white,

        borderRadius: BorderRadius.circular(19),

        child: InkWell(
          onTap: onTap,

          borderRadius: BorderRadius.circular(19),

          child: Container(
            padding: const EdgeInsets.all(12),

            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(19),

              border: Border.all(color: _Colors.border),
            ),

            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,

              children: [
                Container(
                  width: 35,

                  height: 35,

                  decoration: BoxDecoration(
                    color: background,

                    borderRadius: BorderRadius.circular(11),
                  ),

                  child: Icon(icon, size: 17, color: accent),
                ),

                const Spacer(),

                Text(
                  title,

                  style: const TextStyle(
                    fontSize: 10,

                    fontWeight: FontWeight.w800,
                  ),
                ),

                Text(
                  subtitle,

                  style: const TextStyle(fontSize: 8, color: _Colors.muted),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// =============================================================================*

// INLINE ERROR*

// =============================================================================*

class _InlineError extends StatelessWidget {
  final String message;

  final VoidCallback onRetry;

  const _InlineError({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),

      decoration: BoxDecoration(
        color: _Colors.softRed,

        borderRadius: BorderRadius.circular(16),
      ),

      child: Row(
        children: [
          const Icon(Icons.error_outline_rounded, color: _Colors.red),

          const SizedBox(width: 10),

          Expanded(
            child: Text(
              message,

              maxLines: 2,

              overflow: TextOverflow.ellipsis,

              style: const TextStyle(fontSize: 10, color: Color(0xFF8A3E48)),
            ),
          ),

          TextButton(onPressed: onRetry, child: const Text('Retry')),
        ],
      ),
    );
  }
}

// =============================================================================*

// LOADING*

// =============================================================================*

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: _Colors.background,

      body: Center(child: CircularProgressIndicator(color: AppTheme.primary)),
    );
  }
}

// =============================================================================*

// ERROR*

// =============================================================================*

class _Error extends StatelessWidget {
  final String message;

  final VoidCallback onRetry;

  const _Error({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _Colors.background,

      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),

          child: Container(
            padding: const EdgeInsets.all(24),

            decoration: _cardDecoration(),

            child: Column(
              mainAxisSize: MainAxisSize.min,

              children: [
                const Icon(
                  Icons.cloud_off_rounded,

                  size: 40,

                  color: AppTheme.primary,
                ),

                const SizedBox(height: 15),

                const Text(
                  'Unable to load dashboard',

                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),

                const SizedBox(height: 8),

                Text(
                  message,

                  textAlign: TextAlign.center,

                  style: const TextStyle(fontSize: 11, color: _Colors.muted),
                ),

                const SizedBox(height: 16),

                FilledButton(
                  onPressed: onRetry,

                  child: const Text('Try again'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// =============================================================================*

// DATA*

// =============================================================================*

class DashboardData {
  final String restaurantName;

  final String branchName;

  final double sales;

  final int orders;

  final double averageOrder;

  final double tableOccupancy;

  final int tableTotal;

  final int tableAvailable;

  final int tableOccupied;

  final int tableReserved;

  final int tableCleaning;

  final List<DashboardOrder> recentOrders;

  const DashboardData({
    required this.restaurantName,

    required this.branchName,

    required this.sales,

    required this.orders,

    required this.averageOrder,

    required this.tableOccupancy,

    required this.tableTotal,

    required this.tableAvailable,

    required this.tableOccupied,

    required this.tableReserved,

    required this.tableCleaning,

    required this.recentOrders,
  });

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    final data = json['data'] is Map
        ? Map<String, dynamic>.from(json['data'])
        : json;

    final restaurant = data['restaurant'] is Map
        ? Map<String, dynamic>.from(data['restaurant'])
        : <String, dynamic>{};

    final branch = data['branch'] is Map
        ? Map<String, dynamic>.from(data['branch'])
        : <String, dynamic>{};

    final stats = data['stats'] is Map
        ? Map<String, dynamic>.from(data['stats'])
        : <String, dynamic>{};

    final tables = data['tables'] is Map
        ? Map<String, dynamic>.from(data['tables'])
        : <String, dynamic>{};

    final rawOrders = data['recent_orders'] ?? data['recentOrders'] ?? [];

    return DashboardData(
      restaurantName: restaurant['name']?.toString() ?? 'Your Restaurant',

      branchName: branch['name']?.toString() ?? 'Main Branch',

      sales: _double(stats['sales']),

      orders: _int(stats['orders']),

      averageOrder: _double(stats['averageOrder'] ?? stats['average_order']),

      tableOccupancy: _double(
        stats['tableOccupancy'] ?? stats['table_occupancy'],
      ),

      tableTotal: _int(tables['total']),

      tableAvailable: _int(tables['available']),

      tableOccupied: _int(tables['occupied']),

      tableReserved: _int(tables['reserved']),

      tableCleaning: _int(tables['cleaning']),

      recentOrders: rawOrders is List
          ? rawOrders
                .whereType<Map>()
                .map(
                  (item) =>
                      DashboardOrder.fromJson(Map<String, dynamic>.from(item)),
                )
                .toList()
          : [],
    );
  }

  static double _double(dynamic value) {
    if (value is num) {
      return value.toDouble();
    }

    return double.tryParse(value?.toString() ?? '') ?? 0;
  }

  static int _int(dynamic value) {
    if (value is num) {
      return value.toInt();
    }

    return int.tryParse(value?.toString() ?? '') ?? 0;
  }
}

// =============================================================================*

// ORDER*

// =============================================================================*

class DashboardOrder {
  final String number;

  final String table;

  final double amount;

  final String status;

  const DashboardOrder({
    required this.number,

    required this.table,

    required this.amount,

    required this.status,
  });

  factory DashboardOrder.fromJson(Map<String, dynamic> json) {
    return DashboardOrder(
      number:
          json['order_number']?.toString() ??
          json['orderNumber']?.toString() ??
          json['number']?.toString() ??
          '#----',

      table:
          json['table_name']?.toString() ??
          json['tableName']?.toString() ??
          json['table']?.toString() ??
          'Table',

      amount: _double(json['total'] ?? json['amount'] ?? json['grand_total']),

      status: json['status']?.toString() ?? 'Pending',
    );
  }

  static double _double(dynamic value) {
    if (value is num) {
      return value.toDouble();
    }

    return double.tryParse(value?.toString() ?? '') ?? 0;
  }
}

// =============================================================================*

// HELPERS*

// =============================================================================*

BoxDecoration _cardDecoration() {
  return BoxDecoration(
    color: Colors.white,

    borderRadius: BorderRadius.circular(20),

    border: Border.all(color: _Colors.border),
  );
}

String _currency(double value) {
  return '₹${value.toStringAsFixed(0)}';
}

// =============================================================================*

// COLORS*

// =============================================================================*

class _Colors {
  static const background = Color(0xFFF7F7F8);

  static const ink = Color(0xFF15151A);

  static const muted = Color(0xFF777982);

  static const border = Color(0xFFE8E8EB);

  static const softViolet = Color(0xFFF0EAFF);

  static const softGreen = Color(0xFFEAF8F1);

  static const green = Color(0xFF1B9B61);

  static const softRed = Color(0xFFFFEEEE);

  static const red = Color(0xFFD94C5A);

  static const softOrange = Color(0xFFFFF5E6);

  static const orange = Color(0xFFB97812);
}
