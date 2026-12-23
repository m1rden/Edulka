import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/widgets.dart';
import 'package:prism_ui/icons/glyph.dart' as prism_icons;
import 'package:prism_ui/prism_ui.dart' as prism;

import 'data/edulka_store.dart';

void main() => runApp(const EdulkaApplication());

class EdulkaApplication extends StatefulWidget {
  const EdulkaApplication({super.key});

  @override
  State<EdulkaApplication> createState() => _EdulkaApplicationState();
}

class _EdulkaApplicationState extends State<EdulkaApplication> {
  late final Future<EdulkaStore> _store = EdulkaStore.create();

  prism.ThemeData _theme(EdulkaStore store, Brightness brightness) {
    final seed = switch (store.themeMode) {
      'cream' => const Color(0xFF877A55),
      'indigo' => const Color(0xFF8797F5),
      'violet' => const Color(0xFFB18AE0),
      _ => HSVColor.fromAHSV(1, store.hue.toDouble(), .57, .64).toColor(),
    };
    return prism.ThemeData(
      colorScheme: prism.ColorScheme.fromSeed(
        seedColor: seed,
        brightness: brightness,
        style: prism.ColorStyle.tinted,
      ),
    );
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<EdulkaStore>(
    future: _store,
    builder: (context, snapshot) {
      if (!snapshot.hasData) {
        return prism.PrismApp(
          title: 'Едулька',
          theme: prism.ThemeData(colorScheme: prism.ColorScheme.fromSeed(seedColor: const Color(0xFF91A54A))),
          home: const _LaunchScreen(),
          debugShowCheckedModeBanner: false,
        );
      }
      final store = snapshot.data!;
      final mode = switch (store.themeMode) {
        'indigo' || 'violet' => prism.ThemeMode.dark,
        'auto' => prism.ThemeMode.system,
        _ => prism.ThemeMode.light,
      };
      return prism.PrismApp(
        title: 'Едулька',
        theme: _theme(store, Brightness.light),
        darkTheme: _theme(store, Brightness.dark),
        themeMode: mode,
        home: HomeMenuShell(store: store),
        debugShowCheckedModeBanner: false,
      );
    },
  );
}

class _LaunchScreen extends StatelessWidget {
  const _LaunchScreen();

  @override
  Widget build(BuildContext context) => const Center(
    child: Text('Едулька', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
  );
}

class HomeMenuShell extends StatefulWidget {
  const HomeMenuShell({super.key, required this.store});
  final EdulkaStore store;

  @override
  State<HomeMenuShell> createState() => _HomeMenuShellState();
}

class _HomeMenuShellState extends State<HomeMenuShell> {
  int _tab = 0;
  String _category = 'Все';
  String _query = '';
  String _fridgeView = 'fr';
  String _notice = '';
  Timer? _noticeTimer;
  final _searchController = TextEditingController();

  EdulkaStore get store => widget.store;

  @override
  void dispose() {
    _noticeTimer?.cancel();
    _searchController.dispose();
    store.dispose();
    super.dispose();
  }

  void _noticeOnce(String text) {
    _noticeTimer?.cancel();
    setState(() => _notice = text);
    _noticeTimer = Timer(const Duration(seconds: 4), () {
      if (mounted) setState(() => _notice = '');
    });
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: store,
    builder: (context, _) {
      final scheme = prism.Theme.of(context).colorScheme;
      return prism.Surface(
        color: scheme.surface,
        child: SafeArea(
          child: Column(
            children: [
              _topBar(scheme),
              if (_notice.isNotEmpty) _noticeBar(scheme),
              Expanded(child: _page(scheme)),
              prism.NavigationDock(
                selectedIndex: _tab,
                onSelected: (index) => setState(() {
                  _tab = index;
                  _query = '';
                  _searchController.clear();
                }),
                destinations: const [
                  prism.NavigationDockDestination(glyph: _menuGlyph, label: 'Меню'),
                  prism.NavigationDockDestination(glyph: _cartGlyph, label: 'Заказы'),
                  prism.NavigationDockDestination(glyph: _fridgeGlyph, label: 'Запасы'),
                  prism.NavigationDockDestination(glyph: _planGlyph, label: 'План'),
                  prism.NavigationDockDestination(glyph: _accountGlyph, label: 'Аккаунт'),
                ],
              ),
            ],
          ),
        ),
      );
    },
  );

