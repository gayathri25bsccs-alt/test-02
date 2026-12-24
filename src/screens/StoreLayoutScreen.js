import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import AccessibleTextInput from '../components/AccessibleTextInput';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { getAisles, getProducts, getShelves, getStoreMap } from '../database/repository';
import { layoutFreshnessWarning } from '../utils/layoutFreshness';
import { RADIUS, SPACING } from '../constants/theme';

export default function StoreLayoutScreen({ route }) {
  const {
    colors, typography, stores, activeStore, selectStore, updateStoreDetails,
    updateProductShelf, addProductToLayout, announce, announceStoreLayout,
    navigate, startNavigationTo, prefs, startListening, stopListening, listening,
  } = useApp();

  const [storeId, setStoreId] = useState(route?.params?.storeId || activeStore?.id || stores[0]?.id);
  const [aisles, setAisles] = useState([]);
  const [shelves, setShelves] = useState([]);
  const [products, setProducts] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', category: 'Dairy', aisleNumber: '1', shelfNumber: '1' });
  const [editingStore, setEditingStore] = useState(false);
  const [storeForm, setStoreForm] = useState({ name: '', address: '', description: '' });
  const [movingProduct, setMovingProduct] = useState(null);
  const [moveAisle, setMoveAisle] = useState('1');
  const [moveShelf, setMoveShelf] = useState('1');
  const [message, setMessage] = useState('');

  const loadLayout = async (id) => {
    if (!id) return;
    const [a, sh, p, map] = await Promise.all([getAisles(id), getShelves(id), getProducts(id), getStoreMap(id)]);
    setAisles(a);
    setShelves(sh);
    setProducts(p);
    setNodes(map.nodes);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (!storeId) return;
      const [a, sh, p, map] = await Promise.all([getAisles(storeId), getShelves(storeId), getProducts(storeId), getStoreMap(storeId)]);
      if (!active) return;
      setAisles(a);
      setShelves(sh);
      setProducts(p);
      setNodes(map.nodes);
    })();
    return () => { active = false; };
  }, [storeId, activeStore?.updated_at]);

  const store = stores.find((s) => s.id === storeId);
  const freshnessWarning = store ? layoutFreshnessWarning(store.updated_at) : null;
  const updatedLabel = store?.updated_at ? String(store.updated_at).slice(0, 10) : 'unknown';

  const announcedStoreRef = useRef(null);
  useEffect(() => {
    if (!store || announcedStoreRef.current === storeId) return;
    announcedStoreRef.current = storeId;
    const warning = layoutFreshnessWarning(store.updated_at);
    announce(
      `Saved store layout for ${store.name}, last updated ${updatedLabel}. ${aisles.length} aisles. ` +
      `Select an aisle to explore its shelves and products.${warning ? ` ${warning}` : ''}`,
      { interrupt: true }
    );
  }, [store, storeId, aisles, updatedLabel, announce]);

  const openEditStore = () => {
    setStoreForm({ name: store.name, address: store.address, description: store.description });
    setEditingStore(true);
    announce('Editing store information.', { interrupt: true });
  };

  const openMoveProduct = (product) => {
    setMovingProduct(product);
    setMoveAisle(String(product.aisle_number));
    setMoveShelf(String(product.shelf_number));
    announce(`Moving ${product.name}. Currently Aisle ${product.aisle_number}, Shelf ${product.shelf_number}.`, { interrupt: true });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[typography.title, { color: colors.text }]}>Saved Store Layouts</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 4, marginBottom: SPACING.md }]}>
        Maps and product locations are saved permanently on this device and available offline.
      </Text>

      {message ? <StatusBanner tone="info">{message}</StatusBanner> : null}
      {freshnessWarning ? <StatusBanner tone="warning" title="Outdated Saved Layout">{freshnessWarning}</StatusBanner> : null}

      <Text style={[typography.heading, { color: colors.text }]}>Switch Saved Store</Text>
      {stores.map((s) => (
        <AccessibleButton
          key={s.id}
          label={s.id === storeId ? `[x] ${s.name}` : s.name}
          icon="store"
          variant={s.id === storeId ? 'success' : 'secondary'}
          compact
          onPress={async () => {
            setStoreId(s.id);
            await selectStore(s.id);
          }}
        />
      ))}

      {store ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[typography.heading, { color: colors.text }]}>{store.name}</Text>
          <Text style={[typography.body, { color: colors.textMuted }]}>{store.address}</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
            Last updated: {updatedLabel}
          </Text>
          <AccessibleButton label="Edit Store Information" icon="pencil" variant="secondary" compact onPress={openEditStore} />
          {editingStore ? (
            <View style={styles.editBox}>
              <AccessibleTextInput label="Store name" value={storeForm.name} onChangeText={(v) => setStoreForm((f) => ({ ...f, name: v }))} />
              <AccessibleTextInput label="Address" value={storeForm.address} onChangeText={(v) => setStoreForm((f) => ({ ...f, address: v }))} />
              <AccessibleTextInput label="Description" value={storeForm.description} onChangeText={(v) => setStoreForm((f) => ({ ...f, description: v }))} />
              <AccessibleButton
                label="Save Store Details"
                icon="content-save"
                variant="success"
                onPress={async () => {
                  await updateStoreDetails(store.id, storeForm);
                  setEditingStore(false);
                  setMessage(`${storeForm.name} details saved.`);
                  loadLayout(store.id);
                }}
              />
              <AccessibleButton label="Cancel" icon="close" variant="secondary" onPress={() => setEditingStore(false)} />
            </View>
          ) : null}
        </View>
      ) : null}

      <AccessibleButton
        label="Read Full Store Layout Aloud"
        icon="text-to-speech"
        variant="secondary"
        onPress={announceStoreLayout}
        hint="Hear entrances, aisles, checkouts, landmarks and accessible pathways"
      />
      <AccessibleButton
        label={listening ? 'Listening... Tap to Stop' : 'Voice Layout Commands'}
        icon="microphone"
        variant="success"
        hint="Say: open store layout, read store layout, or where are the aisles"
        onPress={() => (listening ? stopListening() : startListening(['open store layout', 'read store layout', 'where are the aisles']))}
      />

      <View style={[styles.card, { backgroundColor: colors.surfaceAlt, borderColor: colors.primary }]}>
        <Text style={[typography.heading, { color: colors.primary }]}>Entrances, Exits, Checkouts & Landmarks</Text>
        {nodes
          .filter((n) => ['entrance', 'exit', 'checkout', 'landmark'].includes(n.type))
          .map((node) => (
            <View key={node.id} style={styles.shelfBlock}>
              <Text style={[typography.label, { color: colors.text }]}>
                {node.label} ({node.type})
                {node.accessible ? ' - step-free accessible pathway' : ''}
              </Text>
              <AccessibleButton
                label={`Navigate to ${node.label}`}
                icon="navigation"
                variant="outline"
                compact
                onPress={async () => {
                  navigate('Navigation');
                  await startNavigationTo({ nodeId: node.id, label: node.label, name: node.label });
                }}
              />
            </View>
          ))}
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.sm }]}>
          Accessible pathways: the main corridor from Store Entrance through Information Desk and all aisle entrances to Store Exit and Checkout Counters is step-free.
        </Text>
      </View>

      <AccessibleButton
        label={showAddProduct ? 'Hide Add Product' : 'Add Product to Layout'}
        icon="plus"
        variant="primary"
        onPress={() => setShowAddProduct((s) => !s)}
      />
      {showAddProduct ? (
        <View style={[styles.card, { backgroundColor: colors.warningBg, borderColor: colors.warning, borderWidth: 3 }]}>
          <Text style={[typography.heading, { color: colors.warning }]}>Map a New Product</Text>
          <AccessibleTextInput label="Product name" value={newProduct.name} onChangeText={(v) => setNewProduct((f) => ({ ...f, name: v }))} placeholder="e.g. Oat Milk" />
          <AccessibleTextInput label="Category" value={newProduct.category} onChangeText={(v) => setNewProduct((f) => ({ ...f, category: v }))} placeholder="e.g. Dairy" />
          <AccessibleTextInput label="Aisle number (1-5)" value={newProduct.aisleNumber} onChangeText={(v) => setNewProduct((f) => ({ ...f, aisleNumber: v }))} keyboardType="number-pad" />
          <AccessibleTextInput label="Shelf number (1-3)" value={newProduct.shelfNumber} onChangeText={(v) => setNewProduct((f) => ({ ...f, shelfNumber: v }))} keyboardType="number-pad" />
          <AccessibleButton
            label="Save Product Location"
            icon="content-save"
            variant="success"
            onPress={async () => {
              try {
                await addProductToLayout(store.id, {
                  name: newProduct.name,
                  category: newProduct.category,
                  aisleNumber: Number(newProduct.aisleNumber),
                  shelfNumber: Number(newProduct.shelfNumber),
                });
                setNewProduct({ name: '', category: 'Dairy', aisleNumber: '1', shelfNumber: '1' });
                setShowAddProduct(false);
                setMessage('Product location saved.');
              } catch (e) {
                setMessage(e.message);
                announce(e.message, { interrupt: true });
              }
            }}
          />
        </View>
      ) : null}

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>Aisles, Shelves & Product Locations</Text>
      {aisles.map((aisle) => {
        const aisleShelves = shelves.filter((s) => s.aisle_number === aisle.number);
        const aisleProducts = products.filter((p) => p.aisle_number === aisle.number);
        return (
          <View key={aisle.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} accessible>
            <Text style={[typography.heading, { color: colors.primary }]}>
              Aisle {aisle.number} - {aisle.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginBottom: SPACING.xs }]}>
              Category: {aisle.category} | {aisleShelves.length} shelves
            </Text>

            {aisleShelves.map((shelf) => (
              <View key={shelf.id} style={styles.shelfBlock}>
                <Text style={[typography.label, { color: colors.text }]}>
                  Shelf {shelf.shelf_number} (map coordinates {shelf.x.toFixed(1)}m, {shelf.y.toFixed(1)}m)
                </Text>
                {aisleProducts
                  .filter((p) => p.shelf_number === shelf.shelf_number)
                  .map((product) => (
                    <View key={product.id} style={styles.productRow}>
                      <Text style={[typography.body, { color: colors.text, flex: 1 }]}>- {product.name}</Text>
                      <AccessibleButton
                        label="Go"
                        icon="navigation"
                        variant="primary"
                        compact
                        accessibilityLabel={`Navigate to ${product.name}, Aisle ${aisle.number}, Shelf ${shelf.shelf_number}`}
                        onPress={async () => {
                          navigate('Navigation');
                          await startNavigationTo({
                            nodeId: shelf.node_id,
                            name: product.name,
                            aisleNumber: aisle.number,
                            shelfNumber: shelf.shelf_number,
                          });
                        }}
                        style={styles.goButton}
                      />
                      <AccessibleButton
                        label="Move"
                        icon="pencil"
                        variant="secondary"
                        compact
                        accessibilityLabel={`Change shelf location for ${product.name}`}
                        onPress={() => openMoveProduct(product)}
                        style={styles.goButton}
                      />
                    </View>
                  ))}
              </View>
            ))}

          </View>
        );
      })}

      {movingProduct ? (
        <View style={[styles.card, { backgroundColor: colors.warningBg, borderColor: colors.warning, borderWidth: 3 }]}>
          <Text style={[typography.heading, { color: colors.warning }]}>
            Update location for {movingProduct.name}
          </Text>
          <AccessibleTextInput label="New aisle number (1-5)" value={moveAisle} onChangeText={setMoveAisle} keyboardType="number-pad" />
          <AccessibleTextInput label="New shelf number (1-3)" value={moveShelf} onChangeText={setMoveShelf} keyboardType="number-pad" />
          <AccessibleButton
            label="Save Product Location"
            icon="content-save"
            variant="success"
            onPress={async () => {
              try {
                await updateProductShelf(store.id, movingProduct.id, Number(moveAisle), Number(moveShelf));
                setMovingProduct(null);
                setMessage(`${movingProduct.name} is now in Aisle ${moveAisle}, Shelf ${moveShelf}.`);
                loadLayout(store.id);
              } catch (e) {
                announce(e.message, { interrupt: true });
              }
            }}
          />
          <AccessibleButton label="Cancel" icon="close" variant="secondary" onPress={() => setMovingProduct(null)} />
        </View>
      ) : null}

      {prefs.positioningMode === 'demo' ? (
        <StatusBanner tone="warning" title="Demo positioning">
          You can set a simulated starting position on the Navigation screen for practice.
        </StatusBanner>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md },
  editBox: { marginTop: SPACING.md },
  shelfBlock: { marginTop: SPACING.sm, paddingLeft: SPACING.sm },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginVertical: SPACING.xs },
  goButton: { minWidth: 76, paddingHorizontal: SPACING.sm, marginBottom: 0 },
});
