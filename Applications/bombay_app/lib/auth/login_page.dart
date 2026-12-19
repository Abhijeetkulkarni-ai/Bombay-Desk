import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../core/theme/app_theme.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final emailController = TextEditingController();
  final passwordController = TextEditingController();

  final emailFocusNode = FocusNode();
  final passwordFocusNode = FocusNode();

  bool _obscurePassword = true;
  bool _rememberMe = true;
  bool _isLoading = false;

  String? _errorMessage;
  String _friendlyAuthError(String message) {
    final value = message.toLowerCase();

    if (value.contains('invalid login credentials')) {
      return 'Incorrect email or password.';
    }

    if (value.contains('email not confirmed')) {
      return 'Please verify your email before signing in.';
    }

    if (value.contains('too many requests')) {
      return 'Too many login attempts. Please try again later.';
    }

    if (value.contains('network')) {
      return 'Network error. Check your internet connection.';
    }

    return message;
  }

  @override
  void dispose() {
    emailController.dispose();
    passwordController.dispose();
    emailFocusNode.dispose();
    passwordFocusNode.dispose();
    super.dispose();
  }

  // ============================================================
  // LOGIN
  // ============================================================

  Future<void> login() async {
    FocusScope.of(context).unfocus();

    final email = emailController.text.trim();
    final password = passwordController.text;

    setState(() {
      _errorMessage = null;
    });

    if (email.isEmpty) {
      setState(() {
        _errorMessage = 'Please enter your email address.';
      });

      emailFocusNode.requestFocus();
      return;
    }

    if (!email.contains('@')) {
      setState(() {
        _errorMessage = 'Please enter a valid email address.';
      });

      emailFocusNode.requestFocus();
      return;
    }

    if (password.isEmpty) {
      setState(() {
        _errorMessage = 'Please enter your password.';
      });

      passwordFocusNode.requestFocus();
      return;
    }

    if (password.length < 6) {
      setState(() {
        _errorMessage = 'Password must contain at least 6 characters.';
      });

      passwordFocusNode.requestFocus();
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      final supabase = Supabase.instance.client;

      final response = await supabase.auth.signInWithPassword(
        email: email,
        password: password,
      );

      if (response.session == null) {
        throw const AuthException(
          'Login failed. No active session was created.',
        );
      }

      if (!mounted) return;

      context.go('/dashboard');
    } on AuthException catch (error) {
      if (!mounted) return;

      setState(() {
        _errorMessage = _friendlyAuthError(error.message);
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;

      setState(() {
        _errorMessage = 'Something went wrong. Please try again.';
        _isLoading = false;
      });
    }
  }
  // ============================================================
  // FORGOT PASSWORD
  // ============================================================

  void forgotPassword() {
    showModalBottomSheet(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 8, 24, 30),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Forgot password?',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: AppTheme.primary,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Password recovery will be available when '
                  'Bombay authentication is connected.',
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.5,
                    color: Color(0xFF78857F),
                  ),
                ),
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  height: 50,
                  child: FilledButton(
                    onPressed: () {
                      Navigator.pop(context);
                    },
                    child: const Text('Got it'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  // ============================================================
  // BUILD
  // ============================================================

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final isSmall = size.height < 720;

    final heroHeight = isSmall ? 330.0 : 390.0;

    return Scaffold(
      backgroundColor: const Color(0xFFF5F7F4),
      resizeToAvoidBottomInset: true,
      body: Stack(
        children: [
          // ==========================================================
          // FIXED HERO
          // ==========================================================

          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: _LoginHero(height: heroHeight),
          ),

          // ==========================================================
          // SCROLLABLE LOGIN SHEET
          // ==========================================================
          Positioned.fill(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: EdgeInsets.only(top: heroHeight - 32),
              child: _LoginSheet(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(24, isSmall ? 24 : 30, 24, 40),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // ==================================================
                      // TITLE
                      // ==================================================

                      const Center(
                        child: Text(
                          'Welcome back',
                          style: TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.8,
                            color: Color(0xFF14221B),
                          ),
                        ),
                      ),

                      const SizedBox(height: 7),

                      const Center(
                        child: Text(
                          'Sign in to manage your restaurant.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            color: Color(0xFF89928D),
                          ),
                        ),
                      ),

                      const SizedBox(height: 27),

                      // ==================================================
                      // ERROR
                      // ==================================================
                      if (_errorMessage != null) ...[
                        _ErrorMessage(message: _errorMessage!),
                        const SizedBox(height: 14),
                      ],

                      // ==================================================
                      // EMAIL
                      // ==================================================
                      _LoginField(
                        controller: emailController,
                        focusNode: emailFocusNode,
                        hint: 'Enter your email address',
                        icon: Icons.mail_outline_rounded,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        onSubmitted: (_) {
                          passwordFocusNode.requestFocus();
                        },
                      ),

                      const SizedBox(height: 14),

                      // ==================================================
                      // PASSWORD
                      // ==================================================
                      _LoginField(
                        controller: passwordController,
                        focusNode: passwordFocusNode,
                        hint: 'Password',
                        icon: Icons.lock_outline_rounded,
                        obscureText: _obscurePassword,
                        textInputAction: TextInputAction.done,
                        suffix: IconButton(
                          onPressed: () {
                            setState(() {
                              _obscurePassword = !_obscurePassword;
                            });
                          },
                          icon: Icon(
                            _obscurePassword
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                            size: 20,
                            color: const Color(0xFF89938E),
                          ),
                        ),
                        onSubmitted: (_) {
                          if (!_isLoading) {
                            login();
                          }
                        },
                      ),

                      const SizedBox(height: 13),

                      // ==================================================
                      // REMEMBER / FORGOT
                      // ==================================================
                      Row(
                        children: [
                          GestureDetector(
                            onTap: () {
                              setState(() {
                                _rememberMe = !_rememberMe;
                              });
                            },
                            child: Row(
                              children: [
                                SizedBox(
                                  width: 21,
                                  height: 21,
                                  child: Checkbox(
                                    value: _rememberMe,
                                    onChanged: (value) {
                                      setState(() {
                                        _rememberMe = value ?? true;
                                      });
                                    },
                                    activeColor: AppTheme.primary,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 7),
                                const Text(
                                  'Remember me',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                    color: Color(0xFF7D8782),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Spacer(),
                          GestureDetector(
                            onTap: forgotPassword,
                            child: const Text(
                              'Forgot Password?',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: AppTheme.primary,
                              ),
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 22),

                      // ==================================================
                      // LOGIN BUTTON
                      // ==================================================
                      SizedBox(
                        width: double.infinity,
                        height: 54,
                        child: FilledButton(
                          onPressed: _isLoading ? null : login,
                          style: FilledButton.styleFrom(
                            backgroundColor: AppTheme.primary,
                            disabledBackgroundColor: const Color(0xFF8DA098),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(15),
                            ),
                          ),
                          child: AnimatedSwitcher(
                            duration: const Duration(milliseconds: 180),
                            child: _isLoading
                                ? const SizedBox(
                                    key: ValueKey('loading'),
                                    width: 21,
                                    height: 21,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.2,
                                      valueColor: AlwaysStoppedAnimation<Color>(
                                        Colors.white,
                                      ),
                                    ),
                                  )
                                : const Row(
                                    key: ValueKey('login'),
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Text(
                                        'Login',
                                        style: TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                      SizedBox(width: 9),
                                      Icon(
                                        Icons.arrow_forward_rounded,
                                        size: 19,
                                      ),
                                    ],
                                  ),
                          ),
                        ),
                      ),

                      const SizedBox(height: 24),

                      // ==================================================
                      // FOOTER
                      // ==================================================
                      const Center(
                        child: Text(
                          'BOMBAY DESK • RESTAURANT POS',
                          style: TextStyle(
                            fontSize: 8,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.4,
                            color: Color(0xFFA0AAA5),
                          ),
                        ),
                      ),

                      // Extra bottom space for keyboard / scrolling.
                      const SizedBox(height: 30),
                    ],
                  ),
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
// HERO
// ============================================================

class _LoginHero extends StatelessWidget {
  final double height;

  const _LoginHero({required this.height});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      width: double.infinity,
      clipBehavior: Clip.hardEdge,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF063B2C), Color(0xFF08705A), Color(0xFF79A66A)],
        ),
      ),
      child: Stack(
        children: [
          // ==========================================================
          // DECORATIVE CIRCULAR LINE
          // ==========================================================

          Positioned(
            right: -90,
            top: -100,
            child: Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.14),
                  width: 2,
                ),
              ),
            ),
          ),

          Positioned(
            right: -120,
            top: 45,
            child: Container(
              width: 230,
              height: 230,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.10),
                  width: 1.5,
                ),
              ),
            ),
          ),

          // ==========================================================
          // DECORATIVE GEAR
          // ==========================================================
          Positioned(
            left: 25,
            bottom: -35,
            child: _GearDecoration(size: 130, opacity: 0.10),
          ),

          Positioned(
            left: 85,
            bottom: 65,
            child: _GearDecoration(size: 72, opacity: 0.13),
          ),

          // ==========================================================
          // HERO TEXT
          // ==========================================================
          SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 55, 30, 0),
              child: RichText(
                text: const TextSpan(
                  style: TextStyle(
                    fontSize: 36,
                    height: 1.12,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -1.2,
                  ),
                  children: [
                    TextSpan(
                      text: 'Log in to stay on\n',
                      style: TextStyle(color: Colors.white),
                    ),
                    TextSpan(
                      text: 'top of your restaurant\n',
                      style: TextStyle(color: Color(0xFFBFE5AD)),
                    ),
                    TextSpan(
                      text: 'and business.',
                      style: TextStyle(color: Colors.white),
                    ),
                  ],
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
// GEAR DECORATION
// ============================================================

class _GearDecoration extends StatelessWidget {
  final double size;
  final double opacity;

  const _GearDecoration({required this.size, required this.opacity});

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: opacity,
      child: Icon(Icons.settings, size: size, color: Colors.white),
    );
  }
}

