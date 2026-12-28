import 'package:flutter_test/flutter_test.dart';
import 'package:shopsense/models/app_settings.dart';
import 'package:shopsense/services/audio_cue_service.dart' show AudioCueService, TtsPort;
import 'package:shopsense/services/storage_service.dart';
import 'package:shopsense/state/app_state.dart';
import 'package:shopsense/state/shopping_list_controller.dart';

void main() {
  setUpAll(() => TestWidgetsFlutterBinding.ensureInitialized());

  test('Store controller seeds two stores and remembers the active one', () async {
    final storage = InMemoryStorage();
    final state = AppState(storage: storage, audioCue: FakeAudioCueService());
    addTearDown(state.dispose);
    await state.initialize();

    expect(state.store.stores.length, 2);
    expect(state.store.activeStore?.name, 'FreshMart Neighborhood');
    expect(state.list.items.length, 4);
    expect(state.list.pendingCount, 3);

    await state.selectStore(state.store.stores.last.id);
    expect(state.store.activeStore?.name, 'GreenValley Market');
    expect(state.store.activeStore?.visitCount, 2);

    final reloaded = AppState(storage: storage, audioCue: FakeAudioCueService());
    addTearDown(reloaded.dispose);
    await reloaded.initialize();
    expect(reloaded.store.activeStore?.name, 'GreenValley Market');
  });

  test('Adding an item auto-matches a remembered aisle', () async {
    final storage = InMemoryStorage();
    final state = AppState(storage: storage, audioCue: FakeAudioCueService());
    addTearDown(state.dispose);
    await state.initialize();

    final added = await state.list.addItem('  rice  ', state.store.activeStore);
    expect(added.name, 'rice'.trim());
    expect(added.aisleLabel, 'Aisle 3');
    expect(added.aisleId, 'fm-3');
  });

  test('Filters and explicit pickup confirmation update state', () async {
    final storage = InMemoryStorage();
    final state = AppState(storage: storage, audioCue: FakeAudioCueService());
    addTearDown(state.dispose);
    await state.initialize();

    state.list.setFilter(ListFilter.pickedUp);
    expect(state.list.visibleItems.length, 1);
    state.list.setFilter(ListFilter.pending);
    expect(state.list.visibleItems.length, 3);

    await state.list.setPickedUp('seed-milk', true);
    expect(state.list.pendingCount, 2);
    expect(state.list.pickedUpCount, 2);
  });

  test('Navigation starts with next optimized item and advances to arrival', () async {
    final storage = InMemoryStorage();
    final audio = FakeAudioCueService();
    final state = AppState(storage: storage, audioCue: audio);
    addTearDown(state.dispose);
    await state.initialize();

    final targetId = await state.navigation.startNext(
      store: state.store.activeStore,
      settings: state.settings.settings,
    );
    expect(targetId, 'seed-milk');
    expect(state.navigation.state.distanceMeters, 18);
    expect(audio.lastSpoken, contains('Milk'));
    expect(audio.lastSpoken, contains('18 metres'));

    for (var i = 0; i < 6; i += 1) {
      await state.navigation.advanceStep(
        meters: 3,
        store: state.store.activeStore,
        settings: state.settings.settings,
      );
    }
    expect(state.navigation.state.isArrived, isTrue);
    expect(state.navigation.state.distanceMeters, 0);

    await state.navigation.confirmPickup(
      store: state.store.activeStore,
      settings: state.settings.settings,
    );
    expect(state.list.pendingCount, 2);
    expect(state.navigation.activeItem?.id, 'seed-bread');
  });

  test('Settings persist and reset sample data', () async {
    final storage = InMemoryStorage();
    final state = AppState(storage: storage, audioCue: FakeAudioCueService());
    addTearDown(state.dispose);
    await state.initialize();

    await state.settings.update(const AppSettings(
      highContrast: true,
      speechRate: 1.3,
      themeMode: ThemeModeChoice.dark,
    ));
    expect(state.settings.settings.highContrast, isTrue);

    await state.resetSampleData();
    expect(state.settings.settings.highContrast, isFalse);
    expect(state.list.pendingCount, 3);
  });
}

class FakeAudioCueService extends AudioCueService {
  FakeAudioCueService() : super(tts: _NoopTts());
}

class _NoopTts implements TtsPort {
  @override
  Future<int> setLanguage(String language) async => 1;

  @override
  Future<int> setSpeechRate(double rate) async => 1;

  @override
  Future<int> setPitch(double pitch) async => 1;

  @override
  Future<int> setVolume(double volume) async => 1;

  @override
  Future<int> speak(String text) async => 1;

  @override
  Future<int> stop() async => 1;
}
