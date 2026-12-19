import '../core/api/api_client.dart';

class DashboardService {
  DashboardService._();

  static final DashboardService instance = DashboardService._();

  Future<DashboardData> getDashboard({required String branchId}) async {
    final response = await ApiClient.instance.get(
      '/dashboard?branch_id=${Uri.encodeComponent(branchId)}',
    );

    return DashboardData.fromJson(response);
  }
}

class DashboardData {
  final String restaurantName;
  final String branchName;

  final double todaySales;
  final double salesChange;

  final int ordersToday;
  final int occupiedTables;

  final List<DashboardOrder> recentOrders;

  const DashboardData({
    required this.restaurantName,
    required this.branchName,
    required this.todaySales,
    required this.salesChange,
    required this.ordersToday,
    required this.occupiedTables,
    required this.recentOrders,
  });

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    final data = json['data'] is Map<String, dynamic>
        ? json['data'] as Map<String, dynamic>
        : json;

    final ordersRaw = data['recent_orders'] ?? data['recentOrders'] ?? [];

    return DashboardData(
      restaurantName:
          data['restaurant_name']?.toString() ??
          data['restaurantName']?.toString() ??
          'Bombay',

      branchName:
          data['branch_name']?.toString() ??
          data['branchName']?.toString() ??
          'Restaurant',

      todaySales: _toDouble(
        data['today_sales'] ?? data['todaySales'] ?? data['sales'],
      ),

      salesChange: _toDouble(
        data['sales_change'] ?? data['salesChange'] ?? data['sales_growth'],
      ),

      ordersToday: _toInt(
        data['orders_today'] ?? data['ordersToday'] ?? data['orders'],
      ),

      occupiedTables: _toInt(
        data['occupied_tables'] ??
            data['occupiedTables'] ??
            data['tables_occupied'],
      ),

      recentOrders: ordersRaw is List
          ? ordersRaw
                .whereType<Map>()
                .map(
                  (item) =>
                      DashboardOrder.fromJson(Map<String, dynamic>.from(item)),
                )
                .toList()
          : [],
    );
  }

  static double _toDouble(dynamic value) {
    if (value == null) return 0;

    if (value is num) {
      return value.toDouble();
    }

    return double.tryParse(value.toString()) ?? 0;
  }

  static int _toInt(dynamic value) {
    if (value == null) return 0;

    if (value is num) {
      return value.toInt();
    }

    return int.tryParse(value.toString()) ?? 0;
  }
}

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

      amount: _toDouble(json['total'] ?? json['amount'] ?? json['grand_total']),

      status: json['status']?.toString() ?? 'Pending',
    );
  }

  static double _toDouble(dynamic value) {
    if (value is num) {
      return value.toDouble();
    }

    return double.tryParse(value?.toString() ?? '') ?? 0;
  }
}
