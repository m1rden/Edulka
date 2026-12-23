import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'dart:io';

const _stateFileName = 'edulka-state.json';
const _tokenKey = 'edulka-yandex-oauth-token';
const _deviceKey = 'edulka-yandex-device-id-v1';
const _slots = <String, String>{
  'b': 'Завтрак',
  'l': 'Обед',
  'd': 'Ужин',
  's': 'Перекус',
};

const _dishFields = <String, String>{
  'id': 'id', 'name': 'n', 'cat': 'c', 'min': 't', 'kcal': 'k',
  'taste': 'tg', 'ing': 'ing', 'steps': 'st', 'serv': 'b', 'size': 'ps',
  'timeByPortions': 'timeByPortions', 'timeMultiplier': 'timeMultiplier',
  'icon': 'ic', 'photo': 'img', 'zoom': 'iz', 'px': 'ix', 'py': 'iy',
  'fit': 'ifit', 'bg': 'ibg', 'ts': 'ts', 'del': 'd',
};
const _foodFields = <String, String>{
  'id': 'id', 'name': 'n', 'qty': 'q', 'unit': 'u', 'max': 'mx',
  'min': 'mn', 'until': 'x', 'where': 'loc', 'photo': 'img',
  'zoom': 'iz', 'px': 'ix', 'py': 'iy', 'fit': 'ifit', 'bg': 'ibg',
  'ts': 'ts', 'del': 'd',
};
const _shopFields = <String, String>{'id': 'id', 'name': 'n', 'ts': 'ts', 'del': 'd'};
const _orderFields = <String, String>{
  'id': 'id', 'items': 'c', 'at': 'at', 'by': 'by', 'st': 'st',
  'ts': 'ts', 'del': 'd', 'cookTs': 'cookTs', 'cookStep': 'cookStep',
};

Map<String, dynamic> _map(Object? value) => value is Map
    ? value.map((key, value) => MapEntry(key.toString(), value))
    : <String, dynamic>{};
List<Map<String, dynamic>> _asMapList(Object? value) => value is List
    ? value.whereType<Map>().map((item) => _map(item)).toList()
    : <Map<String, dynamic>>[];
String _string(Object? value, [String fallback = '']) =>
    value == null ? fallback : value.toString();
int _int(Object? value, [int fallback = 0]) =>
    value is num ? value.round() : int.tryParse('$value') ?? fallback;

class EdulkaStore extends ChangeNotifier {
  EdulkaStore._(this._data, this._secureStorage, {bool testMode = false})
      : _testMode = testMode;

  EdulkaStore.forTest({required Map<String, dynamic> state})
      : _data = _normalizeLocal(state),
        _secureStorage = const FlutterSecureStorage(),
        _testMode = true;

  final bool _testMode;
  final FlutterSecureStorage _secureStorage;
  final http.Client _http = http.Client();
  final Random _random = Random.secure();
  Map<String, dynamic> _data;
  bool syncing = false;
  String syncMessage = '';
  DateTime? lastSync;
  bool ready = true;

  List<Map<String, dynamic>> get dishes => _asMapList(_data['dishes'])
      .where((dish) => dish['d'] != 1 && dish['d'] != true)
      .toList();
  List<Map<String, dynamic>> get fridge => _asMapList(_data['fridge'])
      .where((food) => food['d'] != 1 && food['d'] != true)
      .toList();
  List<Map<String, dynamic>> get shopping => _asMapList(_data['shop'])
      .where((item) => item['d'] != 1 && item['d'] != true)
      .toList();
  List<Map<String, dynamic>> get orders => _asMapList(_data['orders'])
      .where((order) => order['d'] != 1 && order['d'] != true)
      .toList();
  List<String> get categories =>
      (_data['cats'] as List? ?? const ['Блюда']).map((e) => '$e').toList();
  Map<String, dynamic> get cart => _map(_data['cart']);
  Map<String, dynamic> get plan => _map(_data['plan']);
  String get role => _string(_data['role'], 'guest');
  bool get isCook => role == 'admin';
  String get displayName {
    final name = _string(isCook ? _data['cookName'] : _data['guest']).trim();
    return name.isEmpty ? (isCook ? 'Повар' : 'Гость') : name;
  }
  String get themeMode => _string(_data['tmode'], 'yapkg');
  int get hue => _int(_data['hue'], 262);
  double get cornerRadius => (_data['rad'] as num?)?.toDouble() ?? 26;
  String? get syncTimeLabel => lastSync == null
      ? null
      : '${lastSync!.hour.toString().padLeft(2, '0')}:${lastSync!.minute.toString().padLeft(2, '0')}';

