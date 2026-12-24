/**
 * Deterministic voice command parser.
 * Handles the complete ShopSense command set and returns structured intents.
 */

const clean = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const stripFiller = (text) =>
  clean(text)
    .replace(/^(hey |please |ok |okay |shop sense |shopsense )+/g, '')
    .replace(/( please| right now| now)$/g, '')
    .trim();

export const COMMAND_EXAMPLES = [
  'Start shopping',
  'Add milk to my list',
  'Where is rice?',
  'Repeat instructions',
  'Next item',
  'Previous item',
  'Stop navigation',
  'Where am I?',
  'Start navigation',
  'Repeat direction',
  'Go back',
  'Read my list',
  'Confirm milk picked up',
  'Select store FreshMart Central',
];

/** Additional commands required by the full accessibility specification. */
export const MORE_COMMAND_EXAMPLES = [
  'Remove rice from my list',
  'Find the nearest aisle',
  'Mark item as picked up',
  'Resume navigation',
  'Pause navigation',
  'Open accessibility settings',
  'Repeat item name',
  'Open store layout',
  'Open shopping history',
  'Open voice assistant',
  'Sort my list by aisle',
  'What is the closest item?',
  'Read shopping summary',
  'Prioritize milk',
  'Start demo mode',
  'Stop demo mode',
  'Navigate to aisle 4, shelf 1',
];

export const ALL_COMMAND_EXAMPLES = [...COMMAND_EXAMPLES, ...MORE_COMMAND_EXAMPLES];