  Widget _topBar(prism.ColorScheme scheme) {
    const titles = ['Меню на каждый день', 'Корзина и заказы', 'Холодильник', 'План на неделю', 'Аккаунт'];
    return Padding(
      padding: const EdgeInsets.fromLTRB(21, 10, 18, 12),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: scheme.primaryContainer, borderRadius: BorderRadius.circular(14)),
            child: Text('Е', style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 18, fontWeight: FontWeight.w800)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('ЕДУЛЬКА', style: TextStyle(color: scheme.primary, fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: 1.7)),
              const SizedBox(height: 2),
              Text(titles[_tab], maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: scheme.onSurface, fontSize: 19, fontWeight: FontWeight.w700, letterSpacing: -.25)),
            ]),
          ),
          if (_tab == 0 && store.isCook)
            _circleAction(scheme, '+', () => _showAddDish(), label: 'Добавить блюдо'),
          if (_tab == 1)
            _circleAction(scheme, store.isCook ? '⌁' : '${store.cartCount}', () => setState(() => _tab = store.isCook ? 4 : 0), label: 'Аккаунт'),
        ],
      ),
    );
  }

  Widget _noticeBar(prism.ColorScheme scheme) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
    child: Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(color: scheme.secondaryContainer, borderRadius: BorderRadius.circular(16)),
      child: Text(_notice, style: TextStyle(color: scheme.onSecondaryContainer, fontSize: 12)),
    ),
  );

  Widget _page(prism.ColorScheme scheme) => switch (_tab) {
    0 => _menuPage(scheme),
    1 => _ordersPage(scheme),
    2 => _pantryPage(scheme),
    3 => _planPage(scheme),
    _ => _accountPage(scheme),
  };

  Widget _menuPage(prism.ColorScheme scheme) {
    final query = _query.trim().toLowerCase();
    final list = store.dishes.where((dish) {
      final category = _str(dish['c']);
      final matchesCategory = _category == 'Все' || category == _category;
      final searchable = '${dish['n']} ${dish['tg']} ${dish['ing']}'.toLowerCase();
      return matchesCategory && (query.isEmpty || searchable.contains(query));
    }).toList();
    final cats = <String>['Все', ...store.categories.where((c) => c != 'Допинг')];
    final ready = _readyRecipeCount();
    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 2, 18, 22),
      children: [
        _menuHero(scheme, ready),
        const SizedBox(height: 15),
        _searchField(scheme, hint: 'Найти блюдо или продукт'),
        const SizedBox(height: 11),
        SizedBox(
          height: 39,
          child: ListView(scrollDirection: Axis.horizontal, children: [
            for (final category in cats)
              Padding(padding: const EdgeInsets.only(right: 7), child: _filterPill(scheme, category, category == _category, () => setState(() => _category = category))),
          ]),
        ),
        const SizedBox(height: 13),
        _sectionHeading(scheme, 'Блюда', '${list.length} из ${store.dishes.length}'),
        const SizedBox(height: 8),
        if (list.isEmpty) _emptyState(scheme, 'Блюда не найдены', 'Измени поиск или выбери другую категорию.'),
        for (final (index, dish) in list.indexed)
          Padding(padding: const EdgeInsets.only(bottom: 9), child: _dishCard(scheme, dish, index)),
      ],
    );
  }

  Widget _menuHero(prism.ColorScheme scheme, int ready) => Container(
    padding: const EdgeInsets.fromLTRB(18, 17, 15, 16),
    decoration: BoxDecoration(color: scheme.primaryContainer, borderRadius: BorderRadius.circular(27)),
    child: Row(children: [
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('ДОМАШНЯЯ КУХНЯ', style: TextStyle(color: scheme.onPrimaryContainer.withValues(alpha: .72), fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: 1.2)),
        const SizedBox(height: 6),
        Text(ready > 0 ? 'Можно приготовить\nпрямо сейчас' : 'Время придумать\nчто-нибудь вкусное', style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 19, height: 1.18, fontWeight: FontWeight.w700, letterSpacing: -.35)),
        const SizedBox(height: 5),
        Text('$ready ${_plural(ready, 'блюдо', 'блюда', 'блюд')} по запасам', style: TextStyle(color: scheme.onPrimaryContainer.withValues(alpha: .75), fontSize: 11)),
      ])),
      const SizedBox(width: 8),
      Container(width: 65, height: 65, alignment: Alignment.center, decoration: BoxDecoration(color: scheme.surface.withValues(alpha: .65), borderRadius: BorderRadius.circular(23)), child: const Text('🍲', style: TextStyle(fontSize: 34))),
    ]),
  );

  int _readyRecipeCount() {
    final foods = store.fridge;
    return store.dishes.where((dish) {
      final needed = _ingredients(dish);
      if (needed.isEmpty) return false;
      return needed.every((name) => foods.any((food) => _key(_str(food['n'])) == _key(name) && _num(food['q']) > 0));
    }).length;
  }

  Widget _searchField(prism.ColorScheme scheme, {required String hint}) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 2),
    decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(18)),
    child: Row(children: [
      Text('⌕', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 25, height: 1)),
      const SizedBox(width: 8),
      Expanded(child: prism.TextField(controller: _searchController, onChanged: (value) => setState(() => _query = value), decoration: prism.InputDecoration.collapsed(hintText: hint))),
      if (_query.isNotEmpty) GestureDetector(onTap: () { _searchController.clear(); setState(() => _query = ''); }, child: Text('×', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 24))),
    ]),
  );

  Widget _dishCard(prism.ColorScheme scheme, Map<String, dynamic> dish, int index) => GestureDetector(
    onTap: () => _showDish(dish),
    child: Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(22)),
      child: Row(children: [
        _foodArt(scheme, dish, size: 64),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(_str(dish['c']), style: TextStyle(color: scheme.primary, fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: .7)),
          const SizedBox(height: 3),
          Text(_str(dish['n']), maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: scheme.onSurface, fontSize: 14, height: 1.1, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text('◷ ${_int(dish['t'])} мин   ·   ${_int(dish['k'])} ккал', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10)),
        ])),
        const SizedBox(width: 6),
        _quantityControl(scheme, store.cartCountFor(_str(dish['id'])),
          onMinus: () => store.changeCart(_str(dish['id']), -1),
          onPlus: () => store.changeCart(_str(dish['id']), 1),
        ),
      ]),
    ),
  );

  Widget _foodArt(prism.ColorScheme scheme, Map<String, dynamic> item, {double size = 52}) {
    final name = _str(item['n']).toLowerCase();
    final emoji = _emojiFor(name);
    final image = _str(item['img']);
    Widget art;
    if (image.startsWith('data:image/')) {
      try {
        final encoded = image.substring(image.indexOf(',') + 1);
        art = Image.memory(base64Decode(encoded), fit: BoxFit.cover, width: size, height: size, errorBuilder: (_, _, _) => Text(emoji, style: TextStyle(fontSize: size * .48)));
      } catch (_) {
        art = Text(emoji, style: TextStyle(fontSize: size * .48));
      }
    } else if (image.startsWith('https://') || image.startsWith('http://')) {
      art = Image.network(image, fit: BoxFit.cover, width: size, height: size, errorBuilder: (_, _, _) => Text(emoji, style: TextStyle(fontSize: size * .48)));
    } else {
      art = Text(emoji, style: TextStyle(fontSize: size * .48));
    }
    return Container(width: size, height: size, alignment: Alignment.center, clipBehavior: Clip.antiAlias, decoration: BoxDecoration(color: scheme.secondaryContainer, borderRadius: BorderRadius.circular(size * .34)), child: art);
  }

  Widget _quantityControl(prism.ColorScheme scheme, int count, {required Future<void> Function() onMinus, required Future<void> Function() onPlus}) {
    if (count == 0) return _roundAction(scheme, '+', () => onPlus(), label: 'Добавить в корзину');
    return Column(mainAxisSize: MainAxisSize.min, children: [
      _roundAction(scheme, '+', () => onPlus(), label: 'Добавить одну порцию'),
      Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Text('$count', style: TextStyle(color: scheme.onSurface, fontSize: 13, fontWeight: FontWeight.w700))),
      _roundAction(scheme, '−', () => onMinus(), label: 'Убрать одну порцию'),
    ]);
  }

  Future<void> _showDish(Map<String, dynamic> dish) async {
    final scheme = prism.Theme.of(context).colorScheme;
    await prism.showSheet<void>(
      context: context,
      builder: (sheetContext) => prism.Surface(
        color: scheme.surface,
        child: SafeArea(child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 17, 20, 22),
          child: ListView(shrinkWrap: true, children: [
            Center(child: Container(width: 35, height: 4, decoration: BoxDecoration(color: scheme.outlineVariant, borderRadius: BorderRadius.circular(4)))),
            const SizedBox(height: 18),
            Row(children: [_foodArt(scheme, dish, size: 72), const SizedBox(width: 14), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(_str(dish['c']).toUpperCase(), style: TextStyle(color: scheme.primary, fontSize: 10, fontWeight: FontWeight.w800)), const SizedBox(height: 5), Text(_str(dish['n']), style: TextStyle(color: scheme.onSurface, fontSize: 21, fontWeight: FontWeight.w700, height: 1.12)), const SizedBox(height: 6), Text('${_int(dish['t'])} мин · ${_int(dish['k'])} ккал', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12))]))]),
            if (_str(dish['tg']).isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(_str(dish['tg']).split(',').map((e) => '#${e.trim()}').join('  '), style: TextStyle(color: scheme.primary, fontSize: 12))),
            const SizedBox(height: 18),
            _sectionHeading(scheme, 'Ингредиенты', '${_ingredients(dish).length}'),
            const SizedBox(height: 7),
            for (final ingredient in _ingredients(dish)) _bulletLine(scheme, ingredient),
            if (_str(dish['st']).isNotEmpty) ...[
              const SizedBox(height: 18),
              _sectionHeading(scheme, 'Приготовление', '${_str(dish['st']).split('|').length} шага'),
              const SizedBox(height: 8),
              for (final (index, step) in _str(dish['st']).split('|').indexed) _stepLine(scheme, index + 1, step.trim()),
            ],
            const SizedBox(height: 16),
            Row(children: [
              Expanded(child: prism.TonalButton(size: prism.TonalButtonSize.section, glyph: _cartGlyph, label: store.cartCountFor(_str(dish['id'])) > 0 ? 'Добавить ещё' : 'В корзину', onPressed: () async { await store.changeCart(_str(dish['id']), 1); if (sheetContext.mounted) Navigator.of(sheetContext).pop(); _noticeOnce('«${dish['n']}» добавлено в корзину'); })),
              const SizedBox(width: 9),
              _roundAction(scheme, '🛒', () async { await store.addToShoppingFromRecipe(dish); if (sheetContext.mounted) Navigator.of(sheetContext).pop(); _noticeOnce('Ингредиенты добавлены в список'); }, label: 'Добавить ингредиенты в список покупок'),
            ]),
          ]),
        )),
      ),
    );
  }

  Widget _bulletLine(prism.ColorScheme scheme, String text) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 5),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('•', style: TextStyle(color: scheme.primary, fontSize: 17)), const SizedBox(width: 9), Expanded(child: Text(text, style: TextStyle(color: scheme.onSurface, fontSize: 13, height: 1.35))) ]),
  );

  Widget _stepLine(prism.ColorScheme scheme, int number, String text) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Container(width: 24, height: 24, alignment: Alignment.center, decoration: BoxDecoration(color: scheme.secondaryContainer, borderRadius: BorderRadius.circular(9)), child: Text('$number', style: TextStyle(color: scheme.onSecondaryContainer, fontSize: 11, fontWeight: FontWeight.w700))),
      const SizedBox(width: 9), Expanded(child: Text(text, style: TextStyle(color: scheme.onSurface, fontSize: 13, height: 1.35))),
    ]),
  );

  Widget _ordersPage(prism.ColorScheme scheme) {
    final active = store.orders.where((order) => _str(order['st'], 'new') != 'done').toList()
      ..sort((a, b) => _int(b['ts']).compareTo(_int(a['ts'])));
    final history = store.orders.where((order) => _str(order['st']) == 'done').toList()
      ..sort((a, b) => _int(b['ts']).compareTo(_int(a['ts'])));
    final cartItems = store.cart.entries.where((entry) => _int(entry.value) > 0).toList();
    return ListView(padding: const EdgeInsets.fromLTRB(18, 3, 18, 22), children: [
      _orderSummary(scheme, active.length, cartItems.length),
      const SizedBox(height: 18),
      if (!store.isCook) ...[
        _sectionHeading(scheme, 'Моя корзина', '${cartItems.length} блюд'),
        const SizedBox(height: 8),
        if (cartItems.isEmpty) _emptyState(scheme, 'Корзина пока пуста', 'Выбери блюдо в меню — здесь появятся порции и заказ повару.'),
        for (final entry in cartItems)
          _cartRow(scheme, entry.key, _int(entry.value)),
        if (cartItems.isNotEmpty) ...[
          const SizedBox(height: 10),
          prism.TonalButton(size: prism.TonalButtonSize.bar, glyph: _mailGlyph, label: 'Отправить заказ повару', onPressed: () async { await store.submitOrder(); _noticeOnce('Заказ отправлен повару'); }),
        ],
      ],
      if (store.isCook) ...[
        _sectionHeading(scheme, 'Новые заказы', '${active.where((o) => _str(o['st'], 'new') == 'new').length}'),
        const SizedBox(height: 8),
      ],
      if (active.isEmpty) _emptyState(scheme, store.isCook ? 'Новых заказов нет' : 'Заказов пока нет', store.isCook ? 'Новые заказы появятся здесь.' : 'Отправленные повару заказы и их статус будут здесь.'),
      for (final order in active) Padding(padding: const EdgeInsets.only(bottom: 9), child: _orderCard(scheme, order)),
      if (history.isNotEmpty) ...[
        const SizedBox(height: 12),
        _sectionHeading(scheme, 'История', '${history.length}'),
        const SizedBox(height: 8),
        for (final order in history.take(8)) Padding(padding: const EdgeInsets.only(bottom: 8), child: _orderCard(scheme, order, history: true)),
      ],
    ]);
  }

  Widget _orderSummary(prism.ColorScheme scheme, int active, int cartItems) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(color: scheme.tertiaryContainer, borderRadius: BorderRadius.circular(24)),
    child: Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(store.isCook ? 'Кухня сегодня' : 'Ваш заказ', style: TextStyle(color: scheme.onTertiaryContainer, fontSize: 18, fontWeight: FontWeight.w700)), const SizedBox(height: 4), Text(store.isCook ? '$active заказов в работе' : '$cartItems блюд выбрано · ${store.displayName}', style: TextStyle(color: scheme.onTertiaryContainer.withValues(alpha: .75), fontSize: 11))])), const Text('🥘', style: TextStyle(fontSize: 34))]),
  );

  Widget _cartRow(prism.ColorScheme scheme, String id, int count) {
    final dish = store.findDish(id);
    if (dish == null) return const SizedBox.shrink();
    return Padding(padding: const EdgeInsets.only(bottom: 8), child: Container(padding: const EdgeInsets.all(11), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(20)), child: Row(children: [_foodArt(scheme, dish, size: 48), const SizedBox(width: 11), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(_str(dish['n']), style: TextStyle(color: scheme.onSurface, fontSize: 13, fontWeight: FontWeight.w600)), const SizedBox(height: 4), Text('${_int(dish['t'])} мин · ${_int(dish['k'])} ккал', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10))])), _quantityControl(scheme, count, onMinus: () => store.changeCart(id, -1), onPlus: () => store.changeCart(id, 1))])));
  }

  Widget _orderCard(prism.ColorScheme scheme, Map<String, dynamic> order, {bool history = false}) {
    final items = _map(order['c']);
    final labels = items.entries.map((entry) => '${store.findDish(entry.key)?['n'] ?? 'Блюдо'} ×${entry.value}').toList();
    final status = _str(order['st'], 'new');
    final statusText = const {'new': 'Ждёт повара', 'taken': 'Повар принял', 'cook': 'Готовится', 'ready': 'Готово — забирай!', 'done': 'Выдан'}[status] ?? status;
    final Color tone = status == 'ready' ? scheme.primary : scheme.onSurfaceVariant;
    return Container(padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(21)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [Expanded(child: Text(store.isCook ? _str(order['by'], 'Гость') : 'Заказ · ${_str(order['at'])}', style: TextStyle(color: scheme.onSurface, fontSize: 14, fontWeight: FontWeight.w700))), Text(statusText, style: TextStyle(color: tone, fontSize: 11, fontWeight: FontWeight.w700))]),
      const SizedBox(height: 7),
      Text(labels.join(' · '), style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12, height: 1.3)),
      if (!history) ...[
        const SizedBox(height: 10),
        Wrap(spacing: 7, runSpacing: 7, children: _orderActions(scheme, order, status)),
      ],
    ]));
  }

  List<Widget> _orderActions(prism.ColorScheme scheme, Map<String, dynamic> order, String status) {
    final id = _str(order['id']);
    if (store.isCook) {
      if (status == 'new') return [_smallAction(scheme, 'Принять заказ', () => store.setOrderStatus(id, 'taken'))];
      if (status == 'taken') return [_smallAction(scheme, 'Начать готовить', () async { await store.setOrderStatus(id, 'cook'); _openCookSteps(order); })];
      if (status == 'cook') return [
        _smallAction(scheme, 'Рецепт и шаги', () => _openCookSteps(order)),
        _smallAction(scheme, 'Блюда готовы', () => store.setOrderStatus(id, 'ready')),
      ];
      if (status == 'ready') return [_smallAction(scheme, 'Выдать заказ', () => store.setOrderStatus(id, 'done'))];
    } else {
      if (status == 'ready') return [_smallAction(scheme, 'Забрал заказ', () => store.setOrderStatus(id, 'done'))];
      if (status == 'new') return [_smallAction(scheme, 'Отменить', () => store.setOrderStatus(id, 'done'))];
    }
    return const [];
  }

  Future<void> _openCookSteps(Map<String, dynamic> order) async {
    final scheme = prism.Theme.of(context).colorScheme;
    final items = _map(order['c']);
    if (items.isEmpty) return;
    final selected = items.entries.first;
    final dish = store.findDish(selected.key);
    if (dish == null) return;
    await prism.showSheet<void>(context: context, builder: (sheetContext) => prism.Surface(color: scheme.surface, child: SafeArea(child: Padding(padding: const EdgeInsets.all(20), child: ListView(shrinkWrap: true, children: [
      Text('ГОТОВКА · ${_str(order['by'], 'ЗАКАЗ')}'.toUpperCase(), style: TextStyle(color: scheme.primary, fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1)),
      const SizedBox(height: 7), Text(_str(dish['n']), style: TextStyle(color: scheme.onSurface, fontSize: 22, fontWeight: FontWeight.w700)),
      const SizedBox(height: 4), Text('${_int(dish['t'])} мин · ${_int(dish['k'])} ккал', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12)),
      const SizedBox(height: 17), for (final (index, step) in _str(dish['st']).split('|').indexed) _stepLine(scheme, index + 1, step.trim()),
      const SizedBox(height: 12), prism.TonalButton(size: prism.TonalButtonSize.bar, label: 'Вернуться к заказам', onPressed: () => Navigator.of(sheetContext).pop()),
    ])))));
  }

  Widget _pantryPage(prism.ColorScheme scheme) {
    final shown = store.fridge.where((food) => _str(food['loc'], 'fr') == _fridgeView).toList()
      ..sort((a, b) => _daysUntil(_str(a['x'])).compareTo(_daysUntil(_str(b['x']))));
    final lowCount = store.fridge.where((food) => _num(food['q']) <= _num(food['mn']) && _num(food['mn']) > 0).length;
    return ListView(padding: const EdgeInsets.fromLTRB(18, 4, 18, 22), children: [
      Container(padding: const EdgeInsets.all(16), decoration: BoxDecoration(color: scheme.primaryContainer, borderRadius: BorderRadius.circular(23)), child: Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('ПОД РУКОЙ', style: TextStyle(color: scheme.onPrimaryContainer.withValues(alpha: .7), fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: 1.2)), const SizedBox(height: 5), Text('${store.fridge.length} продуктов', style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 17, fontWeight: FontWeight.w700)), const SizedBox(height: 3), Text('$lowCount заканчиваются · следи за сроками', style: TextStyle(color: scheme.onPrimaryContainer.withValues(alpha: .75), fontSize: 11))])), const Text('🧺', style: TextStyle(fontSize: 32))])),
      const SizedBox(height: 13),
      Row(children: [Expanded(child: _filterPill(scheme, 'Холодильник', _fridgeView == 'fr', () => setState(() => _fridgeView = 'fr'))), const SizedBox(width: 7), Expanded(child: _filterPill(scheme, 'Морозилка', _fridgeView == 'fz', () => setState(() => _fridgeView = 'fz')))]),
      const SizedBox(height: 14),
      Row(children: [Expanded(child: _sectionHeading(scheme, _fridgeView == 'fr' ? 'В холодильнике' : 'В морозилке', '${shown.length}')), _roundAction(scheme, '+', _showAddFood, label: 'Добавить продукт')]),
      const SizedBox(height: 8),
      if (shown.isEmpty) _emptyState(scheme, 'Здесь пока пусто', 'Добавь продукт — и запас появится в списке.'),
      for (final food in shown) Padding(padding: const EdgeInsets.only(bottom: 7), child: _foodRow(scheme, food)),
      const SizedBox(height: 12),
      _shoppingList(scheme),
    ]);
  }

  Widget _foodRow(prism.ColorScheme scheme, Map<String, dynamic> food) {
    final days = _daysUntil(_str(food['x']));
    final isLow = _num(food['mn']) > 0 && _num(food['q']) <= _num(food['mn']);
    final isExpired = days < 0;
    return Container(padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 10), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(19)), child: Row(children: [
      _foodArt(scheme, food, size: 44),
      const SizedBox(width: 10),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(_str(food['n']), maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: scheme.onSurface, fontSize: 13, fontWeight: FontWeight.w600)), const SizedBox(height: 3), Text(isExpired ? 'Просрочено на ${-days} дн.' : days == 0 ? 'Последний день · сегодня' : 'Годен до ${_str(food['x'])}', style: TextStyle(color: isExpired ? scheme.error : isLow ? scheme.tertiary : scheme.onSurfaceVariant, fontSize: 10))])),
      _roundAction(scheme, '−', () => store.changeFoodQuantity(_str(food['id']), -1), label: 'Уменьшить количество'),
      Padding(padding: const EdgeInsets.symmetric(horizontal: 7), child: Text('${_quantity(_num(food['q']))} ${_str(food['u'])}${isLow ? ' · мало' : ''}', style: TextStyle(color: isLow ? scheme.tertiary : scheme.onSurface, fontSize: 10, fontWeight: FontWeight.w700))),
      _roundAction(scheme, '+', () => store.changeFoodQuantity(_str(food['id']), 1), label: 'Увеличить количество'),
    ]));
  }

  Widget _shoppingList(prism.ColorScheme scheme) => Container(padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(21)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Row(children: [Expanded(child: _sectionHeading(scheme, 'Список покупок', '${store.shopping.length}'))]),
    const SizedBox(height: 8),
    if (store.shopping.isEmpty) Text('Пока ничего не нужно докупить.', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11)),
    for (final item in store.shopping) Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Row(children: [Text('○', style: TextStyle(color: scheme.primary, fontSize: 17)), const SizedBox(width: 9), Expanded(child: Text(_str(item['n']), style: TextStyle(color: scheme.onSurface, fontSize: 12))), _roundAction(scheme, '×', () => store.deleteShopping(_str(item['id'])), label: 'Убрать из списка')])),
    const SizedBox(height: 8),
    _inlineAdd(scheme, hint: 'Добавить в список покупок', button: '＋', onSubmit: store.addShopping),
  ]));

  Widget _planPage(prism.ColorScheme scheme) {
    final today = DateTime.now();
    final dates = List<DateTime>.generate(7, (index) => DateTime(today.year, today.month, today.day + index));
    return ListView(padding: const EdgeInsets.fromLTRB(18, 3, 18, 22), children: [
      Container(padding: const EdgeInsets.all(16), decoration: BoxDecoration(color: scheme.tertiaryContainer, borderRadius: BorderRadius.circular(23)), child: Row(children: [Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('ПЛАН ПИТАНИЯ', style: TextStyle(color: scheme.onTertiaryContainer.withValues(alpha: .72), fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: 1.2)), const SizedBox(height: 5), Text('Неделя без спешки', style: TextStyle(color: scheme.onTertiaryContainer, fontSize: 17, fontWeight: FontWeight.w700)), const SizedBox(height: 3), Text('Добавь блюда по приёмам пищи', style: TextStyle(color: scheme.onTertiaryContainer.withValues(alpha: .75), fontSize: 11))])), const Text('🗓️', style: TextStyle(fontSize: 32))])),
      const SizedBox(height: 14),
      Row(children: [Expanded(child: _sectionHeading(scheme, 'Ближайшие 7 дней', '')), _textAction(scheme, 'В покупки', store.planToShopping)]),
      const SizedBox(height: 7),
      for (final (index, date) in dates.indexed) Padding(padding: const EdgeInsets.only(bottom: 9), child: _planDay(scheme, date, index)),
    ]);
  }

  Widget _planDay(prism.ColorScheme scheme, DateTime date, int index) {
    final key = _dayString(date);
    final day = _map(store.plan[key]);
    final label = index == 0 ? 'Сегодня' : index == 1 ? 'Завтра' : _weekday(date.weekday);
    final dateLabel = '${date.day} ${_month(date.month)}';
    return Container(padding: const EdgeInsets.fromLTRB(13, 12, 12, 11), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(20)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [Expanded(child: Text(label, style: TextStyle(color: scheme.onSurface, fontSize: 14, fontWeight: FontWeight.w700))), Text(dateLabel, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10))]),
      const SizedBox(height: 8),
      for (final entry in const <MapEntry<String, String>>[
        MapEntry('b', 'Завтрак'), MapEntry('l', 'Обед'), MapEntry('d', 'Ужин'), MapEntry('s', 'Перекус'),
      ]) _planSlot(scheme, key, day, entry.key, entry.value),
    ]));
  }

  Widget _planSlot(prism.ColorScheme scheme, String date, Map<String, dynamic> day, String slot, String label) {
    final ids = (day[slot] as List? ?? const []).map((e) => '$e').toList();
    final names = ids.map((id) => store.findDish(id)?['n'] ?? 'Блюдо удалено').toList();
    return Padding(padding: const EdgeInsets.only(top: 5), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      SizedBox(width: 71, child: Padding(padding: const EdgeInsets.only(top: 5), child: Text(label, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10)))),
      Expanded(child: Wrap(spacing: 5, runSpacing: 5, children: [
        for (var i = 0; i < ids.length; i++) GestureDetector(onTap: () => store.setPlanMeal(date, slot, ids[i], remove: true), child: Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6), decoration: BoxDecoration(color: scheme.secondaryContainer, borderRadius: BorderRadius.circular(13)), child: Text('${names[i]}  ×', style: TextStyle(color: scheme.onSecondaryContainer, fontSize: 10)))),
        _roundAction(scheme, '+', () => _pickPlanDish(date, slot), label: 'Добавить блюдо: $label'),
      ])),
    ]));
  }

  Future<void> _pickPlanDish(String date, String slot) async {
    final scheme = prism.Theme.of(context).colorScheme;
    await prism.showSheet<void>(context: context, builder: (sheetContext) => prism.Surface(color: scheme.surface, child: SafeArea(child: Padding(padding: const EdgeInsets.all(18), child: ListView(shrinkWrap: true, children: [
      Text('${_slotsLabel(slot)} · ${date.substring(8, 10)}.${date.substring(5, 7)}', style: TextStyle(color: scheme.onSurface, fontSize: 20, fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      for (final dish in store.dishes) Padding(padding: const EdgeInsets.only(bottom: 6), child: GestureDetector(onTap: () async { await store.setPlanMeal(date, slot, _str(dish['id'])); if (sheetContext.mounted) Navigator.of(sheetContext).pop(); }, child: Container(padding: const EdgeInsets.all(11), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(15)), child: Row(children: [_foodArt(scheme, dish, size: 38), const SizedBox(width: 9), Expanded(child: Text(_str(dish['n']), style: TextStyle(color: scheme.onSurface, fontSize: 13, fontWeight: FontWeight.w600))), Text('${_int(dish['t'])} мин', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10))])))),
    ])))));
  }

  Widget _accountPage(prism.ColorScheme scheme) => ListView(padding: const EdgeInsets.fromLTRB(18, 3, 18, 22), children: [
    Container(padding: const EdgeInsets.all(17), decoration: BoxDecoration(color: scheme.primaryContainer, borderRadius: BorderRadius.circular(23)), child: Row(children: [Container(width: 46, height: 46, alignment: Alignment.center, decoration: BoxDecoration(color: scheme.surface.withValues(alpha: .66), borderRadius: BorderRadius.circular(17)), child: Text(store.isCook ? '👩‍🍳' : '🍽️', style: const TextStyle(fontSize: 23))), const SizedBox(width: 12), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(store.displayName, style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 17, fontWeight: FontWeight.w700)), const SizedBox(height: 3), Text(store.isCook ? 'Режим повара' : 'Домашнее меню', style: TextStyle(color: scheme.onPrimaryContainer.withValues(alpha: .75), fontSize: 11))]))])),
    const SizedBox(height: 16),
    _sectionHeading(scheme, 'Профиль', 'Роль видна этому устройству'),
    const SizedBox(height: 8),
    Row(children: [Expanded(child: _filterPill(scheme, 'Клиент', !store.isCook, () => store.setRole('guest'))), const SizedBox(width: 8), Expanded(child: _filterPill(scheme, 'Повар', store.isCook, () => store.setRole('admin')))]),
    const SizedBox(height: 10),
    _inlineAdd(scheme, hint: store.isCook ? 'Имя повара' : 'Имя клиента', button: 'Сохранить', initial: store.displayName == 'Гость' || store.displayName == 'Повар' ? '' : store.displayName, onSubmit: (value) async { await store.setName(value); _noticeOnce('Имя сохранено'); }),
    const SizedBox(height: 20),
    _sectionHeading(scheme, 'Оформление', 'Prism UI'),
    const SizedBox(height: 8),
    Wrap(spacing: 7, runSpacing: 7, children: [
      for (final entry in const <(String, String)>[('yapkg', 'YapKG'), ('cream', 'Кремовая'), ('indigo', 'Индиго'), ('violet', 'Фиолетовая'), ('auto', 'Системная')])
        _filterPill(scheme, entry.$2, store.themeMode == entry.$1, () => store.setTheme(entry.$1)),
    ]),
    const SizedBox(height: 20),
    _syncCard(scheme),
    const SizedBox(height: 13),
    _dataCard(scheme),
    const SizedBox(height: 10),
    Text('Нативный клиент Едульки · Flutter + Prism UI', textAlign: TextAlign.center, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10)),
  ]);

  Widget _syncCard(prism.ColorScheme scheme) => Container(padding: const EdgeInsets.all(15), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(21)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Row(children: [Text('☁', style: TextStyle(color: scheme.primary, fontSize: 20)), const SizedBox(width: 8), Expanded(child: Text('Общие данные Едульки', style: TextStyle(color: scheme.onSurface, fontSize: 14, fontWeight: FontWeight.w700))), if (store.syncing) Text('…', style: TextStyle(color: scheme.primary, fontWeight: FontWeight.w700))]),
    const SizedBox(height: 6),
    Text('Синхронизация через тот же Яндекс.Диск, что и Android-версия Едульки. Токен хранится в защищённом хранилище.', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11, height: 1.35)),
    const SizedBox(height: 10),
    _inlineAdd(scheme, hint: 'OAuth-токен Яндекс.Диска', button: 'Сохранить', obscure: true, onSubmit: (value) async { await store.saveCloudToken(value); _noticeOnce(value.trim().isEmpty ? 'Токен удалён' : 'Токен сохранён на устройстве'); }),
    const SizedBox(height: 9),
    Row(children: [Expanded(child: prism.TonalButton(size: prism.TonalButtonSize.section, glyph: _cloudGlyph, label: store.syncing ? 'Синхронизируется' : 'Синхронизировать', onPressed: store.syncing ? null : () async { try { await store.syncYandex(); _noticeOnce(store.syncMessage); } catch (_) { _noticeOnce(store.syncMessage); } })), if (store.syncTimeLabel != null) Padding(padding: const EdgeInsets.only(left: 8), child: Text(store.syncTimeLabel!, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10)))]),
    if (store.syncMessage.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(store.syncMessage, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10))),
  ]));

  Widget _dataCard(prism.ColorScheme scheme) => Container(padding: const EdgeInsets.all(15), decoration: BoxDecoration(color: scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(21)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Text('Перенос из веб-версии', style: TextStyle(color: scheme.onSurface, fontSize: 14, fontWeight: FontWeight.w700)),
    const SizedBox(height: 5),
    Text('Если веб-данные ещё не синхронизированы, экспортируй JSON в веб-Едульке и импортируй его сюда.', style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11, height: 1.35)),
    const SizedBox(height: 9),
    Row(children: [
      Expanded(child: prism.TonalButton(size: prism.TonalButtonSize.compact, glyph: _importGlyph, label: 'Импорт JSON', onPressed: _pickImport)),
      const SizedBox(width: 8),
      Expanded(child: prism.TonalButton(size: prism.TonalButtonSize.compact, glyph: _exportGlyph, label: 'Экспорт JSON', onPressed: _saveExport)),
    ]),
  ]));

  Future<void> _pickImport() async {
    try {
      final result = await FilePicker.platform.pickFiles(type: FileType.custom, allowedExtensions: const ['json'], withData: true);
      final file = result?.files.single;
      if (file == null) return;
      if (file.bytes != null) {
        await store.importBytes(file.bytes!);
      } else if (file.path != null) {
        await store.importFile(File(file.path!));
      }
      _noticeOnce('Данные из файла объединены с текущими');
    } catch (error) {
      _noticeOnce('Не удалось открыть файл: $error');
    }
  }

  Future<void> _saveExport() async {
    try {
      final json = store.exportJson();
      await FilePicker.platform.saveFile(
        dialogTitle: 'Экспорт Едульки',
        fileName: 'edulka-${DateTime.now().toIso8601String().substring(0, 10)}.json',
        type: FileType.custom,
        allowedExtensions: const ['json'],
        bytes: utf8.encode(json),
      );
      _noticeOnce('Файл экспорта сохранён');
    } catch (error) {
      _noticeOnce('Не удалось сохранить файл: $error');
    }
  }

  Widget _inlineAdd(prism.ColorScheme scheme, {required String hint, required String button, required Future<void> Function(String) onSubmit, String initial = '', bool obscure = false}) {
    final controller = TextEditingController(text: initial);
    return Container(padding: const EdgeInsets.fromLTRB(11, 5, 5, 5), decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(16)), child: Row(children: [Expanded(child: prism.TextField(controller: controller, obscureText: obscure, decoration: prism.InputDecoration.collapsed(hintText: hint))), GestureDetector(onTap: () async { final value = controller.text.trim(); if (value.isEmpty && button != 'Сохранить') return; await onSubmit(value); controller.clear(); }, child: Container(padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9), decoration: BoxDecoration(color: scheme.primary, borderRadius: BorderRadius.circular(13)), child: Text(button, style: TextStyle(color: scheme.onPrimary, fontSize: 10, fontWeight: FontWeight.w700))))]));
  }

  Future<void> _showAddFood() async {
    final name = TextEditingController();
    final amount = TextEditingController(text: '1');
    final unit = TextEditingController(text: 'шт');
    final days = TextEditingController(text: '7');
    var location = _fridgeView;
    final scheme = prism.Theme.of(context).colorScheme;
    await prism.showSheet<void>(context: context, builder: (sheetContext) => StatefulBuilder(builder: (sheetContext, setSheetState) => prism.Surface(color: scheme.surface, child: SafeArea(child: Padding(padding: const EdgeInsets.all(18), child: ListView(shrinkWrap: true, children: [
      _sheetHeading(scheme, 'Добавить продукт', 'Холодильник и морозилка'),
      const SizedBox(height: 12),
      _formField(scheme, name, 'Название продукта'),
      const SizedBox(height: 8),
      Row(children: [Expanded(child: _formField(scheme, amount, 'Количество', keyboard: TextInputType.number)), const SizedBox(width: 8), Expanded(child: _formField(scheme, unit, 'Единица'))]),
      const SizedBox(height: 8),
      _formField(scheme, days, 'Годен ещё дней', keyboard: TextInputType.number),
      const SizedBox(height: 9),
      Row(children: [Expanded(child: _filterPill(scheme, 'Холодильник', location == 'fr', () => setSheetState(() => location = 'fr'))), const SizedBox(width: 8), Expanded(child: _filterPill(scheme, 'Морозилка', location == 'fz', () => setSheetState(() => location = 'fz')))]),
      const SizedBox(height: 12),
      prism.TonalButton(size: prism.TonalButtonSize.bar, glyph: _plusGlyph, label: 'Сохранить продукт', onPressed: () async {
        final quantity = double.tryParse(amount.text.replaceAll(',', '.')) ?? 0;
        if (name.text.trim().isEmpty || quantity <= 0) { _noticeOnce('Укажи название и количество больше нуля'); return; }
        final expiry = DateTime.now().add(Duration(days: int.tryParse(days.text) ?? 7));
        await store.addFood(name: name.text, quantity: quantity, unit: unit.text, expiry: expiry, location: location);
        if (sheetContext.mounted) Navigator.of(sheetContext).pop();
      }),
    ]))))));
    name.dispose(); amount.dispose(); unit.dispose(); days.dispose();
  }

  Future<void> _showAddDish() async {
    final name = TextEditingController();
    final ingredients = TextEditingController();
    final steps = TextEditingController();
    final category = TextEditingController(text: store.categories.isEmpty ? 'Блюда' : store.categories.first);
    final minutes = TextEditingController(text: '20');
    final calories = TextEditingController(text: '0');
    final scheme = prism.Theme.of(context).colorScheme;
    await prism.showSheet<void>(context: context, builder: (sheetContext) => prism.Surface(color: scheme.surface, child: SafeArea(child: Padding(padding: const EdgeInsets.all(18), child: ListView(shrinkWrap: true, children: [
      _sheetHeading(scheme, 'Новое блюдо', 'Добавится в общее меню'),
      const SizedBox(height: 12),
      _formField(scheme, name, 'Название'),
      const SizedBox(height: 8),
      _formField(scheme, category, 'Категория'),
      const SizedBox(height: 8),
      Row(children: [Expanded(child: _formField(scheme, minutes, 'Минуты', keyboard: TextInputType.number)), const SizedBox(width: 8), Expanded(child: _formField(scheme, calories, 'Ккал', keyboard: TextInputType.number))]),
      const SizedBox(height: 8),
      _formField(scheme, ingredients, 'Ингредиенты через запятую', maxLines: 3),
      const SizedBox(height: 8),
      _formField(scheme, steps, 'Шаги через |', maxLines: 4),
      const SizedBox(height: 12),
      prism.TonalButton(size: prism.TonalButtonSize.bar, glyph: _plusGlyph, label: 'Добавить блюдо', onPressed: () async {
        if (name.text.trim().isEmpty) { _noticeOnce('Введи название блюда'); return; }
        await store.addDish(name: name.text, category: category.text.trim().isEmpty ? 'Блюда' : category.text.trim(), ingredients: ingredients.text, steps: steps.text, minutes: int.tryParse(minutes.text) ?? 20, calories: int.tryParse(calories.text) ?? 0);
        if (sheetContext.mounted) Navigator.of(sheetContext).pop();
        _noticeOnce('Блюдо добавлено в меню');
      }),
    ])))));
    name.dispose(); ingredients.dispose(); steps.dispose(); category.dispose(); minutes.dispose(); calories.dispose();
  }

  Widget _formField(prism.ColorScheme scheme, TextEditingController controller, String hint, {TextInputType? keyboard, int maxLines = 1}) => Container(padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 2), decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(15)), child: prism.TextField(controller: controller, keyboardType: keyboard, maxLines: maxLines, decoration: prism.InputDecoration(hintText: hint, contentPadding: const EdgeInsets.symmetric(vertical: 11))));

  Widget _sheetHeading(prism.ColorScheme scheme, String title, String subtitle) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: TextStyle(color: scheme.onSurface, fontSize: 21, fontWeight: FontWeight.w700)), const SizedBox(height: 4), Text(subtitle, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11))]);

  Widget _emptyState(prism.ColorScheme scheme, String title, String subtitle) => Padding(padding: const EdgeInsets.symmetric(vertical: 31), child: Column(children: [const Text('🍃', style: TextStyle(fontSize: 34)), const SizedBox(height: 8), Text(title, style: TextStyle(color: scheme.onSurface, fontSize: 14, fontWeight: FontWeight.w700)), const SizedBox(height: 4), Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 11, height: 1.4))]));

  Widget _sectionHeading(prism.ColorScheme scheme, String title, String trailing) => Row(children: [Expanded(child: Text(title, style: TextStyle(color: scheme.onSurface, fontSize: 16, fontWeight: FontWeight.w700))), if (trailing.isNotEmpty) Text(trailing, style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 10))]);

  Widget _filterPill(prism.ColorScheme scheme, String text, bool selected, VoidCallback onTap) => GestureDetector(onTap: onTap, child: Container(padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9), decoration: BoxDecoration(color: selected ? scheme.primary : scheme.surfaceContainerLow, borderRadius: BorderRadius.circular(30)), child: Center(child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: selected ? scheme.onPrimary : scheme.onSurfaceVariant, fontSize: 11, fontWeight: FontWeight.w600)))));

  Widget _circleAction(prism.ColorScheme scheme, String icon, VoidCallback action, {required String label}) => Semantics(button: true, label: label, child: GestureDetector(onTap: action, child: Container(width: 35, height: 35, alignment: Alignment.center, decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(13)), child: Text(icon, style: TextStyle(color: scheme.onSurface, fontSize: 17, fontWeight: FontWeight.w700)))));

  Widget _roundAction(prism.ColorScheme scheme, String icon, Future<void> Function() action, {required String label}) => Semantics(button: true, label: label, child: GestureDetector(onTap: () => action(), child: Container(width: 34, height: 34, alignment: Alignment.center, decoration: BoxDecoration(color: scheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(12)), child: Text(icon, style: TextStyle(color: scheme.onSurface, fontSize: 17, fontWeight: FontWeight.w600)))));

  Widget _smallAction(prism.ColorScheme scheme, String text, Future<void> Function() action) => GestureDetector(onTap: () => action(), child: Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9), decoration: BoxDecoration(color: scheme.primaryContainer, borderRadius: BorderRadius.circular(15)), child: Text(text, style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 10, fontWeight: FontWeight.w700))));

  Widget _textAction(prism.ColorScheme scheme, String text, Future<void> Function() action) => GestureDetector(onTap: () => action(), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5), child: Text(text, style: TextStyle(color: scheme.primary, fontSize: 10, fontWeight: FontWeight.w700))));

  int _daysUntil(String raw) {
    final date = DateTime.tryParse(raw);
    if (date == null) return 99999;
    final now = DateTime.now();
    return DateTime(date.year, date.month, date.day).difference(DateTime(now.year, now.month, now.day)).inDays;
  }

  String _str(Object? value, [String fallback = '']) => value == null ? fallback : '$value';
  int _int(Object? value) => value is num ? value.round() : int.tryParse('$value') ?? 0;
  double _num(Object? value) => value is num ? value.toDouble() : double.tryParse('$value') ?? 0;
  Map<String, dynamic> _map(Object? value) => value is Map ? value.map((k, v) => MapEntry('$k', v)) : <String, dynamic>{};
  List<String> _ingredients(Map<String, dynamic> dish) => _str(dish['ing']).split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
  String _key(String value) => value.trim().toLowerCase().replaceAll('ё', 'е');
  String _plural(int n, String one, String two, String many) => n % 10 == 1 && n % 100 != 11 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? two : many);
  String _quantity(double value) => value == value.roundToDouble() ? value.toInt().toString() : value.toStringAsFixed(1);
  String _dayString(DateTime date) => '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
  String _weekday(int n) => const ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'][n - 1];
  String _month(int n) => const ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][n - 1];
  String _slotsLabel(String slot) => const {'b': 'Завтрак', 'l': 'Обед', 'd': 'Ужин', 's': 'Перекус'}[slot] ?? slot;
  String _emojiFor(String name) {
    if (name.contains('котлет') || name.contains('мяс') || name.contains('кур')) return '🍗';
    if (name.contains('суп') || name.contains('борщ')) return '🥣';
    if (name.contains('паст') || name.contains('лапш')) return '🍝';
    if (name.contains('рыб') || name.contains('форел') || name.contains('кревет')) return '🐟';
    if (name.contains('картоф')) return '🥔';
    if (name.contains('греч') || name.contains('рис')) return '🍚';
    if (name.contains('салат')) return '🥗';
    if (name.contains('яич') || name.contains('омлет')) return '🍳';
    if (name.contains('соус')) return '🫙';
    if (name.contains('компот') || name.contains('морс') || name.contains('чай')) return '🫖';
    if (name.contains('торт') || name.contains('пирог') || name.contains('булоч')) return '🥧';
    return '🍽️';
  }
}

const _menuGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M4 5H20 M4 12H20 M4 19H20')]);
const _cartGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M3 4H5L7.5 17H19L21 8H6 M9 21H9.1 M17 21H17.1')]);
const _fridgeGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M5 3H19V21H5Z M5 11H19 M8 7V8 M8 14V17')]);
const _planGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M5 4H19V21H5Z M8 2V6 M16 2V6 M5 9H19 M8 12H10 M13 12H16 M8 16H10')]);
const _accountGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M12 12A4 4 0 1 0 12 4A4 4 0 1 0 12 12 M4 21C4 17 7 15 12 15C17 15 20 17 20 21Z')]);
const _plusGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M12 5V19 M5 12H19')]);
const _mailGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M3 6H21V19H3Z M3 7L12 14L21 7')]);
const _cloudGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M6 18H18A4 4 0 0 0 18 10A6 6 0 0 0 6.5 9A4.5 4.5 0 0 0 6 18Z')]);
const _importGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M12 3V15 M7 10L12 15L17 10 M4 19H20')]);
const _exportGlyph = prism_icons.Glyph([prism_icons.GlyphPath('M12 21V9 M7 14L12 9L17 14 M4 5H20')]);
