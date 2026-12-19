enum PrinterType {
  network,
  bluetooth,
  usb,
  windows,
  unknown,
}

enum PrinterStatus {
  ready,
  connecting,
  offline,
  error,
  unknown,
}

class PrinterDevice {
  const PrinterDevice({
    required this.id,
    required this.name,
    required this.type,
    required this.status,
    required this.isDefault,
    required this.isConnected,
    required this.supportedPaperSizes,
    this.address,
  });

  final String id;
  final String name;
  final PrinterType type;
  final PrinterStatus status;
  final bool isDefault;
  final bool isConnected;
  final List<String> supportedPaperSizes;
  final String? address;
Map<String, dynamic> toJson() {
  return {
    'id': id,
    'name': name,
    'type': type.name,
    'status': status.name,
    'isDefault': isDefault,
    'isConnected': isConnected,
    'supportedPaperSizes': supportedPaperSizes,
    'address': address,
  };
}

factory PrinterDevice.fromJson(
  Map<String, dynamic> json,
) {
  return PrinterDevice(
    id: json['id'] as String,
    name: json['name'] as String,
    type: PrinterType.values.firstWhere(
      (value) => value.name == json['type'],
      orElse: () => PrinterType.unknown,
    ),
    status: PrinterStatus.values.firstWhere(
      (value) => value.name == json['status'],
      orElse: () => PrinterStatus.unknown,
    ),
    isDefault: json['isDefault'] as bool? ?? false,
    isConnected: json['isConnected'] as bool? ?? false,
    supportedPaperSizes:
        (json['supportedPaperSizes'] as List?)
                ?.map((item) => item.toString())
                .toList() ??
            const [],
    address: json['address'] as String?,
  );
}
  bool get isReady =>
      isConnected &&
      status == PrinterStatus.ready;

  String get typeLabel {
    switch (type) {
      case PrinterType.network:
        return 'Network';

      case PrinterType.bluetooth:
        return 'Bluetooth';

      case PrinterType.usb:
        return 'USB';

      case PrinterType.windows:
        return 'Windows';

      case PrinterType.unknown:
        return 'Unknown';
    }
  }

  String get statusLabel {
    switch (status) {
      case PrinterStatus.ready:
        return 'Ready';

      case PrinterStatus.connecting:
        return 'Connecting';

      case PrinterStatus.offline:
        return 'Offline';

      case PrinterStatus.error:
        return 'Error';

      case PrinterStatus.unknown:
        return 'Unknown';
    }
  }
}