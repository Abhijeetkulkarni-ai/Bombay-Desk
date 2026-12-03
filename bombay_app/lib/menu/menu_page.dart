import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';

class MenuPage extends StatefulWidget {
  const MenuPage({super.key});

  @override
  State<MenuPage> createState() => _MenuPageState();
}

class _MenuPageState extends State<MenuPage> {
  String selectedCategory = 'All';
  String searchQuery = '';

  final List<String> categories = const [
    'All',
    'Starters',
    'Main Course',
    'Drinks',
    'Desserts',
  ];

  final List<_MenuItem> items = [
    _MenuItem(
      id: '1',
      name: 'Paneer Tikka',
      category: 'Starters',
      price: 280,
      available: true,
    ),
    _MenuItem(
      id: '2',
      name: 'Chicken Tikka',
      category: 'Starters',
      price: 320,
      available: true,
    ),
    _MenuItem(
      id: '3',
      name: 'Veg Biryani',
      category: 'Main Course',
      price: 240,
      available: true,
    ),
    _MenuItem(
      id: '4',
      name: 'Chicken Biryani',
      category: 'Main Course',
      price: 320,
      available: true,
    ),
    _MenuItem(
      id: '5',
      name: 'Butter Chicken',
      category: 'Main Course',
      price: 360,
      available: true,
    ),
    _MenuItem(
      id: '6',
      name: 'Veg Noodles',
      category: 'Main Course',
      price: 220,
      available: false,
    ),
    _MenuItem(
      id: '7',
      name: 'Fresh Lime',
      category: 'Drinks',
      price: 90,
      available: true,
    ),
    _MenuItem(
      id: '8',
      name: 'Cold Coffee',
      category: 'Drinks',
      price: 140,
      available: true,
    ),
    _MenuItem(
      id: '9',
      name: 'Gulab Jamun',
      category: 'Desserts',
      price: 120,
      available: true,
    ),
  ];

  List<_MenuItem> get filteredItems {
    return items.where((item) {
      final categoryMatches =
          selectedCategory == 'All' || item.category == selectedCategory;

      final query = searchQuery.trim().toLowerCase();

      final searchMatches =
          query.isEmpty ||
          item.name.toLowerCase().contains(query) ||
          item.category.toLowerCase().contains(query);

      return categoryMatches && searchMatches;
    }).toList();
  }

  int get totalItems => items.length;

  int get availableItems => items.where((item) => item.available).length;

