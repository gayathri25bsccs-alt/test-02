import 'package:material_ui/material_ui.dart';

import '../services/voice_input_service.dart';

/// Manual quick-add bar with suggestion chips and an honest voice-input hook.
class QuickAddBar extends StatefulWidget {
  const QuickAddBar({
    super.key,
    required this.onAdd,
    required this.voiceInput,
    this.suggestions = const ['Milk', 'Bread', 'Rice', 'Soap', 'Apples'],
  });

  final ValueChanged<String> onAdd;
  final VoiceInputService voiceInput;
  final List<String> suggestions;

  @override
  State<QuickAddBar> createState() => _QuickAddBarState();
}

class _QuickAddBarState extends State<QuickAddBar> {
  final TextEditingController _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return;
    widget.onAdd(trimmed);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _controller,
                textInputAction: TextInputAction.done,
                onSubmitted: _submit,
                decoration: const InputDecoration(
                  labelText: 'Add an item',
                  hintText: 'Type an item name',
                  prefixIcon: Icon(Icons.add_shopping_cart),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Semantics(
              button: true,
              label: 'Add item to shopping list',
              child: SizedBox(
                height: 56,
                width: 56,
                child: FilledButton(
                  onPressed: () => _submit(_controller.text),
                  style: FilledButton.styleFrom(
                    padding: EdgeInsets.zero,
                    minimumSize: const Size(56, 56),
                  ),
                  child: const Icon(Icons.add, size: 28),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: widget.suggestions
              .map(
                (s) => Semantics(
                  label: 'Quick add $s',
                  button: true,
                  child: ActionChip(
                    label: Text(s),
                    onPressed: () => _submit(s),
                  ),
                ),
              )
              .toList(),
        ),
        if (!widget.voiceInput.isSupported) ...[
          const SizedBox(height: 8),
          Text(
            widget.voiceInput.unavailableMessage,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
          ),
        ],
      ],
    );
  }
}
