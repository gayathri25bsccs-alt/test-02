import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shopsense/app.dart';
import 'package:shopsense/core/constants/app_constants.dart';
import 'package:shopsense/services/audio_cue_service.dart' show AudioCueService, TtsPort;
import 'package:shopsense/services/storage_service.dart';

void main() {
  testWidgets('App loads seeded data and shows 4 bottom navigation destinations',
      (tester) async {
    final storage = InMemoryStorage();
    await tester.pumpWidget(ShopSenseApp(storage: storage, audioCue: FakeAudioCueService()));
    await tester.pumpAndSettle();

    expect(find.text(AppConstants.appName), findsOneWidget);
    expect(find.text('Guided Navigation'), findsOneWidget);
    expect(find.text('Navigate'), findsOneWidget);
    expect(find.text('List'), findsOneWidget);
    expect(find.text('Stores'), findsOneWidget);
    expect(find.text('Settings'), findsOneWidget);
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('Quick add bar adds an item and matches its aisle', (tester) async {
    final storage = InMemoryStorage();
    await tester.pumpWidget(ShopSenseApp(storage: storage, audioCue: FakeAudioCueService()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('List'));
    await tester.pumpAndSettle();
    expect(find.text('Shopping List'), findsOneWidget);

    await tester.enterText(find.byType(TextField).first, 'Coffee');
    await tester.tap(find.byIcon(Icons.add));
    await tester.pumpAndSettle();

    expect(find.textContaining('Added Coffee to Aisle 3'), findsOneWidget);
    expect(find.textContaining('Aisle 3'), findsWidgets);
  });

  testWidgets('Settings exposes the honest scope notice and high-contrast toggle',
      (tester) async {
    final storage = InMemoryStorage();
    await tester.pumpWidget(ShopSenseApp(storage: storage, audioCue: FakeAudioCueService()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Settings'));
    await tester.pumpAndSettle();

    expect(find.text('Scope notice'), findsOneWidget);
    expect(find.textContaining('does not read product labels'), findsOneWidget);
    expect(find.text('High-contrast mode'), findsOneWidget);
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