  static Future<EdulkaStore> create() async {
    const secureStorage = FlutterSecureStorage();
    final directory = await getApplicationDocumentsDirectory();
    final file = File('${directory.path}/$_stateFileName');
    Map<String, dynamic> data;
    if (await file.exists()) {
      try {
        data = _normalizeLocal(_map(jsonDecode(await file.readAsString())));
      } catch (_) {
        data = await _defaults();
      }
    } else {
      data = _normalizeLocal(await _defaults());
      await file.writeAsString(jsonEncode(data), flush: true);
    }
    return EdulkaStore._(data, secureStorage);
  }

  static Future<Map<String, dynamic>> _defaults() async {
    final menu = jsonDecode(await rootBundle.loadString('assets/default_menu.json')) as List;
    final dishes = menu.map((item) => _map(item)).toList();
    final today = DateTime.now();
    final rawFoods = <List<Object>>[
      ['Куриное филе', 800, 'г', 1000, 300, 3, 'fr'],
      ['Фарш говяжий', 500, 'г', 800, 300, 2, 'fr'],
      ['Яйца', 8, 'шт', 10, 3, 12, 'fr'],
      ['Молоко', 1000, 'мл', 1000, 300, 1, 'fr'],
      ['Картофель', 2500, 'г', 3000, 800, 20, 'fr'],
      ['Лук', 5, 'шт', 6, 2, 25, 'fr'],
      ['Макароны', 400, 'г', 900, 200, 300, 'fr'],
      ['Сыр', 150, 'г', 400, 100, 5, 'fr'],
      ['Сливки', 100, 'мл', 300, 100, -1, 'fr'],
      ['Гречневая крупа', 300, 'г', 900, 200, 300, 'fr'],
      ['Креветки', 400, 'г', 600, 200, 90, 'fz'],
      ['Стейк форели', 2, 'шт', 4, 1, 60, 'fz'],
      ['Фарш куриный', 600, 'г', 800, 250, 45, 'fz'],
    ];
    final fridge = rawFoods.indexed.map((entry) {
      final (index, item) = entry;
      return <String, dynamic>{
        'id': 'f$index', 'n': item[0], 'q': item[1], 'u': item[2],
        'mx': item[3], 'mn': item[4],
        'x': _dayString(today.add(Duration(days: item[5] as int))),
        'loc': item[6], 'ts': 0,
      };
    }).toList();
    return <String, dynamic>{
      'version': 1, 'role': 'guest', 'guest': '', 'cookName': '',
      'dishes': dishes, 'fridge': fridge, 'shop': <Map<String, dynamic>>[],
      'orders': <Map<String, dynamic>>[], 'cart': <String, dynamic>{},
      'plan': <String, dynamic>{}, 'cats': <String>[
        'Блюда', 'Гарниры', 'Котлеты', 'Супы', 'Топпинг', 'Напитки',
      ],
      'catIc': <String, dynamic>{}, 'cu': 0,
      'foodCatalog': <String>[], 'tmode': 'yapkg', 'hue': 262, 'rad': 26,
    };
  }

