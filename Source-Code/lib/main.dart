import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'services/storage_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final storage = await SharedPrefsStorage.create();
  runApp(ShopSenseApp(storage: storage));
}
