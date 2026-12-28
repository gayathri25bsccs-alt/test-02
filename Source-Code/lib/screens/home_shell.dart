import 'package:material_ui/material_ui.dart';

import '../core/constants/app_constants.dart';
import '../state/app_scope.dart';
import 'navigate_screen.dart';
import 'settings_screen.dart';
import 'shopping_list_screen.dart';
import 'store_detail_screen.dart';
import 'stores_screen.dart';

/// Bottom-navigation shell with 4 large-accessibility destinations.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, this.initialIndex = 0});

  final int initialIndex;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  late int _index = widget.initialIndex;

  static const List<NavigationDestination> _destinations = [
    NavigationDestination(
      icon: Icon(Icons.navigation_outlined),
      selectedIcon: Icon(Icons.navigation),
      label: 'Navigate',
    ),
    NavigationDestination(
      icon: Icon(Icons.checklist_outlined),
      selectedIcon: Icon(Icons.checklist),
      label: 'List',
    ),
    NavigationDestination(
      icon: Icon(Icons.storefront_outlined),
      selectedIcon: Icon(Icons.storefront),
      label: 'Stores',
    ),
    NavigationDestination(
      icon: Icon(Icons.accessibility_new_outlined),
      selectedIcon: Icon(Icons.accessibility_new),
      label: 'Settings',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final pending = state.list.pendingCount;
    final screens = <Widget>[
      const NavigateScreen(),
      ShoppingListScreen(
        onStartNavigation: () => setState(() => _index = 0),
      ),
      StoresScreen(
        onOpenStore: (storeId) async {
          await Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (_) => StoreDetailScreen(storeId: storeId),
            ),
          );
        },
      ),
      const SettingsScreen(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppConstants.appName),
        actions: [
          Semantics(
            label: '$pending items pending',
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Center(
                child: Chip(
                  avatar: const Icon(Icons.shopping_bag_outlined, size: 18),
                  label: Text('$pending left'),
                ),
              ),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Container(
              width: double.infinity,
              color: scheme.secondaryContainer,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Text(
                'SIMULATED PRACTICE · ${state.store.activeStore?.name ?? 'No store selected'}',
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w800,
                    ),
              ),
            ),
            Expanded(child: IndexedStack(index: _index, children: screens)),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (index) => setState(() => _index = index),
        destinations: _destinations,
        height: 76,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
    );
  }
}