  int get unavailableItems => items.where((item) => !item.available).length;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,

      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: AppTheme.background,
        titleSpacing: 20,
        toolbarHeight: 72,

        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Menu',
              style: TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w800,
                color: AppTheme.primary,
              ),
            ),
            SizedBox(height: 2),
            Text(
              'Manage food items and availability',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w500,
                color: Color(0xFF7B8982),
              ),
            ),
          ],
        ),

        actions: [
          IconButton(
            onPressed: _showAddItem,
            tooltip: 'Add item',
            icon: const Icon(
              Icons.add_circle_outline_rounded,
              color: AppTheme.primary,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),

      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildStats(),

            const SizedBox(height: 14),

            _buildSearch(),

            const SizedBox(height: 12),

            _buildCategories(),

            const SizedBox(height: 10),

            Expanded(
              child: filteredItems.isEmpty
                  ? _buildEmptyState()
                  : ListView.builder(
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                      itemCount: filteredItems.length,
                      itemBuilder: (context, index) {
                        final item = filteredItems[index];

                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _MenuItemCard(
                            item: item,
                            onEdit: () {
                              _showEditItem(item);
                            },
                            onToggle: () {
                              setState(() {
                                item.available = !item.available;
                              });
                            },
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),

      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showAddItem,
        backgroundColor: AppTheme.primary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text(
          'Add Item',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
    );
  }

  // ============================================================
  // STATS
  // ============================================================

  Widget _buildStats() {
    return SizedBox(
      height: 88,
      child: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        children: [
          _StatCard(
            icon: Icons.restaurant_menu_outlined,
            label: 'Total Items',
            value: '$totalItems',
          ),

          const SizedBox(width: 10),

          _StatCard(
            icon: Icons.check_circle_outline_rounded,
            label: 'Available',
            value: '$availableItems',
          ),

          const SizedBox(width: 10),

          _StatCard(
            icon: Icons.block_outlined,
            label: 'Unavailable',
            value: '$unavailableItems',
          ),
        ],
      ),
    );
  }

  // ============================================================
  // SEARCH
  // ============================================================

  Widget _buildSearch() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: TextField(
        onChanged: (value) {
          setState(() {
            searchQuery = value;
          });
        },
        decoration: InputDecoration(
          hintText: 'Search menu items',
          prefixIcon: const Icon(Icons.search_rounded, size: 20),
          suffixIcon: searchQuery.isEmpty
              ? null
              : IconButton(
                  onPressed: () {
                    setState(() {
                      searchQuery = '';
                    });
                  },
                  icon: const Icon(Icons.close_rounded, size: 18),
                ),
        ),
      ),
    );
  }

  // ============================================================
  // CATEGORIES
  // ============================================================

  Widget _buildCategories() {
    return SizedBox(
      height: 42,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        itemCount: categories.length,
        separatorBuilder: (_, _) {
          return const SizedBox(width: 8);
        },
        itemBuilder: (context, index) {
          final category = categories[index];

          final selected = selectedCategory == category;

          return GestureDetector(
            onTap: () {
              setState(() {
                selectedCategory = category;
              });
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),

              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),

              decoration: BoxDecoration(
                color: selected ? AppTheme.primary : Colors.white,

                borderRadius: BorderRadius.circular(20),

                border: Border.all(
                  color: selected ? AppTheme.primary : const Color(0xFFE1E7E3),
                ),
              ),

              child: Text(
                category,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: selected ? Colors.white : const Color(0xFF647169),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  // ============================================================
  // EMPTY
  // ============================================================

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(30),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: const Color(0xFFEEF6F1),
                borderRadius: BorderRadius.circular(20),
              ),
              child: const Icon(
                Icons.restaurant_menu_outlined,
                size: 30,
                color: AppTheme.primary,
              ),
            ),

            const SizedBox(height: 14),

            const Text(
              'No menu items found',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: Color(0xFF34423A),
              ),
            ),

            const SizedBox(height: 5),

            const Text(
              'Try another category or search term.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11, color: Color(0xFF8A9690)),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================
  // ADD ITEM
  // ============================================================

  void _showAddItem() {
    final nameController = TextEditingController();

    final priceController = TextEditingController();

    String category = categories.length > 1 ? categories[1] : categories.first;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                4,
                20,
                MediaQuery.viewInsetsOf(context).bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Add menu item',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF25342C),
                    ),
                  ),

                  const SizedBox(height: 5),

                  const Text(
                    'Add a new item to your restaurant menu.',
                    style: TextStyle(fontSize: 11, color: Color(0xFF89958F)),
                  ),

                  const SizedBox(height: 18),

                  TextField(
                    controller: nameController,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(
                      labelText: 'Item name',
                      hintText: 'Example: Paneer Tikka',
                    ),
                  ),

                  const SizedBox(height: 12),

                  TextField(
                    controller: priceController,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    decoration: const InputDecoration(
                      labelText: 'Price',
                      prefixText: '₹ ',
                    ),
                  ),

                  const SizedBox(height: 12),

                  DropdownButtonFormField<String>(
                    initialValue: category,
                    decoration: const InputDecoration(labelText: 'Category'),
                    items: categories
                        .where((item) => item != 'All')
                        .map(
                          (item) =>
                              DropdownMenuItem(value: item, child: Text(item)),
                        )
                        .toList(),
                    onChanged: (value) {
                      if (value == null) {
                        return;
                      }

                      setSheetState(() {
                        category = value;
                      });
                    },
                  ),

                  const SizedBox(height: 20),

                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () {
                        final name = nameController.text.trim();

                        final price = double.tryParse(
                          priceController.text.trim(),
                        );

                        if (name.isEmpty || price == null || price <= 0) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Enter a valid item name and price.',
                              ),
                            ),
                          );
                          return;
                        }

                        setState(() {
                          items.insert(
                            0,
                            _MenuItem(
                              id: DateTime.now().millisecondsSinceEpoch
                                  .toString(),
                              name: name,
                              category: category,
                              price: price,
                              available: true,
                            ),
                          );
                        });

                        Navigator.pop(context);

                        _showMessage('$name added to menu.');
                      },
                      child: const Text(
                        'Add Item',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // ============================================================
  // EDIT ITEM
  // ============================================================

  void _showEditItem(_MenuItem item) {
    final nameController = TextEditingController(text: item.name);

    final priceController = TextEditingController(
      text: item.price.toStringAsFixed(0),
    );

    String category = item.category;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                4,
                20,
                MediaQuery.viewInsetsOf(context).bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Edit menu item',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF25342C),
                    ),
                  ),

                  const SizedBox(height: 18),

                  TextField(
                    controller: nameController,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'Item name'),
                  ),

                  const SizedBox(height: 12),

                  TextField(
                    controller: priceController,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    decoration: const InputDecoration(
                      labelText: 'Price',
                      prefixText: '₹ ',
                    ),
                  ),

                  const SizedBox(height: 12),

                  DropdownButtonFormField<String>(
                    initialValue: category,
                    decoration: const InputDecoration(labelText: 'Category'),
                    items: categories
                        .where((item) => item != 'All')
                        .map(
                          (item) =>
                              DropdownMenuItem(value: item, child: Text(item)),
                        )
                        .toList(),
                    onChanged: (value) {
                      if (value == null) {
                        return;
                      }

                      setSheetState(() {
                        category = value;
                      });
                    },
                  ),

                  const SizedBox(height: 20),

                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () {
                            Navigator.pop(context);
                          },
                          child: const Text('Cancel'),
                        ),
                      ),

                      const SizedBox(width: 10),

                      Expanded(
                        flex: 2,
                        child: FilledButton(
                          onPressed: () {
                            final name = nameController.text.trim();

                            final price = double.tryParse(
                              priceController.text.trim(),
                            );

                            if (name.isEmpty || price == null || price <= 0) {
                              return;
                            }

                            setState(() {
                              item.name = name;
                              item.price = price;
                              item.category = category;
                            });

                            Navigator.pop(context);

                            _showMessage('$name updated.');
                          },
                          child: const Text('Save Changes'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }
}

// ============================================================
// MENU ITEM CARD
// ============================================================

class _MenuItemCard extends StatelessWidget {
  final _MenuItem item;
  final VoidCallback onEdit;
  final VoidCallback onToggle;

  const _MenuItemCard({
    required this.item,
    required this.onEdit,
    required this.onToggle,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(17),

      child: InkWell(
        onTap: onEdit,
        borderRadius: BorderRadius.circular(17),

        child: Container(
          padding: const EdgeInsets.all(14),

          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(17),

            border: Border.all(color: const Color(0xFFE2E8E4)),
          ),

          child: Row(
            children: [
              Container(
                width: 52,
                height: 52,

                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F2),
                  borderRadius: BorderRadius.circular(14),
                ),

                child: const Icon(
                  Icons.restaurant_menu_rounded,
                  size: 25,
                  color: Color(0xFF8BA195),
                ),
              ),

              const SizedBox(width: 12),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,

                  children: [
                    Text(
                      item.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,

                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF293830),
                      ),
                    ),

                    const SizedBox(height: 4),

                    Text(
                      item.category,

                      style: const TextStyle(
                        fontSize: 10,
                        color: Color(0xFF89958F),
                      ),
                    ),

                    const SizedBox(height: 5),

                    Text(
                      '₹${item.price.toStringAsFixed(0)}',

                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: AppTheme.primary,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              Column(
                crossAxisAlignment: CrossAxisAlignment.end,

                children: [
                  Switch.adaptive(
                    value: item.available,
                    onChanged: (_) {
                      onToggle();
                    },
                    activeColor: AppTheme.primary,
                  ),

                  Text(
                    item.available ? 'Available' : 'Unavailable',

                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: item.available
                          ? const Color(0xFF28764F)
                          : const Color(0xFFB54A43),
                    ),
                  ),
                ],
              ),

              const SizedBox(width: 4),

              const Icon(
                Icons.chevron_right_rounded,
                size: 20,
                color: Color(0xFF9AA49F),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================
// STAT CARD
// ============================================================

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _StatCard({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 125,

      padding: const EdgeInsets.all(13),

      decoration: BoxDecoration(
        color: Colors.white,

        borderRadius: BorderRadius.circular(16),

        border: Border.all(color: const Color(0xFFE3E9E5)),
      ),

      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,

            decoration: BoxDecoration(
              color: const Color(0xFFEEF6F1),
              borderRadius: BorderRadius.circular(10),
            ),

            child: Icon(icon, size: 17, color: AppTheme.primary),
          ),

          const SizedBox(width: 9),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,

              mainAxisAlignment: MainAxisAlignment.center,

              children: [
                Text(
                  value,

                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF26352D),
                  ),
                ),

                Text(
                  label,

                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,

                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF7B8982),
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

// ============================================================
// MODEL
// ============================================================

class _MenuItem {
  final String id;

  String name;
  String category;
  double price;
  bool available;

  _MenuItem({
    required this.id,
    required this.name,
    required this.category,
    required this.price,
    required this.available,
  });
}
