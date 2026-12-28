/// Voice-input hook.
///
/// The template builds without a native speech-recognition SDK. This hook keeps
/// the UI honest: voice input is reported as unavailable and the app provides
/// full manual text/suggestion controls instead. A native implementation can be
/// plugged in here later without changing the screens.
abstract class VoiceInputService {
  bool get isSupported => false;

  Future<String?> listen() async => null;

  String get unavailableMessage =>
      'Voice input is not enabled in this build. Use the text field and suggestion buttons instead.';
}

class PlaceholderVoiceInputService extends VoiceInputService {
  PlaceholderVoiceInputService();
}
