import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import AccessibleTextInput from '../components/AccessibleTextInput';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { getStoreMap } from '../database/repository';
import { formatLocation } from '../utils/format';
import { groupByCategory } from '../utils/productMatching';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function ShoppingListScreen() {
  const {
    colors, typography, activeList, lists, items, remainingItems, completedItems,
    addProduct, editProduct, removeProduct, undoPickup,
    createNewList, switchList, removeList, announceRemainingList, focusItemByDelta,
    focusedItemIndex, setPendingPickupItem, navigate, startNavigationTo, announce,
    activeStore, startListening, stopListening, listening, setPriority, sortListByLayout,
    repeatCurrentItem, announceNearestItem, announceCompletionSummary, position,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editQuantity, setEditQuantity] = useState('1');
  const [newListName, setNewListName] = useState('');
  const [showLists, setShowLists] = useState(false);
  const [groupByAisle, setGroupByAisle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const announced = useRef(false);
  useEffect(() => {
    if (announced.current) return;
    announced.current = true;
    announce(`My shopping list. ${remainingItems.length} items remaining. ${completedItems.length} collected. Say add an item to my list, or use the Add Item field.`, { interrupt: true });
  }, [announce, remainingItems.length, completedItems.length]);

  const handleAdd = async () => {
    if (!draft.trim()) {
      setError('Type or speak an item name first.');
      announce('Type or speak an item name first.', { interrupt: true });
      return;
    }
    try {
      setBusy(true);
      setError('');
      await addProduct(draft, quantity || '1');
      setDraft('');
      setQuantity('1');
    } catch (e) {
      setError(e.message);
      announce(e.message, { interrupt: true });
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditQuantity(item.quantity);
    announce(`Editing ${item.name}.`, { interrupt: true });
  };

  const saveEdit = async () => {
    try {
      await editProduct(editingId, { name: editName, quantity: editQuantity });
      setEditingId(null);
    } catch (e) {
      setError(e.message);
      announce(e.message, { interrupt: true });
    }
  };

  const openPickup = (item) => {
    setPendingPickupItem(item);
    navigate('PickupConfirmation', { itemId: item.id });
  };

  const renderItemCard = (item, index) => {
    const focused = index === focusedItemIndex % Math.max(1, remainingItems.length);
    const isEditing = editingId === item.id;
    return (
      <View
        key={item.id}
        accessible
        accessibilityLabel={`${item.name}, quantity ${item.quantity}, remaining, ${formatLocation(item)}, ${item.priority === 1 ? 'high priority' : 'normal priority'}`}
        style={[
          styles.itemCard,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.primary : colors.border,
            borderWidth: focused ? 4 : 2,
          },
        ]}
      >
        {isEditing ? (
          <View>
            <AccessibleTextInput label="Edit product name" value={editName} onChangeText={setEditName} />
            <AccessibleTextInput label="Edit quantity" value={editQuantity} onChangeText={setEditQuantity} keyboardType="number-pad" />
            <AccessibleButton label="Save Changes" icon="content-save" variant="success" onPress={saveEdit} />
            <AccessibleButton label="Cancel Editing" icon="close" variant="secondary" onPress={() => setEditingId(null)} />
          </View>
        ) : (
          <View>
            <Text style={[typography.heading, { color: colors.text }]}>{item.name}</Text>
            <Text style={[typography.body, { color: colors.textMuted, marginTop: 4 }]}>
              Quantity: {item.quantity} | {formatLocation(item)} | {item.category || 'Uncategorised'}
              {item.priority === 1 ? ' | HIGH PRIORITY' : ''}
            </Text>
            {focused ? <Text style={[typography.label, { color: colors.primary, marginTop: 6 }]}>Currently selected item</Text> : null}
            <AccessibleButton label={`Confirm ${item.name} Picked Up`} icon="check" variant="success" onPress={() => openPickup(item)} />
            {item.aisle_number != null ? (
              <AccessibleButton
                label={`Navigate to ${item.name}`}
                icon="navigation"
                variant="primary"
                compact
                onPress={async () => {
                  navigate('Navigation');
                  const { nodes } = await getStoreMap(activeStore.id);
                  const node = nodes.find((n) => n.type === 'shelf' && n.aisle_number === item.aisle_number && n.shelf_number === item.shelf_number);
                  await startNavigationTo({ nodeId: node?.id, name: item.name, aisleNumber: item.aisle_number, shelfNumber: item.shelf_number });
                }}
              />
            ) : null}
            <View style={styles.row}>
              <AccessibleButton
                label={item.priority === 1 ? 'Normal Priority' : 'Make High Priority'}
                icon="priority-high"
                variant={item.priority === 1 ? 'warning' : 'secondary'}
                compact
                onPress={() => setPriority(item.id, item.priority === 1 ? 2 : 1)}
                style={styles.half}
              />
              <AccessibleButton label="Edit" icon="pencil" variant="secondary" compact onPress={() => startEdit(item)} style={styles.half} />
            </View>
            <AccessibleButton label={`Delete ${item.name}`} icon="delete" variant="danger" compact onPress={() => removeProduct(item.id)} />
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero
        title={activeList?.name || 'My Shopping List'}
        subtitle={`${activeStore ? `For ${activeStore.name}` : 'No store selected'} | ${remainingItems.length} remaining | ${completedItems.length} collected${items.length ? ` (${Math.round((completedItems.length / items.length) * 100)}% complete)` : ''}`}
        icon="format-list-checks"
      />
      <View
        accessible
        accessibilityLabel={`Shopping progress: ${completedItems.length} of ${items.length} items collected`}
        style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
      >
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: colors.success,
              width: `${items.length ? Math.round((completedItems.length / items.length) * 100) : 0}%`,
            },
          ]}
        />
      </View>

      {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text, marginBottom: SPACING.sm }]}>Add an Item</Text>
        <AccessibleTextInput
          label="Product name"
          value={draft}
          onChangeText={setDraft}
          placeholder="e.g. Milk, Rice, Apples"
          onSubmitEditing={handleAdd}
          hint="Type the product name to add to your shopping list"
        />
        <AccessibleTextInput
          label="Quantity"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="number-pad"
          placeholder="1"
        />
        <AccessibleButton label="Add Item" icon="plus" disabled={busy} onPress={handleAdd} />
        <AccessibleButton
          label={listening ? 'Listening... Tap to Stop' : 'Add Item by Voice'}
          icon="microphone"
          variant="success"
          onPress={() => (listening ? stopListening() : startListening())}
        />
      </View>

      <Text style={[typography.heading, { color: colors.text, marginBottom: SPACING.sm, marginTop: SPACING.sm }]}>List Actions</Text>
      <AccessibleButton label="Read Shopping List Aloud" icon="account-voice" onPress={announceRemainingList} />
      <AccessibleButton label="Hear Next Item" icon="skip-next" variant="secondary" onPress={() => focusItemByDelta(1)} />
      <AccessibleButton label="Hear Previous Item" icon="skip-previous" variant="secondary" onPress={() => focusItemByDelta(-1)} />
      <AccessibleButton label="Repeat Item Name" icon="repeat" variant="secondary" onPress={repeatCurrentItem} />
      <AccessibleButton label="Sort List by Store Layout" icon="sort" variant="secondary" hint="Arrange items automatically by aisle, shelf and priority" onPress={sortListByLayout} />
      <AccessibleButton label="Read Shopping Summary" icon="chart-box" variant="secondary" onPress={announceCompletionSummary} />
      <AccessibleButton
        label="Announce Closest Remaining Item"
        icon="crosshairs"
        variant="secondary"
        hint={position?.available ? 'Uses current mapped position to find the shortest route' : 'Requires reliable indoor positioning'}
        onPress={announceNearestItem}
      />
      <AccessibleButton
        label={groupByAisle ? 'Show Flat Item List' : 'Group Items by Category & Aisle'}
        icon="view-list"
        variant="secondary"
        onPress={() => setGroupByAisle((g) => !g)}
      />
      <AccessibleButton
        label="Confirm Picked-Up Item"
        icon="hand-okay"
        variant="success"
        disabled={remainingItems.length === 0}
        onPress={() => {
          const item = remainingItems[focusedItemIndex % remainingItems.length] || remainingItems[0];
          if (item) openPickup(item);
        }}
      />
      <AccessibleButton label="Find a Product Location" icon="map-search" variant="secondary" onPress={() => navigate('ProductSearch')} />

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>Remaining Items ({remainingItems.length})</Text>
      {remainingItems.length === 0 ? (
        <StatusBanner tone="info">No remaining items. Add an item above or say &ldquo;Add milk to my list&rdquo;.</StatusBanner>
      ) : null}
      {groupByAisle
        ? groupByCategory(remainingItems).map((group) => (
            <View key={group.category}>
              <Text style={[typography.heading, { color: colors.primary, marginTop: SPACING.sm }]}>
                {group.category} ({group.items.length})
              </Text>
              {group.items.map((item) => renderItemCard(item, remainingItems.indexOf(item)))}
            </View>
          ))
        : remainingItems.map((item, index) => renderItemCard(item, index))}

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>Collected Items ({completedItems.length})</Text>
      {completedItems.map((item) => (
        <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.successBg, borderColor: colors.success, borderWidth: 2 }]}>
          <Text style={[typography.heading, { color: colors.success }]}>[x] {item.name}</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
            Quantity: {item.quantity} | Confirmed by {item.confirmed_by === 'voice' ? 'voice' : 'button'}
          </Text>
          <View style={styles.row}>
            <AccessibleButton label="Undo Pickup" icon="undo" variant="secondary" compact onPress={() => undoPickup(item.id)} style={styles.half} />
            <AccessibleButton label="Delete" icon="delete" variant="danger" compact onPress={() => removeProduct(item.id)} style={styles.half} />
          </View>
        </View>
      ))}

      <AccessibleButton
        label={showLists ? 'Hide Shopping Lists' : 'Manage Shopping Lists'}
        icon="format-list-bulleted"
        variant="secondary"
        onPress={() => setShowLists((s) => !s)}
      />
      {showLists ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {lists.map((list) => (
            <View key={list.id}>
              <AccessibleButton
                label={`${list.active ? '[x] ' : ''}${list.name} (${list.completed_items}/${list.total_items})`}
                icon="format-list-checks"
                variant={list.active ? 'success' : 'outline'}
                compact
                onPress={() => switchList(list.id)}
              />
              {lists.length > 1 ? (
                <AccessibleButton label={`Delete ${list.name}`} icon="delete" variant="danger" compact onPress={() => removeList(list.id)} />
              ) : null}
            </View>
          ))}
          <AccessibleTextInput label="New list name" value={newListName} onChangeText={setNewListName} placeholder="e.g. Weekly groceries" />
          <AccessibleButton
            label="Create New List"
            icon="plus-circle"
            onPress={async () => {
              await createNewList(newListName.trim() || 'New Shopping List');
              setNewListName('');
            }}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  progressTrack: { height: 18, borderRadius: 9, borderWidth: 2, overflow: 'hidden', marginBottom: SPACING.md, ...CARD_SHADOW },
  progressFill: { height: '100%' },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  itemCard: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  row: { flexDirection: 'row', gap: SPACING.sm },
  half: { flex: 1 },
});