// ============================================================
// LOGIN SHEET
// ============================================================

class _LoginSheet extends StatelessWidget {
  final Widget child;

  const _LoginSheet({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(34)),
      ),
      child: child,
    );
  }
}

// ============================================================
// LOGIN FIELD
// ============================================================

class _LoginField extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final String hint;
  final IconData icon;
  final bool obscureText;
  final Widget? suffix;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final ValueChanged<String>? onSubmitted;

  const _LoginField({
    required this.controller,
    required this.focusNode,
    required this.hint,
    required this.icon,
    this.obscureText = false,
    this.suffix,
    this.keyboardType,
    this.textInputAction,
    this.onSubmitted,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      focusNode: focusNode,
      obscureText: obscureText,
      keyboardType: keyboardType,
      textInputAction: textInputAction,
      onSubmitted: onSubmitted,
      autocorrect: false,
      style: const TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w500,
        color: Color(0xFF26352D),
      ),
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(fontSize: 13, color: Color(0xFFA0A8A4)),
        prefixIcon: Icon(icon, size: 21, color: const Color(0xFF89938E)),
        suffixIcon: suffix,
        filled: true,
        fillColor: const Color(0xFFF8F9F8),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 17,
          vertical: 17,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: Color(0xFFE3E8E5)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: Color(0xFFE3E8E5)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppTheme.primary, width: 1.4),
        ),
      ),
    );
  }
}

// ============================================================
// ERROR
// ============================================================

class _ErrorMessage extends StatelessWidget {
  final String message;

  const _ErrorMessage({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF4F2),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFF1D4CE)),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline_rounded,
            size: 17,
            color: Color(0xFFB84D3C),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w600,
                color: Color(0xFF914235),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
