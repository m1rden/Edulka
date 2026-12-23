import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/prism_ui.dart' as prism;

import 'package:edulka_mobile/data/edulka_store.dart';
import 'package:edulka_mobile/main.dart';

void main() {
  EdulkaStore makeStore() => EdulkaStore.forTest(state: {
    'version': 1,
    'role': 'guest',
    'guest': 'Аня',
    'cookName': 'Даня',
    'cats': ['Блюда', 'Гарниры'],
    'dishes': [
      {
        'id': 'd0', 'n': 'Гречка', 'c': 'Гарниры', 't': 20, 'k': 190,
        'ing': 'гречневая крупа 200 г, вода 400 мл',
        'st': 'Промыть крупу|Сварить под крышкой', 'b': 2, 'ts': 1,
      },
    ],
    'fridge': [
      {
        'id': 'f0', 'n': 'Молоко', 'q': 900, 'u': 'мл', 'mx': 1000,
        'mn': 300, 'x': '2030-01-01', 'loc': 'fr', 'ts': 1,
      },
    ],
    'shop': [], 'orders': [], 'cart': {}, 'plan': {},
    'foodCatalog': [], 'tmode': 'yapkg', 'hue': 262, 'rad': 26,
  });

  testWidgets('renders Edulka menu and native Prism navigation', (tester) async {
    final store = makeStore();
    await tester.pumpWidget(prism.PrismApp(
      title: 'Едулька',
      theme: prism.ThemeData(colorScheme: prism.ColorScheme.fromSeed(seedColor: const Color(0xFF87974A))),
      home: HomeMenuShell(store: store),
      debugShowCheckedModeBanner: false,
    ));

    expect(find.text('Гречка'), findsWidgets);
    expect(find.text('ДОМАШНЯЯ КУХНЯ'), findsOneWidget);
    expect(find.text('Меню'), findsWidgets);
  });

  testWidgets('opens pantry and shows the same Edulka stock record', (tester) async {
    final store = makeStore();
    await tester.pumpWidget(prism.PrismApp(
      title: 'Едулька',
      theme: prism.ThemeData(colorScheme: prism.ColorScheme.fromSeed(seedColor: const Color(0xFF87974A))),
      home: HomeMenuShell(store: store),
      debugShowCheckedModeBanner: false,
    ));

    await tester.tap(find.text('Запасы'));
    await tester.pumpAndSettle();
    expect(find.text('Молоко'), findsOneWidget);
    expect(find.text('В холодильнике'), findsOneWidget);
  });

  test('order status, pantry quantity and tombstones persist in the store', () async {
    final store = makeStore();
    await store.changeCart('d0', 2);
    expect(store.cartCountFor('d0'), 2);
    await store.submitOrder();
    expect(store.cartCount, 0);
    expect(store.orders.single['st'], 'new');
    final orderId = store.orders.single['id'] as String;
    await store.setOrderStatus(orderId, 'taken');
    expect(store.orders.single['st'], 'taken');

    await store.changeFoodQuantity('f0', -600);
    expect(store.fridge.single['q'], 300);
    await store.deleteFood('f0');
    expect(store.fridge, isEmpty);

    await store.addShopping('Хлеб');
    final shoppingId = store.shopping.single['id'] as String;
    await store.deleteShopping(shoppingId);
    expect(store.shopping, isEmpty);
  });
}