export function parseVoiceCommand(rawText) {
  const text = stripFiller(rawText);
  if (!text) return { intent: 'UNKNOWN', raw: rawText };

  // Explicit pickup confirmation (must be explicit -- never implicit)
  const confirmMatch = text.match(
    /^(?:confirm|i have picked up|i picked up|collected|got)\s+(?:pickup\s+of\s+|the\s+)?(.+?)(?:\s+picked up|\s+collected)?$/
  );
  if (confirmMatch && (text.includes('confirm') || text.includes('picked up') || text.includes('collected') || text.includes('got'))) {
    const item = confirmMatch[1]
      .replace(/\b(?:to|from|on|my|list|picked|up|successfully)\b/g, '')
      .trim();
    return { intent: 'CONFIRM_PICKUP', item: item || null, raw: rawText };
  }
  if (/^confirm pickup$|^yes confirm$|^yes i have it$/.test(text)) {
    return { intent: 'CONFIRM_PICKUP', item: null, raw: rawText };
  }
  if (/^mark (?:the )?(?:current |next )?item as picked up$|^mark .+ as picked up$|^i have it$/.test(text)) {
    return { intent: 'CONFIRM_PICKUP', item: null, raw: rawText };
  }

  if (/^start shopping$|^begin shopping$|^shopping mode$/.test(text)) return { intent: 'START_SHOPPING', raw: rawText };
  if (/^start demo mode$|^enable demo mode$|^practice mode$/.test(text)) return { intent: 'START_DEMO_MODE', raw: rawText };
  if (/^stop demo mode$|^disable demo mode$|^use real beacons?$/.test(text)) return { intent: 'STOP_DEMO_MODE', raw: rawText };
  if (/^stop navigation$|^end navigation$|^cancel navigation$/.test(text)) return { intent: 'STOP_NAVIGATION', raw: rawText };
  if (/^pause navigation$|^hold navigation$|^pause guidance$/.test(text)) return { intent: 'PAUSE_NAVIGATION', raw: rawText };
  if (/^resume navigation$|^continue navigation$|^keep navigating$|^restart navigation$/.test(text)) return { intent: 'RESUME_NAVIGATION', raw: rawText };
  if (/^start navigation$|^navigate$|^begin navigation$|^guide me$/.test(text)) return { intent: 'START_NAVIGATION', raw: rawText };
  if (/^repeat direction$|^repeat that$|^repeat instruction$/.test(text)) return { intent: 'REPEAT_DIRECTION', raw: rawText };
  if (/^repeat instructions?$|^say it again$|^repeat$/.test(text)) return { intent: 'REPEAT_INSTRUCTIONS', raw: rawText };
  if (/^repeat (?:the )?item(?: name)?$|^say (?:the )?item(?: name)? again$/.test(text)) return { intent: 'REPEAT_ITEM', raw: rawText };
  if (/^where am i$|^my location$|^current position$/.test(text)) return { intent: 'WHERE_AM_I', raw: rawText };
  if (/^next item$|^next$/.test(text)) return { intent: 'NEXT_ITEM', raw: rawText };
  if (/^previous item$|^last item$|^previous$|^back one item$/.test(text)) return { intent: 'PREVIOUS_ITEM', raw: rawText };
  if (/^go back$|^back$/.test(text)) return { intent: 'GO_BACK', raw: rawText };
  if (/^read (?:my )?(?:shopping )?list$|^what is on my list$|^read items$/.test(text)) return { intent: 'READ_LIST', raw: rawText };
  if (/^help$|^what can you do$|^show commands$/.test(text)) return { intent: 'HELP', raw: rawText };

  // Screen-opening intents must precede generic "open <store>" parsing.
  if (/^(?:open|go to|show)\s+(?:the\s+)?(?:accessibility\s+)?settings$/.test(text)) return { intent: 'OPEN_SETTINGS', raw: rawText };
  if (/^(?:open|show|read|view)\s+(?:the\s+|my\s+|saved\s+)?(?:store\s+)?(?:layouts?|aisles?|map)$|^where are the aisles$|^store layout$/.test(text)) return { intent: 'OPEN_STORE_LAYOUT', raw: rawText };
  if (/^(?:open|show|view|read)\s+(?:my\s+|the\s+)?(?:shopping\s+)?history$|^shopping history$/.test(text)) return { intent: 'OPEN_HISTORY', raw: rawText };
  if (/^(?:open|show|go to)\s+(?:the\s+)?voice assistant$|^voice assistant$/.test(text)) return { intent: 'OPEN_VOICE_ASSISTANT', raw: rawText };

  if (/^(?:find|locate|go to)\s+(?:the\s+)?nearest aisle$|^which aisle is closest$/.test(text)) return { intent: 'FIND_NEAREST_AISLE', raw: rawText };
  if (/^(?:what is|what's|show|find|locate|go to)\s+(?:the\s+)?(?:closest|nearest|next closest)\s+(?:item|product)$/.test(text)) return { intent: 'NEAREST_ITEM', raw: rawText };
  if (/^(?:read|show|give)\s+(?:a\s+|my\s+|the\s+)?(?:shopping\s+)?(?:completion\s+)?summary$|^shopping summary$|^how am i doing$/.test(text)) return { intent: 'COMPLETION_SUMMARY', raw: rawText };
  if (/^(?:sort|organize|arrange)\s+(?:my\s+|the\s+)?(?:shopping\s+)?list(?:\s+by\s+(?:aisle|store layout|category|shelf))?$/.test(text)) return { intent: 'SORT_BY_LAYOUT', raw: rawText };

  const prioritizeMatch = text.match(/^(?:prioritize|prioritise|make)\s+(?:the\s+)?(.+?)(?:\s+(?:a\s+)?(?:high\s+)?priority|\s+first)?$/);
  if (prioritizeMatch && /^(?:prioritize|prioritise|make)/.test(text)) {
    const item = prioritizeMatch[1].replace(/\b(?:a\s+high\s+priority|priority|first)\b/g, '').trim();
    if (item && !/^(?:it|this)$/.test(item)) return { intent: 'PRIORITIZE_ITEM', item, raw: rawText };
  }

  const storeMatch = text.match(/^(?:select|choose|switch to|go to|open)\s+(?:store\s+)?(.+)$/);
  if (storeMatch) {
    return { intent: 'SELECT_STORE', store: storeMatch[1].trim(), raw: rawText };
  }

  const removeMatch = text.match(
    /^(?:remove|delete|take)\s+(?:the\s+)?(.+?)(?:\s+from\s+(?:my |the )?(?:shopping )?list|\s+off\s+(?:my |the )?list)?$/
  );
  if (removeMatch) {
    const item = removeMatch[1]
      .replace(/^(?:some |a |an |the )/g, '')
      .replace(/\b(?:from my list|from the list|off my list)\b/g, '')
      .trim();
    if (item) return { intent: 'REMOVE_ITEM', item, raw: rawText };
  }

  const addMatch = text.match(
    /^(?:add|put|include|buy)\s+(.+?)(?:\s+to\s+(?:my |the )?(?:shopping )?list|\s+on\s+(?:my |the )?list)?$/
  );
  if (addMatch) {
    const item = addMatch[1]
      .replace(/^(?:some |a |an |the )/g, '')
      .replace(/\b(?:to my list|on my list|to the list)\b/g, '')
      .trim();
    if (item) return { intent: 'ADD_ITEM', item, raw: rawText };
  }

  const findMatch = text.match(/^(?:where is|where are|find|locate|show me)\s+(?:the\s+)?(.+?)(?:\s+in\s+(?:the\s+)?store|\s+please)?$/);
  if (findMatch) {
    return { intent: 'FIND_PRODUCT', query: findMatch[1].trim(), raw: rawText };
  }

  // Navigation to a named shelf/aisle by voice
  const aisleShelfMatch = text.match(
    /^(?:navigate to|take me to|guide me to)\s+aisle\s+(\d+)(?:[, ]+\s*shelf\s+(\d+))?$/
  );
  if (aisleShelfMatch) {
    return {
      intent: 'NAVIGATE_TO_LOCATION',
      aisleNumber: Number(aisleShelfMatch[1]),
      shelfNumber: aisleShelfMatch[2] ? Number(aisleShelfMatch[2]) : null,
      raw: rawText,
    };
  }
  const goToProductMatch = text.match(/^(?:navigate to|take me to|go to)\s+(?:the\s+)?(.+)$/);
  if (goToProductMatch) {
    return { intent: 'FIND_PRODUCT', query: goToProductMatch[1].trim(), raw: rawText };
  }

  return { intent: 'UNKNOWN', raw: rawText };
}
