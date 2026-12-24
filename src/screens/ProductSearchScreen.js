import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import AccessibleTextInput from '../components/AccessibleTextInput';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { useVoiceToggle } from '../hooks/useVoiceToggle';
import { getCategories, getProducts, getProductsByCategory } from '../database/repository';
import { RADIUS, SPACING } from '../constants/theme';

export default function ProductSearchScreen({ route }) {
  const {
    colors, typography, a11y, activeStore, searchResult, searchCandidates, searchProduct,
    announce, navigate, startNavigationTo, addProduct, findNearestAisle,
  } = useApp();
  const [query, setQuery] = useState(route?.params?.query || '');
  const [catalog, setCatalog] = useState([]);
  const [categories, setCategories] = useState([]);
  const voice = useVoiceToggle(catalog.map((p) => p.name));
  const [categoryProducts, setCategoryProducts] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [searched, setSearched] = useState(Boolean(route?.params?.query));

  useEffect(() => {
    if (!activeStore?.id) return;
    Promise.all([getProducts(activeStore.id), getCategories(activeStore.id)])
      .then(([products, cats]) => {
        setCatalog(products);
        setCategories(cats);
      });
  }, [activeStore?.id]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (route?.params?.query) {
        await searchProduct(route.params.query);
      } else if (active && !route?.params?.ambiguous) {
        await announce('Product location search. Type or speak a product name, filter by category, or choose one of the mapped products below.', { interrupt: true });
      }
    })();
    return () => { active = false; };
  }, [announce, route?.params?.query, route?.params?.ambiguous, searchProduct]);

  const runSearch = async (text = query) => {
    if (!text.trim()) {
      announce('Type or speak a product name first.', { interrupt: true });
      return;
    }
    setQuery(text);
    setSearched(true);
    setActiveCategory(null);
    setCategoryProducts(null);
    await searchProduct(text);
  };

  const chooseCategory = async (category) => {
    const products = await getProductsByCategory(activeStore.id, category);
    setActiveCategory(category);
    setCategoryProducts(products);
    setSearched(false);
    await announce(`${category} category. ${products.length} mapped products.`, { interrupt: true });
  };

  const result = searchResult;
  const visibleProducts = categoryProducts || catalog;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[typography.title, { color: colors.text }]}>Product Location Search</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 4, marginBottom: SPACING.md }]}>
        {activeStore ? `Searching saved inventory for ${activeStore.name}` : 'No store selected'}
      </Text>

      <StatusBanner tone="info" title="Stored inventory only">
        Locations come from the saved store layout. ShopSense never reads product labels or uses OCR.
      </StatusBanner>

      <AccessibleTextInput
        label="Product name"
        value={query}
        onChangeText={setQuery}
        placeholder="e.g. Milk, Rice, Apples"
        onSubmitEditing={() => runSearch()}
        hint="Enter a product name to find its aisle and shelf"
      />
      <AccessibleButton label="Find Product" icon="magnify" onPress={() => runSearch()} />
      <AccessibleButton
        label={voice.listening ? 'Listening... Tap to Stop' : 'Search by Voice'}
        icon="microphone"
        variant="success"
        hint="Say: Where is rice?"
        onPress={voice.toggle}
      />
      <AccessibleButton label="Find the Nearest Aisle" icon="crosshairs" variant="secondary" onPress={findNearestAisle} />

      {searched && !result && searchCandidates.length > 1 ? (
        <View style={[styles.result, { backgroundColor: colors.warningBg, borderColor: colors.warning, borderWidth: 3 }]} {...a11y.liveRegionProps}>
          <Text style={[typography.heading, { color: colors.warning }]}>Multiple products match &ldquo;{query}&rdquo;</Text>
          <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
            Choose the exact product so ShopSense gives the correct aisle and shelf.
          </Text>
          {searchCandidates.slice(0, 8).map((candidate) => (
            <AccessibleButton
              key={candidate.id}
              label={`${candidate.name} - Aisle ${candidate.aisle_number}, Shelf ${candidate.shelf_number}`}
              icon="map-marker"
              variant="outline"
              compact
              onPress={() => runSearch(candidate.name)}
            />
          ))}
        </View>
      ) : null}

      {searched && !result && searchCandidates.length <= 1 ? (
        <StatusBanner tone="error" title="Location unavailable">
          That product is not in the saved inventory for this store. No directions can be given. Please choose a mapped product below or update the store layout.
        </StatusBanner>
      ) : null}

      {result ? (
        <View style={[styles.result, { backgroundColor: colors.successBg, borderColor: colors.success, borderWidth: 3 }]} {...a11y.liveRegionProps}>
          <Text style={[typography.display, { color: colors.success }]}>
            {result.name} is located in Aisle {result.aisle_number}, Shelf {result.shelf_number}.
          </Text>
          <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
            Category: {result.category} | Store: {activeStore?.name}
          </Text>
          <AccessibleButton
            label="Start Navigation to This Shelf"
            icon="navigation"
            variant="primary"
            onPress={async () => {
              navigate('Navigation');
              await startNavigationTo({
                nodeId: result.node_id,
                name: result.name,
                aisleNumber: result.aisle_number,
                shelfNumber: result.shelf_number,
              });
            }}
            style={styles.topSpacing}
          />
          <AccessibleButton
            label={`Add ${result.name} to My List`}
            icon="plus"
            variant="success"
            onPress={() => addProduct(result.name)}
          />
        </View>
      ) : null}

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>Search by Category</Text>
      {categories.map((category) => (
        <AccessibleButton
          key={category}
          label={activeCategory === category ? `[x] ${category}` : category}
          icon="shape"
          variant={activeCategory === category ? 'success' : 'secondary'}
          compact
          onPress={() => chooseCategory(category)}
        />
      ))}
      {activeCategory ? (
        <AccessibleButton label="Show All Categories" icon="view-list" variant="outline" compact onPress={() => {
          setActiveCategory(null);
          setCategoryProducts(null);
        }} />
      ) : null}

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>
        {activeCategory ? `${activeCategory} Products` : 'Mapped Products'} ({visibleProducts.length})
      </Text>
      {visibleProducts.map((product) => (
        <AccessibleButton
          key={product.id}
          label={`${product.name} - Aisle ${product.aisle_number}, Shelf ${product.shelf_number}`}
          icon="map-marker"
          variant="outline"
          compact
          accessibilityHint={`Shows location of ${product.name} in ${product.category}`}
          onPress={() => runSearch(product.name)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  result: { borderRadius: RADIUS, padding: SPACING.md, marginVertical: SPACING.md },
  topSpacing: { marginTop: SPACING.md },
});
