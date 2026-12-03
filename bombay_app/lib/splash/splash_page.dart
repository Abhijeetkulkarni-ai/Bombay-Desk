import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class SplashPage extends StatefulWidget {
  const SplashPage({super.key});

  @override
  State<SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<SplashPage> {
  Timer? _timer;

  @override
  void initState() {
    super.initState();

    _timer = Timer(const Duration(milliseconds: 1800), _checkSession);
  }

  Future<void> _checkSession() async {
    if (!mounted) return;

    final session = Supabase.instance.client.auth.currentSession;

    if (session != null) {
      context.go('/dashboard');
    } else {
      context.go('/login');
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return const _SplashContent(animated: true);
  }
}

// ============================================================
// SPLASH CONTENT
// ============================================================

class _SplashContent extends StatefulWidget {
  final bool animated;

  const _SplashContent({required this.animated});

  @override
  State<_SplashContent> createState() => _SplashContentState();
}

class _SplashContentState extends State<_SplashContent>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  late final Animation<double> _logoScale;
  late final Animation<double> _logoOpacity;
  late final Animation<double> _loadingOpacity;

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    _logoScale = Tween<double>(
      begin: 0.90,
      end: 1.0,
    ).animate(CurvedAnimation(parent: _controller, curve: Curves.easeOutBack));

    _logoOpacity = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.65, curve: Curves.easeOut),
    );

    _loadingOpacity = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.35, 1.0, curve: Curves.easeOut),
    );

    if (widget.animated) {
      _controller.forward();
    } else {
      _controller.value = 1.0;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFEFEDE5),
      body: Stack(
        fit: StackFit.expand,
        children: [
          // ==================================================
          // BACKGROUND
          // ==================================================

          Image.asset(
            'assets/splash/bombay_splash_background.png',
            fit: BoxFit.cover,
            alignment: Alignment.center,
            errorBuilder: (context, error, stackTrace) {
              return Container(color: const Color(0xFFEFEDE5));
            },
          ),

          // ==================================================
          // OVERLAY
          // ==================================================
          Container(color: Colors.white.withValues(alpha: 0.70)),

          // ==================================================
          // BRAND + LOADING
          // ==================================================
          SafeArea(
            child: Center(
              child: AnimatedBuilder(
                animation: _controller,
                builder: (context, child) {
                  return Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // ======================================
                      // BRAND
                      // ======================================

                      FadeTransition(
                        opacity: _logoOpacity,
                        child: ScaleTransition(
                          scale: _logoScale,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              // =================================
                              // CLOCHE LOGO
                              // =================================

                              Image.asset(
                                'assets/splash/bombay_desk_logo.png',
                                width: 100,
                                height: 100,
                                fit: BoxFit.contain,
                              ),

                              const SizedBox(height: 8),

                              // =================================
                              // BOMBAY DESK
                              // =================================
                              RichText(
                                textAlign: TextAlign.center,
                                text: const TextSpan(
                                  children: [
                                    TextSpan(
                                      text: 'Bombay',
                                      style: TextStyle(
                                        fontSize: 34,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFF050505),
                                        height: 0.95,
                                      ),
                                    ),
                                    TextSpan(
                                      text: 'Desk',
                                      style: TextStyle(
                                        fontSize: 34,
                                        fontWeight: FontWeight.w900,
                                        color: Color(0xFF79A66A),
                                        height: 0.95,
                                      ),
                                    ),
                                  ],
                                ),
                              ),

                              const SizedBox(height: 7),

                              // =================================
                              // RESTAURANT POS
                              // =================================
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    width: 52,
                                    height: 1,
                                    color: const Color(0xFF1D2A24),
                                  ),

                                  const SizedBox(width: 10),

                                  const Text(
                                    'RESTAURANT POS',
                                    style: TextStyle(
                                      fontSize: 8,
                                      fontWeight: FontWeight.w600,
                                      letterSpacing: 2.4,
                                      color: Color(0xFF26342D),
                                    ),
                                  ),

                                  const SizedBox(width: 10),

                                  Container(
                                    width: 52,
                                    height: 1,
                                    color: const Color(0xFF1D2A24),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),

                      const SizedBox(height: 36),

                      // ======================================
                      // LOADING
                      // ======================================
                      FadeTransition(
                        opacity: _loadingOpacity,
                        child: const _LoadingIndicator(),
                      ),
                    ],
                  );
                },
              ),
            ),
          ),

          // ==================================================
          // VERSION
          // ==================================================
          Positioned(
            left: 0,
            right: 0,
            bottom: 22,
            child: FadeTransition(
              opacity: _loadingOpacity,
              child: const Text(
                'BOMBAY DESK • v1.0.0',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.4,
                  color: Color(0xFF52665C),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================
// LOADING INDICATOR
// ============================================================

class _LoadingIndicator extends StatefulWidget {
  const _LoadingIndicator();

  @override
  State<_LoadingIndicator> createState() => _LoadingIndicatorState();
}

class _LoadingIndicatorState extends State<_LoadingIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(3, (index) {
                final value = (_controller.value + index * 0.2) % 1;

                final scale = 0.65 + (0.35 * (1 - (value - 0.5).abs() * 2));

                return Transform.scale(
                  scale: scale,
                  child: Container(
                    width: 7,
                    height: 7,
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    decoration: const BoxDecoration(
                      color: Color(0xFF063B2C),
                      shape: BoxShape.circle,
                    ),
                  ),
                );
              }),
            ),

            const SizedBox(height: 11),

            const Text(
              'LOADING...',
              style: TextStyle(
                fontSize: 8,
                fontWeight: FontWeight.w600,
                letterSpacing: 2.0,
                color: Color(0xFF344A40),
              ),
            ),
          ],
        );
      },
    );
  }
}
