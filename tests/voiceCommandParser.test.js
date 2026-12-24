import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceCommand, COMMAND_EXAMPLES, ALL_COMMAND_EXAMPLES } from '../src/services/voiceCommandParser.js';

const expectedIntents = [
  ['Start shopping', 'START_SHOPPING'],
  ['Add milk to my list', 'ADD_ITEM'],
  ['Where is rice?', 'FIND_PRODUCT'],
  ['Repeat instructions', 'REPEAT_INSTRUCTIONS'],
  ['Next item', 'NEXT_ITEM'],
  ['Previous item', 'PREVIOUS_ITEM'],
  ['Stop navigation', 'STOP_NAVIGATION'],
  ['Where am I?', 'WHERE_AM_I'],
  ['Start navigation', 'START_NAVIGATION'],
  ['Repeat direction', 'REPEAT_DIRECTION'],
  ['Go back', 'GO_BACK'],
  ['Read my list', 'READ_LIST'],
  ['Confirm milk picked up', 'CONFIRM_PICKUP'],
  ['Select store FreshMart Central', 'SELECT_STORE'],
];

test('COMMAND_EXAMPLES match the required intent set', () => {
  assert.deepEqual(
    COMMAND_EXAMPLES,
    expectedIntents.map(([phrase]) => phrase)
  );
});

for (const [phrase, intent] of expectedIntents) {
  test(`parses "${phrase}" as ${intent}`, () => {
    const command = parseVoiceCommand(phrase);
    assert.equal(command.intent, intent);
  });
}

test('extracts item and store names', () => {
  assert.equal(parseVoiceCommand('Add 2 apples to my list').item, '2 apples');
  assert.equal(parseVoiceCommand('Where is cooking oil?').query, 'cooking oil');
  assert.equal(parseVoiceCommand('Select store Green Valley Market').store, 'green valley market');
  assert.equal(parseVoiceCommand('Confirm milk picked up').item, 'milk');
});

test('parses aisle and shelf navigation', () => {
  const command = parseVoiceCommand('Navigate to aisle 4, shelf 1');
  assert.equal(command.intent, 'NAVIGATE_TO_LOCATION');
  assert.equal(command.aisleNumber, 4);
  assert.equal(command.shelfNumber, 1);
});

test('strips filler words and handles punctuation', () => {
  assert.equal(parseVoiceCommand('Hey ShopSense, please start shopping!').intent, 'START_SHOPPING');
  assert.equal(parseVoiceCommand('STOP NAVIGATION.').intent, 'STOP_NAVIGATION');
});

test('returns UNKNOWN for unrelated speech', () => {
  assert.equal(parseVoiceCommand('What is the weather today?').intent, 'UNKNOWN');
  assert.equal(parseVoiceCommand('').intent, 'UNKNOWN');
});

const extendedIntents = [
  ['Remove rice from my list', 'REMOVE_ITEM', 'rice'],
  ['Find the nearest aisle', 'FIND_NEAREST_AISLE'],
  ['Mark item as picked up', 'CONFIRM_PICKUP'],
  ['Resume navigation', 'RESUME_NAVIGATION'],
  ['Pause navigation', 'PAUSE_NAVIGATION'],
  ['Open accessibility settings', 'OPEN_SETTINGS'],
  ['Repeat item name', 'REPEAT_ITEM'],
  ['Open store layout', 'OPEN_STORE_LAYOUT'],
  ['Open shopping history', 'OPEN_HISTORY'],
  ['Open voice assistant', 'OPEN_VOICE_ASSISTANT'],
  ['Sort my list by aisle', 'SORT_BY_LAYOUT'],
  ['What is the closest item?', 'NEAREST_ITEM'],
  ['Read shopping summary', 'COMPLETION_SUMMARY'],
  ['Prioritize milk', 'PRIORITIZE_ITEM', 'milk'],
  ['Start demo mode', 'START_DEMO_MODE'],
  ['Stop demo mode', 'STOP_DEMO_MODE'],
  ['Navigate to aisle 4, shelf 1', 'NAVIGATE_TO_LOCATION'],
];

test('ALL_COMMAND_EXAMPLES covers the full specification command set', () => {
  assert.equal(ALL_COMMAND_EXAMPLES.length, expectedIntents.length + extendedIntents.length);
});

for (const [phrase, intent, item] of extendedIntents) {
  test(`parses "${phrase}" as ${intent}`, () => {
    const command = parseVoiceCommand(phrase);
    assert.equal(command.intent, intent);
    if (item) assert.equal(command.item, item);
  });
}
