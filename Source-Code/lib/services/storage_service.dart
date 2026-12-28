import 'package:shared_preferences/shared_preferences.dart';

/// Offline-first key/value storage abstraction.
abstract class StorageService {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> remove(String key);
}

/// SharedPreferences-backed implementation for Android and web.
class SharedPrefsStorage implements StorageService {
  SharedPrefsStorage(this._prefs);

  final SharedPreferences _prefs;

  static Future<SharedPrefsStorage> create() async {
    return SharedPrefsStorage(await SharedPreferences.getInstance());
  }

  @override
  Future<String?> read(String key) async => _prefs.getString(key);

  @override
  Future<void> write(String key, String value) async =>
      _prefs.setString(key, value);

  @override
  Future<void> remove(String key) async => _prefs.remove(key);
}

/// Deterministic in-memory implementation for unit and widget tests.
class InMemoryStorage implements StorageService {
  final Map<String, String> _values = <String, String>{};

  @override
  Future<String?> read(String key) async => _values[key];

  @override
  Future<void> write(String key, String value) async {
    _values[key] = value;
  }

  @override
  Future<void> remove(String key) async {
    _values.remove(key);
  }

  void clear() => _values.clear();
}