  static String _dayString(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';

  static Map<String, dynamic> _normalizeLocal(Map<String, dynamic> source) {
    final data = Map<String, dynamic>.from(source);
    data['dishes'] = _normalizeRows(data['dishes'], _dishFields);
    data['fridge'] = _normalizeRows(data['fridge'], _foodFields);
    data['shop'] = _normalizeRows(data['shop'], _shopFields);
    data['orders'] = _normalizeRows(data['orders'], _orderFields);
    data['cart'] = _map(data['cart']);
    data['plan'] = _map(data['plan']);
    data['cats'] = (data['cats'] as List?)?.map((e) => '$e').toList() ??
        <String>['Блюда', 'Гарниры', 'Котлеты', 'Супы', 'Топпинг', 'Напитки'];
    data['foodCatalog'] = data['foodCatalog'] is List ? data['foodCatalog'] : <String>[];
    data['role'] = data['role'] == 'admin' ? 'admin' : 'guest';
    return data;
  }

  static List<Map<String, dynamic>> _normalizeRows(Object? source, Map<String, String> fields) {
    return _asMapList(source).map((row) {
      final result = Map<String, dynamic>.from(row);
      for (final entry in fields.entries) {
        if (entry.key != entry.value && row.containsKey(entry.key)) {
          result[entry.value] = row[entry.key];
          result.remove(entry.key);
        }
      }
      result['id'] = _string(result['id'], 'id-${DateTime.now().microsecondsSinceEpoch}');
      result['ts'] = _int(result['ts']);
      return result;
    }).toList();
  }

  Future<void> _persist() async {
    if (_testMode) {
      notifyListeners();
      return;
    }
    final directory = await getApplicationDocumentsDirectory();
    await File('${directory.path}/$_stateFileName').writeAsString(jsonEncode(_data), flush: true);
    notifyListeners();
  }

  Future<void> saveCloudToken(String token) async {
    final cleaned = token.trim().replaceFirst(RegExp(r'^(OAuth|Bearer)\s+', caseSensitive: false), '');
    if (cleaned.isEmpty) {
      await _secureStorage.delete(key: _tokenKey);
    } else {
      await _secureStorage.write(key: _tokenKey, value: cleaned);
    }
    notifyListeners();
  }

  Future<String> readCloudToken() async => await _secureStorage.read(key: _tokenKey) ?? '';

  Future<void> setRole(String value) async {
    _data['role'] = value == 'admin' ? 'admin' : 'guest';
    await _persist();
  }

  Future<void> setName(String value) async {
    _data[isCook ? 'cookName' : 'guest'] = value.trim();
    await _persist();
  }

  Future<void> setTheme(String value) async {
    _data['tmode'] = value;
    await _persist();
  }

  Future<void> setHue(int value) async {
    _data['hue'] = value.clamp(0, 359);
    await _persist();
  }

  Future<void> addDish({
    required String name,
    required String category,
    required String ingredients,
    required String steps,
    int minutes = 20,
    int calories = 0,
  }) async {
    final now = DateTime.now().millisecondsSinceEpoch;
    _data['dishes'] = <Map<String, dynamic>>[
      <String, dynamic>{
        'id': 'd${_randomId()}', 'n': name.trim(), 'c': category,
        't': minutes, 'k': calories, 'tg': '', 'ing': ingredients.trim(),
        'st': steps.trim(), 'b': 2, 'ts': now,
      },
      ..._asMapList(_data['dishes']),
    ];
    if (!categories.contains(category)) {
      _data['cats'] = <String>[...categories, category];
      _data['cu'] = now;
    }
    await _persist();
  }

  Future<void> changeCart(String dishId, int delta) async {
    final cart = _map(_data['cart']);
    final next = _int(cart[dishId]) + delta;
    if (next <= 0) {
      cart.remove(dishId);
    } else {
      cart[dishId] = next;
    }
    _data['cart'] = cart;
    await _persist();
  }

  int cartCountFor(String id) => _int(cart[id]);
  int get cartCount => cart.values.fold(0, (sum, value) => sum + _int(value));

  Future<void> submitOrder() async {
    if (cart.isEmpty) return;
    final now = DateTime.now();
    _data['orders'] = <Map<String, dynamic>>[
      <String, dynamic>{
        'id': 'o${_randomId()}', 'c': Map<String, dynamic>.from(cart),
        'at': '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}',
        'by': _string(_data['guest']).trim().isEmpty ? 'Гость' : _data['guest'],
        'st': 'new', 'ts': now.millisecondsSinceEpoch,
      },
      ..._asMapList(_data['orders']),
    ];
    _data['cart'] = <String, dynamic>{};
    await _persist();
  }

  Future<void> setOrderStatus(String orderId, String status) async {
    final now = DateTime.now().millisecondsSinceEpoch;
    final order = (_data['orders'] as List).whereType<Map>().firstWhere((entry) => entry['id'] == orderId);
    order['st'] = status;
    order['ts'] = now;
    if (status == 'cook') order['cookTs'] = now;
    await _persist();
  }

  Future<void> addFood({
    required String name,
    required double quantity,
    required String unit,
    required DateTime expiry,
    required String location,
  }) async {
    final now = DateTime.now().millisecondsSinceEpoch;
    _data['fridge'] = <Map<String, dynamic>>[
      <String, dynamic>{
        'id': 'f${_randomId()}', 'n': name.trim(), 'q': quantity,
        'u': unit.trim().isEmpty ? 'шт' : unit.trim(),
        'mx': max(quantity, 1), 'mn': 0, 'x': _dayString(expiry),
        'loc': location, 'ts': now,
      },
      ..._asMapList(_data['fridge']),
    ];
    await _persist();
  }

  Future<void> changeFoodQuantity(String id, double delta) async {
    final food = _asMapList(_data['fridge']).firstWhere((entry) => entry['id'] == id);
    final next = max(0, (_number(food['q']) + delta));
    food['q'] = next;
    food['ts'] = DateTime.now().millisecondsSinceEpoch;
    if (next == 0) food['d'] = 1;
    await _persist();
  }

  Future<void> deleteFood(String id) async {
    final row = _asMapList(_data['fridge']).firstWhere((entry) => entry['id'] == id);
    row['d'] = 1;
    row['ts'] = DateTime.now().millisecondsSinceEpoch;
    await _persist();
  }

  Future<void> addShopping(String name) async {
    final clean = name.trim();
    if (clean.isEmpty) return;
    final existing = shopping.any((row) => _string(row['n']).toLowerCase() == clean.toLowerCase());
    if (existing) return;
    _data['shop'] = <Map<String, dynamic>>[
      <String, dynamic>{'id': 's${_randomId()}', 'n': clean, 'ts': DateTime.now().millisecondsSinceEpoch},
      ..._asMapList(_data['shop']),
    ];
    await _persist();
  }

  Future<void> deleteShopping(String id) async {
    final row = _asMapList(_data['shop']).firstWhere((entry) => entry['id'] == id);
    row['d'] = 1;
    row['ts'] = DateTime.now().millisecondsSinceEpoch;
    await _persist();
  }

  Future<void> addToShoppingFromRecipe(Map<String, dynamic> dish) async {
    final ingredients = _string(dish['ing']).split(',').map((e) => e.trim()).where((e) => e.isNotEmpty);
    final current = shopping.map((e) => _string(e['n']).toLowerCase()).toSet();
    final now = DateTime.now().millisecondsSinceEpoch;
    final rows = <Map<String, dynamic>>[];
    for (final ingredient in ingredients) {
      final normalized = _ingredientName(ingredient);
      if (normalized.isEmpty || current.contains(normalized.toLowerCase())) continue;
      current.add(normalized.toLowerCase());
      rows.add(<String, dynamic>{'id': 's${_randomId()}', 'n': normalized, 'ts': now});
    }
    if (rows.isEmpty) return;
    _data['shop'] = <Map<String, dynamic>>[...rows, ..._asMapList(_data['shop'])];
    await _persist();
  }

  Future<void> setPlanMeal(String date, String slot, String dishId, {bool remove = false}) async {
    final all = _map(_data['plan']);
    final day = _map(all[date]);
    final current = (day[slot] as List? ?? const []).map((e) => '$e').toList();
    if (remove) {
      current.remove(dishId);
    } else if (!current.contains(dishId)) {
      current.add(dishId);
    }
    final ts = max(DateTime.now().millisecondsSinceEpoch, _int(day['ts']) + 1);
    day[slot] = current;
    day['ts'] = ts;
    final stamps = _map(day['stamps'])..[slot] = ts;
    day['stamps'] = stamps;
    day['empty'] = _slots.keys.every((key) => (day[key] as List? ?? const []).isEmpty);
    all[date] = day;
    _data['plan'] = all;
    await _persist();
  }

  Future<void> planToShopping() async {
    final ids = <String>{};
    for (final day in plan.values) {
      final map = _map(day);
      for (final slot in _slots.keys) {
        ids.addAll((map[slot] as List? ?? const []).map((id) => '$id'));
      }
    }
    for (final id in ids) {
      final dish = findDish(id);
      if (dish != null) await addToShoppingFromRecipe(dish);
    }
  }

  Map<String, dynamic>? findDish(String id) {
    for (final dish in _asMapList(_data['dishes'])) {
      if (dish['id'] == id && dish['d'] != 1 && dish['d'] != true) return dish;
    }
    return null;
  }

  Future<void> importSnapshot(Map<String, dynamic> incoming) async {
    final hasWrappedState = incoming['version'] == 1 && incoming['dishes'] is List;
    if (hasWrappedState) {
      _data = _normalizeLocal(incoming);
    } else {
      final data = _toInternalSnapshot(incoming);
      _mergeSnapshot(data);
    }
    final photos = _map(incoming['_photos']);
    if (photos.isNotEmpty) {
      for (final entries in <List<Map<String, dynamic>>>[
        _asMapList(_data['dishes']), _asMapList(_data['fridge']),
      ]) {
        for (final item in entries) {
          final ref = _string(item['img']);
          if (!ref.startsWith('@idb:')) continue;
          final blob = photos[ref.substring(5)];
          if (blob is String && blob.startsWith('data:')) item['img'] = blob;
        }
      }
    }
    await _persist();
  }

  Map<String, dynamic> exportSnapshot() => <String, dynamic>{
    ..._pack(),
    'exportedAt': DateTime.now().toUtc().toIso8601String(),
    '_photos': <String, dynamic>{},
  };

  String exportJson() => const JsonEncoder.withIndent('  ').convert(exportSnapshot());

  Future<void> importBytes(List<int> bytes) async {
    await importSnapshot(_map(jsonDecode(utf8.decode(bytes))));
  }

  Future<void> mergeCloudSnapshot(Map<String, dynamic> incoming) async {
    _mergeSnapshot(_toInternalSnapshot(incoming));
    await _persist();
  }

  Map<String, dynamic> _toInternalSnapshot(Map<String, dynamic> raw) {
    final result = <String, dynamic>{
      'dishes': _normalizeRows(raw['dishes'] ?? raw['d'], _dishFields),
      'fridge': _normalizeRows(raw['fridge'] ?? raw['f'], _foodFields),
      'shop': _normalizeRows(raw['shop'] ?? raw['s'], _shopFields),
      'orders': _normalizeRows(raw['orders'] ?? raw['o'], _orderFields),
      'foodCatalog': raw['foodCatalog'] is List ? raw['foodCatalog'] : <String>[],
      'cats': raw['cats'], 'cu': _int(raw['cu']),
      'plan': _map(raw['plan'] ?? raw['p']),
      'rad': raw['rad'], 'tmode': raw['tmode'], 'hue': raw['hue'],
      'hueBy': raw['hueBy'], 'catIc': raw['catIc'],
    };
    return result;
  }

  void _mergeSnapshot(Map<String, dynamic> incoming) {
    for (final key in ['dishes', 'fridge', 'shop', 'orders']) {
      final current = _asMapList(_data[key]);
      final byId = <String, Map<String, dynamic>>{
        for (final item in current) _string(item['id']): item,
      };
      for (final item in _asMapList(incoming[key])) {
        final id = _string(item['id']);
        if (id.isEmpty) continue;
        final existing = byId[id];
        if (existing == null || _int(item['ts']) > _int(existing['ts']) ||
            (_int(item['ts']) == _int(existing['ts']) &&
                jsonEncode(item).compareTo(jsonEncode(existing)) > 0)) {
          byId[id] = item;
        }
      }
      _data[key] = byId.values.toList();
    }
    _data['foodCatalog'] = <String>{
      ...(_data['foodCatalog'] as List? ?? const []).map((e) => '$e'),
      ...(incoming['foodCatalog'] as List? ?? const []).map((e) => '$e'),
    }.toList();
    if (incoming['cats'] is List && _int(incoming['cu']) > _int(_data['cu'])) {
      _data['cats'] = (incoming['cats'] as List).map((e) => '$e').toList();
      _data['cu'] = incoming['cu'];
    }
    final incomingPlan = _map(incoming['plan']);
    final localPlan = _map(_data['plan']);
    for (final entry in incomingPlan.entries) {
      final localDay = _map(localPlan[entry.key]);
      final newDay = _map(entry.value);
      final newStamps = _map(newDay['stamps']);
      final oldStamps = _map(localDay['stamps']);
      for (final slot in _slots.keys) {
        final newItems = newDay[slot];
        if (newItems is! List) continue;
        final newTs = _int(newStamps[slot] ?? newDay['ts']);
        final oldTs = _int(oldStamps[slot] ?? localDay['ts']);
        final oldItems = (localDay[slot] as List? ?? const []).map((e) => '$e').toList();
        if (newTs > oldTs || !localDay.containsKey(slot)) {
          localDay[slot] = newItems.map((e) => '$e').toList();
          oldStamps[slot] = newTs;
        } else if (newTs == oldTs) {
          localDay[slot] = <String>{...oldItems, ...newItems.map((e) => '$e')}.toList()..sort();
        }
      }
      localDay['stamps'] = oldStamps;
      localDay['ts'] = max(_int(localDay['ts']), _int(newDay['ts']));
      localDay['empty'] = _slots.keys.every((slot) => (localDay[slot] as List? ?? const []).isEmpty);
      localPlan[entry.key] = localDay;
    }
    _data['plan'] = localPlan;
    if (incoming['rad'] != null) _data['rad'] = incoming['rad'];
    if (incoming['tmode'] is String) _data['tmode'] = incoming['tmode'];
    if (incoming['hue'] is num) _data['hue'] = incoming['hue'];
    if (incoming['hueBy'] is Map) _data['hueBy'] = incoming['hueBy'];
    if (incoming['catIc'] is Map) _data['catIc'] = incoming['catIc'];
  }

  Map<String, dynamic> _pack() => <String, dynamic>{
    'v': 2,
    'ts': DateTime.now().millisecondsSinceEpoch,
    'dishes': _asMapList(_data['dishes']).map((row) => _toCloud(row, _dishFields)).toList(),
    'fridge': _asMapList(_data['fridge']).map((row) => _toCloud(row, _foodFields)).toList(),
    'shop': _asMapList(_data['shop']).map((row) => _toCloud(row, _shopFields)).toList(),
    'orders': _asMapList(_data['orders']).map((row) => _toCloud(row, _orderFields)).toList(),
    'foodCatalog': _data['foodCatalog'] ?? <String>[],
    'cats': _data['cats'], 'cu': _data['cu'], 'rad': _data['rad'],
    'tmode': _data['tmode'], 'hue': _data['hue'],
    'hueBy': _data['hueBy'] ?? <String, dynamic>{}, 'plan': _data['plan'],
  };

  Map<String, dynamic> _toCloud(Map<String, dynamic> row, Map<String, String> fields) {
    final inverse = <String, String>{for (final entry in fields.entries) entry.value: entry.key};
    return row.map((key, value) => MapEntry(inverse[key] ?? key, value));
  }

  Future<void> syncYandex() async {
    final token = await readCloudToken();
    if (token.isEmpty) throw StateError('Сначала сохраните OAuth-токен Яндекс.Диска.');
    if (syncing) return;
    syncing = true;
    syncMessage = 'Соединяемся с Яндекс.Диском…';
    notifyListeners();
    try {
      final prefs = await _devicePrefs();
      var deviceId = prefs;
      var root = 'app:/edulka-sync';
      try {
        await _syncAtRoot(token, root, deviceId);
      } on YandexDiskException catch (error) {
        if (error.status != 403) rethrow;
        root = 'disk:/edulka-sync';
        await _syncAtRoot(token, root, deviceId);
      }
      lastSync = DateTime.now();
      syncMessage = 'Синхронизация завершена · $syncTimeLabel';
      await _persist();
    } catch (error) {
      syncMessage = _safeSyncError(error);
      rethrow;
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  Future<String> _devicePrefs() async {
    // device ID is non-secret; secure storage is used to keep it out of exports too.
    var id = await _secureStorage.read(key: _deviceKey);
    if (id == null || id.isEmpty) {
      id = List<String>.generate(16, (_) => _random.nextInt(16).toRadixString(16)).join();
      await _secureStorage.write(key: _deviceKey, value: id);
    }
    return id;
  }

  Future<void> _syncAtRoot(String token, String root, String id) async {
    final deviceDir = '$root/devices';
    await _ensureDir(token, root);
    await _ensureDir(token, deviceDir);
    final ownPath = '$deviceDir/$id.json';
    try {
      _mergeSnapshot(_toInternalSnapshot(await _getJson(token, ownPath)));
    } on YandexDiskException catch (error) {
      if (error.status != 404) rethrow;
      // Migrate the pre-device-snapshot file if it is present.
      for (final legacy in const ['app:/kitchen-sync.json', 'disk:/kitchen-sync.json']) {
        try {
          _mergeSnapshot(_toInternalSnapshot(await _getJson(token, legacy)));
          break;
        } on YandexDiskException catch (legacyError) {
          if (legacyError.status != 404 && legacyError.status != 403) rethrow;
        }
      }
    }
    final files = await _list(token, deviceDir);
    final peers = files
        .where((item) => item['type'] == 'file' && item['name'] != '$id.json' &&
            RegExp(r'^[a-f0-9-]+\.json$', caseSensitive: false).hasMatch(_string(item['name'])))
        .toList()
      ..sort((a, b) => _string(a['name']).compareTo(_string(b['name'])));
    for (final peer in peers) {
      final path = '$deviceDir/${peer['name']}';
      _mergeSnapshot(_toInternalSnapshot(await _getJson(token, path)));
    }
    await _putJson(token, ownPath, _pack());
  }

  Future<void> _ensureDir(String token, String path) async {
    final uri = _resourceUri(path);
    final response = await _http.put(uri, headers: _headers(token));
    if (response.statusCode == 201 || response.statusCode == 200 || response.statusCode == 409) return;
    throw YandexDiskException(response.statusCode, 'Создание каталога: ${response.body}');
  }

  Future<List<Map<String, dynamic>>> _list(String token, String path) async {
    final items = <Map<String, dynamic>>[];
    var offset = 0;
    var total = 1;
    while (offset < total) {
      final uri = _resourceUri(path).replace(queryParameters: {
        'path': path, 'limit': '100', 'offset': '$offset',
      });
      final response = await _request(token, uri);
      final data = _map(jsonDecode(response.body));
      final embedded = _map(data['_embedded']);
      final page = _asMapList(embedded['items']);
      items.addAll(page);
      total = _int(embedded['total'], items.length);
      if (page.isEmpty) break;
      offset += page.length;
    }
    return items;
  }

  Future<Map<String, dynamic>> _getJson(String token, String path) async {
    final response = await _request(token, _resourceUri(path, endpoint: 'download'));
    final href = _string(_map(jsonDecode(response.body))['href']);
    if (!href.startsWith('https://')) throw const FormatException('Yandex Disk returned an invalid download URL.');
    final file = await _http.get(Uri.parse(href));
    if (file.statusCode < 200 || file.statusCode >= 300) {
      throw YandexDiskException(file.statusCode, 'Downloading $path');
    }
    return _map(jsonDecode(utf8.decode(file.bodyBytes)));
  }

  Future<void> _putJson(String token, String path, Map<String, dynamic> payload) async {
    final link = await _request(token, _resourceUri(path, endpoint: 'upload').replace(queryParameters: {
      'path': path, 'overwrite': 'true',
    }));
    final href = _string(_map(jsonDecode(link.body))['href']);
    if (!href.startsWith('https://')) throw const FormatException('Yandex Disk returned an invalid upload URL.');
    final body = utf8.encode(jsonEncode(payload));
    final response = await _http.put(Uri.parse(href), headers: {'Content-Type': 'application/json'}, body: body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw YandexDiskException(response.statusCode, 'Uploading $path');
    }
  }

  Future<http.Response> _request(String token, Uri uri) async {
    final response = await _http.get(uri, headers: _headers(token));
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw YandexDiskException(response.statusCode, response.body);
    }
    return response;
  }

  Uri _resourceUri(String path, {String endpoint = ''}) => Uri.https(
    'cloud-api.yandex.net',
    '/v1/disk/resources${endpoint.isEmpty ? '' : '/$endpoint'}',
    endpoint.isEmpty ? {'path': path} : {'path': path},
  );

  Map<String, String> _headers(String token) => <String, String>{
    'Authorization': 'OAuth $token', 'Accept': 'application/json',
  };

  String _safeSyncError(Object error) {
    if (error is YandexDiskException) {
      return switch (error.status) {
        401 => 'Яндекс.Диск отклонил токен. Проверьте его и попробуйте снова.',
        403 => 'У токена нет доступа к этой папке Яндекс.Диска.',
        404 => 'Файл синхронизации не найден — создадим новый при первой синхронизации.',
        _ => 'Ошибка Яндекс.Диска (HTTP ${error.status}).',
      };
    }
    final message = error.toString().replaceAll(RegExp(r'\s+'), ' ');
    return 'Синхронизация не выполнена: ${message.substring(0, min(160, message.length))}';
  }

  Future<void> importFile(File file) async {
    final incoming = _map(jsonDecode(await file.readAsString()));
    await importSnapshot(incoming);
    syncMessage = 'Данные импортированы.';
    notifyListeners();
  }

  Future<File> exportFile() async {
    final directory = await getApplicationDocumentsDirectory();
    final file = File('${directory.path}/edulka-${_dayString(DateTime.now())}.json');
    await file.writeAsString(jsonEncode(exportSnapshot()), flush: true);
    return file;
  }

  String _randomId() => List<String>.generate(22, (_) => _random.nextInt(16).toRadixString(16)).join();

  double _number(Object? value) => value is num ? value.toDouble() : double.tryParse('$value') ?? 0;

  static String _ingredientName(String raw) => raw
      .replaceFirst(RegExp(r'\s+\d+(?:[.,]\d+)?\s*(?:г|кг|мг|мл|л|шт\.?|зубч\.?|ч\.\s*л\.?|ст\.\s*л\.?)?\s*$', caseSensitive: false), '')
      .trim();

  @override
  void dispose() {
    _http.close();
    super.dispose();
  }
}

class YandexDiskException implements Exception {
  const YandexDiskException(this.status, this.body);
  final int status;
  final String body;
  @override
  String toString() => 'Yandex Disk HTTP $status: $body';
}
