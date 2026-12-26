import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Network from 'expo-network';

import { getDatabase, DEFAULT_PREFERENCES, LOCAL_USER_ID } from '../database/db';
import * as repo from '../database/repository';
import * as authRepo from '../database/authRepository';
import { getColors, getTypography } from '../constants/theme';
import { configureSpeech, isScreenReaderActive, speak, stopSpeech, subscribeScreenReader } from '../services/speechService';
import { recognitionService } from '../services/recognitionService';
import { audioBeepService, beepIntervalForDistance } from '../services/audioBeepService';
import {
  checkLocationPermission,
  getDemoPosition,
  getRealBeaconPosition,
} from '../services/positioningService';
import {
  buildInstructions, distanceBetween, instructionFromPosition, nearestNodeId,
} from '../services/navigationEngine';
import { parseVoiceCommand } from '../services/voiceCommandParser';
import { verifySpokenPickup, confirmPickupWithAnnouncement } from '../services/pickupConfirmationService';
import {
  formatCompletionSummary, formatListSummary, formatLocation, formatStoreAnnouncement,
} from '../utils/format';
import { layoutFreshnessWarning } from '../utils/layoutFreshness';
import { normalizeText } from '../database/repository';
import { ROUTE_PATHS, resolveRouteName } from '../navigation/routes';

const AppContext = createContext(null);
export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

export function AppProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const route = useMemo(() => ({ name: resolveRouteName(pathname), params: {} }), [pathname]);
  const canGoBack = route.name !== 'Welcome' && route.name !== 'Home' && router.canGoBack();
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [bootAttempt, setBootAttempt] = useState(0);
  // Authentication is in-memory only: every app launch requires the local PIN.
  const [account, setAccount] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [stores, setStores] = useState([]);
  const [storeVisits, setStoreVisits] = useState([]);
  const [activeStore, setActiveStore] = useState(null);
  const [activeList, setActiveList] = useState(null);
  const [lists, setLists] = useState([]);
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [position, setPosition] = useState(null);
  const [listening, setListening] = useState(false);
  const [offline, setOffline] = useState(false);
  const [screenReaderActive, setScreenReaderActive] = useState(isScreenReaderActive);
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastCommand, setLastCommand] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [focusedItemIndex, setFocusedItemIndex] = useState(0);
  const [pendingPickupItem, setPendingPickupItem] = useState(null);
  const [searchResult, setSearchResult] = useState(null);
  const [searchCandidates, setSearchCandidates] = useState([]);
  const [nav, setNav] = useState({
    active: false,
    paused: false,
    arrived: false,
    target: null, // { nodeId, label, name, aisleNumber, shelfNumber }
    instruction: null,
    distanceMeters: null,
    remainingMeters: null,
    route: null,
    error: null,
    repeatCount: 0,
  });

  const stateRef = useRef({
    prefs, stores, activeStore, activeList, items, position, nav, pendingPickupItem, focusedItemIndex,
  });
  useEffect(() => {
    stateRef.current = {
      prefs, stores, activeStore, activeList, items, position, nav, pendingPickupItem, focusedItemIndex,
    };
  });
  const beepTimerRef = useRef(null);
  const lastSpokenInstructionRef = useRef('');
  const lastTurnStepRef = useRef(null);
  const offlineRef = useRef(false);
  // router object identity can change on every web route replacement; a ref keeps
  // the boot effect from re-running indefinitely when it redirects to /login.
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const colors = useMemo(
    () => getColors(prefs.highContrast, prefs.darkMode),
    [prefs.highContrast, prefs.darkMode]
  );
  const typography = useMemo(() => getTypography(prefs.largeText), [prefs.largeText]);
  const a11y = useMemo(() => {
    if (prefs.screenReaderSupport === false) {
      return { liveRegionProps: { accessible: false, accessibilityLiveRegion: 'none' }, suppressDuplicateLiveRegions: true };
    }
    // When TalkBack is running and app voice assistance is on, ShopSense speech is
    // the primary channel for dynamic status. Disabling live-region auto-reads
    // prevents TalkBack and app TTS from speaking the same update at once.
    // Button labels and critical safety alert banners remain TalkBack-accessible.
    const suppressDuplicateLiveRegions = screenReaderActive && prefs.voiceAssistance !== false;
    return {
      liveRegionProps: suppressDuplicateLiveRegions
        ? { accessible: false, accessibilityLiveRegion: 'none' }
        : { accessible: true, accessibilityLiveRegion: 'polite' },
      suppressDuplicateLiveRegions,
    };
  }, [prefs.screenReaderSupport, prefs.voiceAssistance, screenReaderActive]);

  const setStatus = useCallback((text) => {
    setStatusMessage(text);
  }, []);

  const announce = useCallback(
    async (text, options = {}) => {
      if (!text) return;
      setStatus(text);
      await speak(text, options);
    },
    [setStatus]
  );

  const vibrate = useCallback(
    (type = 'selection') => {
      if (!stateRef.current.prefs.vibration) return;
      if (type === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      else if (type === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      else Haptics.selectionAsync().catch(() => {});
    },
    []
  );

  /* ------------------------------ Boot ------------------------------ */

  const refreshData = useCallback(async () => {
    const [allStores, allLists, activeListRow, prefRows, historyRows, visits] = await Promise.all([
      repo.getStores(),
      repo.getLists(),
      repo.getActiveList(),
      repo.getPreferences(),
      repo.getHistory(80),
      repo.getFrequentlyVisitedStores(),
    ]);
    setStores(allStores);
    setStoreVisits(visits);
    setLists(allLists);
    setActiveList(activeListRow);
    setPrefs((prev) => ({ ...prev, ...prefRows }));
    setHistory(historyRows);
    const storeId = prefRows.activeStoreId || allStores[0]?.id;
    const store = allStores.find((s) => s.id === storeId) || allStores[0] || null;
    setActiveStore(store);
    if (activeListRow) {
      const itemRows = await repo.getItemsForStore(activeListRow.id, store?.id);
      setItems(itemRows);
    } else {
      setItems([]);
    }
    return { allStores, allLists, activeListRow, prefRows, store };
  }, []);

  const retryBoot = useCallback(() => {
    setBootError(null);
    setBooting(true);
    setBootAttempt((n) => n + 1);
  }, []);

useEffect(() => {
  let mounted = true;
  let settled = false;
  // Never leave the user on an endless loading screen if the local database
  // cannot initialize (for example, missing wasm/COOP-COEP setup on web).
  const timeout = setTimeout(() => {
    if (settled || !mounted) return;
    settled = true;
    console.error('[ShopSense Boot] Startup timed out while opening the local database.');
    setBootError(
      'Startup timed out while opening the local database. On web, make sure Metro wasm support and COOP/COEP headers are configured, then retry.'
    );
    setBooting(false);
  }, 15000);

  (async () => {
    try {
      console.log('[ShopSense Boot] Starting database...');
      await getDatabase();
      console.log('[ShopSense Boot] Database ready.');

      console.log('[ShopSense Boot] Loading saved data...');
      const data = await refreshData();
      console.log('[ShopSense Boot] Saved data loaded.');

      const localAccount = await authRepo.getLocalAccount();
      if (!mounted || settled) return;
      settled = true;
      clearTimeout(timeout);

      setAccount(localAccount);
      setAuthenticated(!!localAccount);
      if (!localAccount) {
        console.log('[ShopSense Boot] No local account. Showing account creation...');
      } else if (data.prefRows.onboardingComplete) {
        console.log('[ShopSense Boot] Opening Home...');
        routerRef.current.replace('/home');
      }

      console.log('[ShopSense Boot] Startup complete.');
      setBooting(false);
    } catch (error) {
      clearTimeout(timeout);
      console.error('[ShopSense Boot] Startup failed:', error);

      if (mounted && !settled) {
        settled = true;
        setBootError(error?.message || 'Could not open the local database.');
        setBooting(false);
      }
    }
  })();

  return () => {
    mounted = false;
    clearTimeout(timeout);
  };
}, [refreshData, bootAttempt]);

  // When a signed-in session is locked (logout / data reset), move the URL back
  // to /login once. AppNavigator itself blocks every other screen while locked.
  const lockedRedirectRef = useRef(false);
  useEffect(() => {
    if (!booting && !bootError && !authenticated) {
      if (!lockedRedirectRef.current && route.name !== 'Login') {
        lockedRedirectRef.current = true;
        routerRef.current.replace('/login');
      }
    } else {
      lockedRedirectRef.current = false;
    }
  }, [booting, bootError, authenticated, route.name]);

  useEffect(() => subscribeScreenReader(setScreenReaderActive), []);

  useEffect(() => {
    configureSpeech(prefs);
    audioBeepService.configure({
      volume: prefs.volume,
      vibration: prefs.vibration,
      silentBeeps: prefs.silentBeeps,
    });
  }, [prefs]);

  useEffect(() => {
    let mounted = true;
    const applyNetworkState = (state) => {
      const isOffline = state?.isConnected === false || state?.isInternetReachable === false;
      if (!mounted) return;
      if (isOffline && !offlineRef.current) {
        announce(
          'You are offline. Shopping lists, saved store layouts and directions still work. Voice recognition needs an internet connection unless an offline English speech model is installed; all on-screen buttons remain available.',
          { interrupt: true }
        );
      }
      offlineRef.current = isOffline;
      setOffline(isOffline);
    };
    Network.getNetworkStateAsync().then(applyNetworkState).catch(() => {});
    const sub = Network.addNetworkStateListener(applyNetworkState);
    return () => {
      mounted = false;
      sub.remove?.();
    };
  }, [announce]);

  /* ------------------------------ Routing ------------------------------ */

  const navigate = useCallback((name, params = {}) => {
    const pathname = ROUTE_PATHS[name];
    if (!pathname) return;
    router.navigate(Object.keys(params).length ? { pathname, params } : pathname);
  }, [router]);

  const replaceRoute = useCallback((name, params = {}) => {
    const pathname = ROUTE_PATHS[name];
    if (!pathname) return;
    router.replace(Object.keys(params).length ? { pathname, params } : pathname);
  }, [router]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }, [router]);

  /* --------------------------- Preferences --------------------------- */

  const updatePreference = useCallback(async (key, value) => {
    await repo.setPreference(key, value);
    setPrefs((prev) => ({ ...prev, [key]: value }));
    announce(`${String(key).replace(/([A-Z])/g, ' $1').toLowerCase()} updated.`);
  }, [announce]);

  const finishOnboarding = useCallback(async () => {
    await repo.setPreference('onboardingComplete', true);
    setPrefs((prev) => ({ ...prev, onboardingComplete: true }));
    router.replace('/home');
    await announce('Welcome to ShopSense. You are on the home dashboard. Say start shopping, or choose a button.', { interrupt: true });
  }, [router, announce]);

  /* ------------------------------ Stores ------------------------------ */

  const selectStore = useCallback(async (storeId) => {
    const store = stores.find((s) => s.id === storeId);
    if (!store) {
      await announce('That store is not available.', { interrupt: true });
      return false;
    }
    await repo.setPreference('activeStoreId', storeId);
    await repo.recordStoreVisit(storeId);
    setActiveStore(store);
    setPrefs((prev) => ({ ...prev, activeStoreId: storeId }));
    setSearchResult(null);
    setSearchCandidates([]);
    setFocusedItemIndex(0);
    setStoreVisits(await repo.getFrequentlyVisitedStores());
    const activeListId = stateRef.current.activeList?.id;
    if (activeListId) setItems(await repo.getItemsForStore(activeListId, storeId));
    const freshness = layoutFreshnessWarning(store.updated_at);
    await announce(`${formatStoreAnnouncement(store)}${freshness ? ` ${freshness}` : ''}`, { interrupt: true });
    return true;
  }, [stores, announce]);

  const createStore = useCallback(async (details) => {
    const store = await repo.createStore(details);
    await repo.setPreference('activeStoreId', store.id);
    await repo.recordStoreVisit(store.id);
    const data = await refreshData();
    const created = data.allStores.find((s) => s.id === store.id) || store;
    setActiveStore(created);
    setPrefs((prev) => ({ ...prev, activeStoreId: store.id }));
    setSearchResult(null);
    setSearchCandidates([]);
    await announce(
      `${formatStoreAnnouncement(created)} Layout includes Store Entrance, Information Desk, ` +
      'Aisle 1 Dairy, Aisle 2 Fruits, Aisle 3 Vegetables, Aisle 4 Grocery, Aisle 5 Personal Care, ' +
      'Store Exit, Checkout Counters and an Accessible Rest Area.',
      { interrupt: true }
    );
    return created;
  }, [refreshData, announce]);

  const addProductToLayout = useCallback(async (storeId, details) => {
    const product = await repo.addProductToLayout(storeId, details);
    await refreshData();
    await announce(`${product.name} added to Aisle ${product.aisle_number}, Shelf ${product.shelf_number}.`, { interrupt: true });
    return product;
  }, [refreshData, announce]);

  const updateStoreDetails = useCallback(async (storeId, details) => {
    const updated = await repo.updateStoreInfo(storeId, details);
    const data = await refreshData();
    setActiveStore(data.allStores.find((s) => s.id === storeId) || updated);
    await announce(`${updated.name} information updated.`, { interrupt: true });
  }, [refreshData, announce]);

  const updateProductShelf = useCallback(async (storeId, productId, aisleNumber, shelfNumber) => {
    const updated = await repo.updateProductLocation(storeId, productId, aisleNumber, shelfNumber);
    await refreshData();
    await announce(`${updated.name} moved to Aisle ${aisleNumber}, Shelf ${shelfNumber}.`, { interrupt: true });
  }, [refreshData, announce]);

  /* --------------------------- Shopping lists --------------------------- */

  const reloadItems = useCallback(async (listId) => {
    const id = listId || stateRef.current.activeList?.id;
    if (!id) return;
    const itemRows = await repo.getItemsForStore(id, stateRef.current.activeStore?.id);
    setItems(itemRows);
  }, []);

  const addProduct = useCallback(async (name, quantity = '1') => {
    if (!stateRef.current.activeList) return null;
    const item = await repo.addItem(
      stateRef.current.activeList.id,
      name,
      quantity,
      stateRef.current.activeStore?.id
    );
    await reloadItems();
    const listRows = await repo.getLists();
    setLists(listRows);
    await announce(`Added ${item.name} to your shopping list.`, { interrupt: true });
    return item;
  }, [reloadItems, announce]);

  const editProduct = useCallback(async (itemId, changes) => {
    await repo.updateItem(itemId, changes);
    await reloadItems();
    await announce(`${changes.name || 'Item'} updated.`, { interrupt: true });
  }, [reloadItems, announce]);

  const removeProduct = useCallback(async (itemId) => {
    const item = stateRef.current.items.find((i) => i.id === itemId);
    await repo.deleteItem(itemId);
    await reloadItems();
    await announce(`${item?.name || 'Item'} removed from your list.`, { interrupt: true });
  }, [reloadItems, announce]);

  const removeProductByName = useCallback(async (name) => {
    const q = normalizeText(name);
    const matches = stateRef.current.items.filter(
      (i) => !i.completed && (normalizeText(i.name).includes(q) || q.includes(normalizeText(i.name)))
    );
    if (matches.length === 0) {
      await announce(`${name} is not on your remaining shopping list.`, { interrupt: true });
      return null;
    }
    if (matches.length > 1) {
      await announce(
        `I found more than one matching item: ${matches.map((m) => m.name).join(', ')}. Please specify which one to remove.`,
        { interrupt: true }
      );
      return null;
    }
    await removeProduct(matches[0].id);
    return matches[0];
  }, [removeProduct, announce]);

  const announceCompletionSummary = useCallback(async () => {
    const summary = formatCompletionSummary(stateRef.current.items, stateRef.current.activeStore?.name);
    await announce(summary, { interrupt: true });
    return summary;
  }, [announce]);

  const confirmPickup = useCallback(async (itemId, method) => {
    const { item, message } = await confirmPickupWithAnnouncement(itemId, method, stateRef.current.activeStore?.id);
    await reloadItems();
    const listRows = await repo.getLists();
    setLists(listRows);
    setPendingPickupItem(null);
    const activeListId = stateRef.current.activeList?.id;
    const remaining = activeListId ? (await repo.getItemsForStore(activeListId, stateRef.current.activeStore?.id)).filter((i) => !i.completed) : [];
    if (remaining.length > 0) {
      setTimeout(() => {
        speak(`${remaining.length} ${remaining.length === 1 ? 'item' : 'items'} remaining.`, { interrupt: false });
      }, 1800);
    } else {
      setTimeout(() => {
        speak(formatCompletionSummary(stateRef.current.items, stateRef.current.activeStore?.name), { interrupt: false });
      }, 1800);
    }
    return { item, message };
  }, [reloadItems]);

  const undoPickup = useCallback(async (itemId) => {
    await repo.undoItemPickup(itemId);
    await reloadItems();
    await announce('Item marked as remaining.', { interrupt: true });
  }, [reloadItems, announce]);

  const setPriority = useCallback(async (itemId, priority) => {
    await repo.setItemPriority(itemId, priority);
    await reloadItems();
    const item = stateRef.current.items.find((i) => i.id === itemId);
    await announce(
      `${item?.name || 'Item'} ${priority === 1 ? 'marked high priority' : 'marked normal priority'}.`,
      { interrupt: true }
    );
  }, [reloadItems, announce]);

  const prioritizeByName = useCallback(async (name) => {
    const q = normalizeText(name);
    const matches = stateRef.current.items.filter(
      (i) => !i.completed && (normalizeText(i.name) === q || normalizeText(i.name).includes(q))
    );
    if (matches.length === 0) {
      await announce(`${name} is not on your remaining shopping list.`, { interrupt: true });
      return null;
    }
    if (matches.length > 1) {
      await announce(`Several items match ${name}: ${matches.map((m) => m.name).join(', ')}. Please specify the item.`, { interrupt: true });
      return null;
    }
    await setPriority(matches[0].id, 1);
    return matches[0];
  }, [setPriority, announce]);

  const sortListByLayout = useCallback(async () => {
    const listId = stateRef.current.activeList?.id;
    if (!listId) {
      await announce('No active shopping list.', { interrupt: true });
      return;
    }
    await repo.sortListByStoreLayout(listId, stateRef.current.activeStore?.id);
    await reloadItems();
    await announce('Shopping list arranged by store layout and priority.', { interrupt: true });
  }, [reloadItems, announce]);

  const createNewList = useCallback(async (name) => {
    await repo.createList(name, stateRef.current.activeStore?.id);
    await refreshData();
    await announce(`Created ${name}.`, { interrupt: true });
  }, [refreshData, announce]);

  const switchList = useCallback(async (listId) => {
    await repo.setActiveList(listId);
    const data = await refreshData();
    const itemRows = data.activeListRow ? await repo.getItems(data.activeListRow.id) : [];
    await announce(`Switched to ${data.activeListRow?.name || 'shopping list'}. ${formatListSummary(itemRows)}`, { interrupt: true });
  }, [refreshData, announce]);

  const removeList = useCallback(async (listId) => {
    await repo.deleteList(listId);
    await refreshData();
    await announce('Shopping list deleted.', { interrupt: true });
  }, [refreshData, announce]);

  /* --------------------------- Product search --------------------------- */

  const searchProduct = useCallback(async (query, storeId) => {
    const id = storeId || stateRef.current.activeStore?.id;
    if (!id) return null;
    const result = await repo.resolveProductSearch(id, query);
    setSearchCandidates(result.candidates || []);
    if (result.status === 'found' && result.product) {
      setSearchResult(result.product);
      await announce(
        `${result.product.name} is located in Aisle ${result.product.aisle_number}, Shelf ${result.product.shelf_number}.`,
        { interrupt: true }
      );
    } else if (result.status === 'ambiguous') {
      setSearchResult(null);
      const names = result.candidates.slice(0, 6).map((p) => `${p.name}, Aisle ${p.aisle_number}, Shelf ${p.shelf_number}`);
      await announce(
        `Several products match ${query}. Please choose one: ${names.join('; ')}.`,
        { interrupt: true }
      );
    } else {
      setSearchResult(null);
      await announce(
        `I could not find ${query} in the saved inventory for this store. Locations are only available for mapped products, and product labels are never read.`,
        { interrupt: true }
      );
    }
    return result;
  }, [announce]);

  /* --------------------------- Positioning --------------------------- */

  const refreshPosition = useCallback(async () => {
    const currentPrefs = stateRef.current.prefs;
    const storeId = stateRef.current.activeStore?.id;
    if (!storeId) {
      const unavailable = { available: false, reason: 'NO_STORE', message: 'No store is selected.' };
      setPosition(unavailable);
      return unavailable;
    }
    let pos;
    if (currentPrefs.positioningMode === 'beacon') {
      pos = await getRealBeaconPosition(storeId);
    } else {
      pos = await getDemoPosition(storeId, currentPrefs.demoPositionNode);
    }
    setPosition(pos);
    return pos;
  }, []);

  const setDemoNode = useCallback(async (nodeId) => {
    await repo.setPreference('demoPositionNode', nodeId);
    setPrefs((prev) => ({ ...prev, demoPositionNode: nodeId }));
    const pos = await getDemoPosition(stateRef.current.activeStore?.id, nodeId);
    setPosition(pos);
    await announce(
      `Demo mode simulated position set to ${pos.label}. Remember, this is practice, not real navigation.`,
      { interrupt: true }
    );
    return pos;
  }, [announce]);

  useEffect(() => {
    refreshPosition();
  }, [activeStore?.id, prefs.positioningMode, prefs.demoPositionNode, refreshPosition]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && stateRef.current.nav.active) refreshPosition();
    });
    return () => sub.remove();
  }, [refreshPosition]);

  /* --------------------------- Navigation --------------------------- */

  const stopBeepLoop = useCallback(() => {
    if (beepTimerRef.current) {
      clearTimeout(beepTimerRef.current);
      beepTimerRef.current = null;
    }
    audioBeepService.stop().catch(() => {});
  }, []);

  const stopNavigation = useCallback(async (silent = false) => {
    stopBeepLoop();
    lastSpokenInstructionRef.current = '';
    lastTurnStepRef.current = null;
    setNav((prev) => ({ ...prev, active: false, paused: false, error: null, instruction: null }));
    if (!silent) await announce('Navigation stopped.', { interrupt: true });
  }, [stopBeepLoop, announce]);

  const pauseNavigation = useCallback(async () => {
    if (!stateRef.current.nav.active) {
      await announce('Navigation is not active.', { interrupt: true });
      return false;
    }
    stopBeepLoop();
    lastSpokenInstructionRef.current = '';
    lastTurnStepRef.current = null;
    setNav((prev) => ({ ...prev, active: false, paused: true }));
    await announce('Navigation paused. Say resume navigation or press Resume Navigation to continue.', { interrupt: true });
    return true;
  }, [stopBeepLoop, announce]);

  const repeatInstruction = useCallback(async () => {
    if (!stateRef.current.prefs.repeatInstructions) {
      await announce('Repeat audio instructions is turned off in Accessibility Settings.', { interrupt: true });
      return;
    }
    const current = stateRef.current.nav;
    if (!current.active && !current.paused) {
      await announce('Navigation is not active.', { interrupt: true });
      return;
    }
    if (current.error) {
      await announce(current.error, { interrupt: true });
      return;
    }
    if (current.instruction?.spoken) {
      await announce(current.instruction.spoken, { interrupt: true });
    } else {
      await announce('No direction is available right now.', { interrupt: true });
    }
  }, [announce]);

  const startNavigationTo = useCallback(
    async (target) => {
      const store = stateRef.current.activeStore;
      if (!store) {
        await announce('Select a store before starting navigation.', { interrupt: true });
        return false;
      }
      const { nodes, edges } = await repo.getStoreMap(store.id);
      const targetNode = target.nodeId || nodes.find(
        (n) => n.type === 'shelf' && n.aisle_number === target.aisleNumber && n.shelf_number === target.shelfNumber
      )?.id;
      if (!targetNode || !nodes.some((n) => n.id === targetNode)) {
        await announce('That destination is not in the saved store layout.', { interrupt: true });
        return false;
      }
      const destNode = nodes.find((n) => n.id === targetNode);
      const resolvedTarget = {
        nodeId: targetNode,
        label: destNode.label,
        name: target.name || destNode.label,
        aisleNumber: target.aisleNumber ?? destNode.aisle_number,
        shelfNumber: target.shelfNumber ?? destNode.shelf_number,
      };

      const pos = await refreshPosition();
      if (!pos.available) {
        stopBeepLoop();
        setNav({
          active: false, arrived: false, target: resolvedTarget, instruction: null,
          distanceMeters: null, remainingMeters: null, route: null, error: pos.message, repeatCount: 0,
        });
        await announce(pos.message, { interrupt: true });
        audioBeepService.playErrorAlert().catch(() => {});
        return false;
      }

      const plan = buildInstructions(nodes, edges, pos.nodeId || nearestNodeId(nodes, pos.x, pos.y)?.id, targetNode);
      if (!plan) {
        const message = 'No walkable route exists to that destination in the saved store layout.';
        setNav((prev) => ({ ...prev, active: false, error: message }));
        await announce(message, { interrupt: true });
        return false;
      }

      const demoPrefix = pos.mode === 'demo' ? 'Demo mode. Simulated position. ' : '';
      const opening = `${demoPrefix}Starting navigation to ${resolvedTarget.label}. ${plan.totalDistanceMeters.toFixed(0)} metres along the mapped route.`;
      stopBeepLoop();
      lastSpokenInstructionRef.current = '';
      lastTurnStepRef.current = null;
      setNav({
        active: true,
        paused: false,
        arrived: plan.arrived,
        target: resolvedTarget,
        instruction: null,
        distanceMeters: plan.arrived ? 0 : plan.steps[0].segmentMeters,
        remainingMeters: plan.totalDistanceMeters,
        route: plan,
        error: null,
        repeatCount: 0,
      });
      await announce(opening, { interrupt: true });
      if (plan.arrived) {
        audioBeepService.playArrivalAlert().catch(() => {});
        await announce(`You have arrived at ${resolvedTarget.label}.`, { interrupt: true });
      }
      return true;
    },
    [refreshPosition, stopBeepLoop, announce]
  );

  // Navigation update loop: position -> instruction -> beep cadence
  const activeTargetNodeId = nav.target?.nodeId;
  useEffect(() => {
    if (!nav.active || !activeTargetNodeId) {
      stopBeepLoop();
      return undefined;
    }
    let cancelled = false;

    const evaluate = async () => {
      if (cancelled || !stateRef.current.nav.active) return;
      const store = stateRef.current.activeStore;
      if (!store) return;
      const { nodes, edges } = await repo.getStoreMap(store.id);
      const pos = await refreshPosition();
      if (cancelled) return;

      if (!pos.available) {
        stopBeepLoop();
        setNav((prev) => ({ ...prev, error: pos.message, instruction: null }));
        await announce(pos.message, { interrupt: true });
        audioBeepService.playErrorAlert().catch(() => {});
        // Stop navigation rather than continue with stale position
        setNav((prev) => ({ ...prev, active: false }));
        return;
      }

      const result = instructionFromPosition(nodes, edges, pos, stateRef.current.nav.target.nodeId);
      if (!result) {
        stopBeepLoop();
        setNav((prev) => ({ ...prev, error: 'Your position is not on the saved store map.', active: false }));
        await announce('Your position is not on the saved store map. Navigation has stopped.', { interrupt: true });
        return;
      }

      if (result.arrived) {
        stopBeepLoop();
        setNav((prev) => ({
          ...prev,
          arrived: true,
          distanceMeters: 0,
          remainingMeters: 0,
          instruction: { spoken: result.spoken, direction: 'Arrived' },
        }));
        audioBeepService.playArrivalAlert().catch(() => {});
        await announce(result.spoken, { interrupt: true });
        setNav((prev) => ({ ...prev, active: false }));
        return;
      }

      const stepKey = `${result.step.toNodeId}:${result.spoken}`;
      const newStep = stepKey !== lastSpokenInstructionRef.current;
      const newTurn = result.step.toNodeId !== lastTurnStepRef.current && result.turnAlert;

      setNav((prev) => ({
        ...prev,
        arrived: false,
        error: null,
        distanceMeters: result.distanceMeters,
        remainingMeters: result.remainingRouteMeters,
        instruction: result,
      }));

      if (newStep) {
        lastSpokenInstructionRef.current = stepKey;
        await announce(result.spoken, { interrupt: true });
      }
      if (newTurn) {
        lastTurnStepRef.current = result.step.toNodeId;
        audioBeepService.playTurnAlert().catch(() => {});
      }
    };

    evaluate();
    const poll = setInterval(evaluate, 2500);
    return () => {
      cancelled = true;
      clearInterval(poll);
      stopBeepLoop();
    };
  }, [nav.active, activeTargetNodeId, refreshPosition, stopBeepLoop, announce]);

  // Distance-based beep scheduler driven by actual measured position distance
  useEffect(() => {
    if (!nav.active || nav.arrived || nav.error || nav.distanceMeters == null) {
      stopBeepLoop();
      return undefined;
    }
    const interval = beepIntervalForDistance(nav.distanceMeters, { rate: prefs.beepRate });
    if (interval == null) return undefined;
    const schedule = () => {
      audioBeepService.playApproachBeep(stateRef.current.nav.distanceMeters ?? nav.distanceMeters).catch(() => {});
      beepTimerRef.current = setTimeout(schedule, interval);
    };
    // Immediate feedback so the user hears cadence right away
    audioBeepService.playApproachBeep(nav.distanceMeters).catch(() => {});
    beepTimerRef.current = setTimeout(schedule, interval);
    return () => {
      if (beepTimerRef.current) clearTimeout(beepTimerRef.current);
      beepTimerRef.current = null;
    };
  }, [nav.active, nav.arrived, nav.error, nav.distanceMeters, prefs.beepRate, stopBeepLoop]);

  /** Practice-mode helper: move simulated position to the next waypoint on the route. */
  const advanceDemoWaypoint = useCallback(async () => {
    const pos = stateRef.current.position;
    if (!pos || pos.mode !== 'demo') {
      await announce('Waypoint stepping is available in Demo Mode only.', { interrupt: true });
      return;
    }
    const target = stateRef.current.nav.target;
    if (!target) {
      await announce('Start navigation to a destination first.', { interrupt: true });
      return;
    }
    const { nodes, edges } = await repo.getStoreMap(stateRef.current.activeStore.id);
    const plan = buildInstructions(nodes, edges, pos.nodeId, target.nodeId);
    if (!plan || plan.steps.length === 0) {
      await announce('You are already at the destination waypoint.', { interrupt: true });
      return;
    }
    await setDemoNode(plan.steps[0].toNodeId);
  }, [setDemoNode, announce]);

  /* -------------------------- Item focus / list -------------------------- */

  const remainingItems = useMemo(() => items.filter((i) => !i.completed), [items]);
  const completedItems = useMemo(() => items.filter((i) => i.completed), [items]);

  const announceRemainingList = useCallback(async () => {
    await announce(formatListSummary(stateRef.current.items), { interrupt: true });
  }, [announce]);

  const focusItemByDelta = useCallback(async (delta) => {
    const remaining = stateRef.current.items.filter((i) => !i.completed);
    if (remaining.length === 0) {
      await announce('There are no remaining items on your shopping list.', { interrupt: true });
      return null;
    }
    const nextIndex = (stateRef.current.focusedItemIndex + delta + remaining.length) % remaining.length;
    setFocusedItemIndex(nextIndex);
    const item = remaining[nextIndex];
    const location = item.aisle_number
      ? ` Aisle ${item.aisle_number}, Shelf ${item.shelf_number}.`
      : ' Location not mapped for this store.';
    await announce(`Next item: ${item.name}, quantity ${item.quantity}.${location}`, { interrupt: true });
    return item;
  }, [announce]);

  /* -------------------------- Voice assistant -------------------------- */

  const startListening = useCallback(async (context = []) => {
    if (stateRef.current.prefs.voiceAssistance === false) {
      setStatus('Voice Assistance is turned off in Accessibility Settings. Use the on-screen buttons, or turn it back on to speak commands.');
      return false;
    }
    await stopSpeech();
    setListening(true);
    const started = await recognitionService.start({ context, offline: offlineRef.current });
    if (!started) setListening(false);
    return started;
  }, [setStatus]);

  const stopListening = useCallback(() => {
    recognitionService.stop();
    setListening(false);
  }, []);

  /** Erase all shopper personal data and restore default maps, lists and settings. */
  const clearAllData = useCallback(async () => {
    stopListening();
    await stopNavigation(true);
    await repo.resetAllData();
    setPendingPickupItem(null);
    setSearchResult(null);
    setSearchCandidates([]);
    setFocusedItemIndex(0);
    setNav({
      active: false, paused: false, arrived: false, target: null, instruction: null,
      distanceMeters: null, remainingMeters: null, route: null, error: null, repeatCount: 0,
    });
    const data = await refreshData();
    const restoredPrefs = { ...DEFAULT_PREFERENCES, ...data.prefRows };
    stateRef.current = { ...stateRef.current, prefs: restoredPrefs, activeStore: data.store || null };
    setPrefs(restoredPrefs);
    setActiveStore(data.store || null);
    if (data.activeListRow) setItems(await repo.getItemsForStore(data.activeListRow.id, data.store?.id));
    else setItems([]);
    const pos = await refreshPosition();
    setPosition(pos);
    await stopSpeech();
    setAuthenticated(false);
    setAccount(null);
    router.replace('/login');
    await announce(
      'All personal data, including your local account and PIN, cleared. Create a new account to continue.',
      { interrupt: true }
    );
  }, [stopListening, stopNavigation, refreshData, refreshPosition, router, announce]);

  /* ------------------------------ Local login ------------------------------ */

  const afterLoginRoute = useCallback(() => {
    router.replace(stateRef.current.prefs.onboardingComplete ? '/home' : '/');
  }, [router]);

  const createAccount = useCallback(async ({ name, pin }) => {
    const created = await authRepo.createLocalAccount({ name, pin });
    setAccount(created);
    setAuthenticated(true);
    afterLoginRoute();
    await announce(
      `Account created for ${created.name}. Your PIN is stored locally as a salted hash, never as plain text. Welcome to ShopSense.`,
      { interrupt: true }
    );
    return created;
  }, [afterLoginRoute, announce]);

  const loginWithPin = useCallback(async (pin) => {
    const result = await authRepo.verifyLocalPin(pin);
    if (!result.ok) {
      vibrate('error');
      audioBeepService.playErrorAlert().catch(() => {});
      await announce('Incorrect PIN. Please try again.', { interrupt: true });
      return false;
    }
    setAccount({ id: LOCAL_USER_ID, name: result.name });
    setAuthenticated(true);
    await refreshData();
    afterLoginRoute();
    await announce(`Welcome back, ${result.name}.`, { interrupt: true });
    return true;
  }, [refreshData, afterLoginRoute, announce, vibrate]);

  const logout = useCallback(async () => {
    stopListening();
    await stopNavigation(true);
    await stopSpeech();
    setAuthenticated(false);
    setAccount(null);
    router.replace('/login');
    await announce('Logged out. Enter your PIN to continue.', { interrupt: true });
  }, [stopListening, stopNavigation, router, announce]);

  const forgotPin = useCallback(async () => {
    stopListening();
    await stopNavigation(true);
    await stopSpeech();
    await repo.resetAllData();
    setPendingPickupItem(null);
    setSearchResult(null);
    setSearchCandidates([]);
    setFocusedItemIndex(0);
    setNav({
      active: false, paused: false, arrived: false, target: null, instruction: null,
      distanceMeters: null, remainingMeters: null, route: null, error: null, repeatCount: 0,
    });
    const data = await refreshData();
    const restoredPrefs = { ...DEFAULT_PREFERENCES, ...data.prefRows };
    stateRef.current = { ...stateRef.current, prefs: restoredPrefs, activeStore: data.store || null };
    setPrefs(restoredPrefs);
    setActiveStore(data.store || null);
    setItems(data.activeListRow ? await repo.getItemsForStore(data.activeListRow.id, data.store?.id) : []);
    setPosition(await refreshPosition());
    setAuthenticated(false);
    setAccount(null);
    router.replace('/login');
    await announce(
      'All app data and your PIN have been erased, and default settings restored. Create a new account to continue.',
      { interrupt: true }
    );
  }, [stopListening, stopNavigation, refreshData, refreshPosition, router, announce]);

  const announceWhereAmI = useCallback(async () => {
    const pos = await refreshPosition();
    if (!pos.available) {
      await announce(pos.message, { interrupt: true });
      return;
    }
    if (pos.mode === 'demo') {
      await announce(
        `Demo mode, simulated position at ${pos.label}. This is practice positioning, not real indoor navigation.`,
        { interrupt: true }
      );
    } else {
      await announce(
        `Real beacon positioning: nearest mapped point ${pos.label}, using ${pos.beaconCount} beacons.`,
        { interrupt: true }
      );
    }
  }, [refreshPosition, announce]);

  const findNearestAisle = useCallback(async () => {
    const store = stateRef.current.activeStore;
    if (!store) {
      await announce('Select a store first.', { interrupt: true });
      return null;
    }
    const pos = await refreshPosition();
    if (!pos.available) {
      const aisles = await repo.getAisles(store.id);
      await announce(
        `Reliable indoor position is not available, so I cannot tell which aisle is closest. ${aisles.map((a) => `Aisle ${a.number}, ${a.name}`).join('; ')}. Set a clearly labelled Demo Mode waypoint or enable real beacons for nearest-aisle guidance.`,
        { interrupt: true }
      );
      return null;
    }
    const { nodes } = await repo.getStoreMap(store.id);
    const aisleEntrances = nodes.filter((n) => n.type === 'aisle' && n.aisle_number != null && n.label.includes('Entrance'));
    if (aisleEntrances.length === 0) {
      await announce('No aisle entrances are mapped in this store layout.', { interrupt: true });
      return null;
    }
    let closest = null;
    let best = Infinity;
    for (const node of aisleEntrances) {
      const d = distanceBetween(pos, node);
      if (d < best) {
        best = d;
        closest = node;
      }
    }
    const demoPrefix = pos.mode === 'demo' ? 'Demo mode, simulated position. ' : '';
    await announce(
      `${demoPrefix}The nearest aisle is ${closest.label}, ${Math.round(best)} metres from your current position.`,
      { interrupt: true }
    );
    return { node: closest, distanceMeters: best };
  }, [refreshPosition, announce]);

  const announceNearestItem = useCallback(async () => {
    const pos = await refreshPosition();
    if (!pos.available) {
      await announce(
        'Reliable indoor positioning is not available. I will not guess which item is closest. Set a Demo Mode waypoint for practice or enable real BLE beacons.',
        { interrupt: true }
      );
      return null;
    }
    const mapped = stateRef.current.items.filter((i) => !i.completed && i.aisle_number != null);
    if (mapped.length === 0) {
      await announce('There are no remaining items with mapped shelf locations.', { interrupt: true });
      return null;
    }
    const { nodes, edges } = await repo.getStoreMap(stateRef.current.activeStore.id);
    let closest = null;
    let bestRoute = null;
    for (const item of mapped) {
      const shelf = nodes.find(
        (n) => n.type === 'shelf' && n.aisle_number === item.aisle_number && n.shelf_number === item.shelf_number
      );
      if (!shelf) continue;
      const plan = buildInstructions(nodes, edges, pos.nodeId || nearestNodeId(nodes, pos.x, pos.y)?.id, shelf.id);
      if (plan && (!bestRoute || plan.totalDistanceMeters < bestRoute.totalDistanceMeters)) {
        bestRoute = plan;
        closest = item;
      }
    }
    if (!closest) {
      await announce('No walkable route is available to your remaining items.', { interrupt: true });
      return null;
    }
    const demoPrefix = pos.mode === 'demo' ? 'Demo mode, simulated position. ' : '';
    await announce(
      `${demoPrefix}The closest remaining item is ${closest.name}, ${formatLocation(closest)}, about ${Math.round(bestRoute.totalDistanceMeters)} metres along the mapped route.`,
      { interrupt: true }
    );
    return closest;
  }, [refreshPosition, announce]);

  const announceStoreLayout = useCallback(async () => {
    const store = stateRef.current.activeStore;
    if (!store) {
      await announce('Select a store first.', { interrupt: true });
      return;
    }
    const aisles = await repo.getAisles(store.id);
    await announce(
      `${store.name} layout: Store Entrance, Information Desk, then ` +
      `${aisles.map((a) => `Aisle ${a.number}, ${a.name}`).join('; ')}; ` +
      'Store Exit, Checkout Counter 1, Checkout Counter 2, and Accessible Rest Area. ' +
      'The main corridor and aisle entrances are step-free accessible pathways.',
      { interrupt: true }
    );
  }, [announce]);

  const repeatCurrentItem = useCallback(async () => {
    const remaining = stateRef.current.items.filter((i) => !i.completed);
    if (remaining.length === 0) {
      await announce('There are no remaining items on your shopping list.', { interrupt: true });
      return null;
    }
    const item = remaining[stateRef.current.focusedItemIndex % remaining.length];
    await announce(
      `Selected item: ${item.name}, quantity ${item.quantity}, ${item.priority === 1 ? 'high priority, ' : ''}${formatLocation(item)}`,
      { interrupt: true }
    );
    return item;
  }, [announce]);

  const resumeNavigation = useCallback(async () => {
    const target = stateRef.current.nav.target;
    if (!target) {
      await announce('There is no paused destination to resume. Choose an item or destination first.', { interrupt: true });
      return false;
    }
    navigate('Navigation');
    return startNavigationTo(target);
  }, [navigate, startNavigationTo, announce]);

  const handleCommand = useCallback(
    async (command) => {
      setLastCommand(command);
      const c = stateRef.current;
      switch (command.intent) {
        case 'START_SHOPPING':
          navigate('ShoppingList');
          await announce(`Starting shopping. ${formatListSummary(c.items)}`, { interrupt: true });
          break;

        case 'ADD_ITEM':
          await addProduct(command.item);
          break;

        case 'FIND_PRODUCT': {
          const result = await searchProduct(command.query);
          navigate('ProductSearch', {
            query: command.query,
            ambiguous: result?.status === 'ambiguous' ? 'true' : '',
          });
          break;
        }

        case 'REMOVE_ITEM':
          await removeProductByName(command.item);
          break;

        case 'REPEAT_ITEM':
          await repeatCurrentItem();
          break;

        case 'FIND_NEAREST_AISLE':
          await findNearestAisle();
          break;

        case 'NEAREST_ITEM':
          await announceNearestItem();
          break;

        case 'COMPLETION_SUMMARY':
          await announceCompletionSummary();
          break;

        case 'SORT_BY_LAYOUT':
          await sortListByLayout();
          break;

        case 'PRIORITIZE_ITEM':
          await prioritizeByName(command.item);
          break;

        case 'RESUME_NAVIGATION':
          await resumeNavigation();
          break;

        case 'PAUSE_NAVIGATION':
          await pauseNavigation();
          break;

        case 'OPEN_SETTINGS':
          navigate('Settings');
          await announce('Accessibility settings.', { interrupt: true });
          break;

        case 'OPEN_STORE_LAYOUT':
          navigate('StoreLayout');
          await announceStoreLayout();
          break;

        case 'OPEN_HISTORY':
          navigate('History');
          await announce('Shopping history.', { interrupt: true });
          break;

        case 'OPEN_VOICE_ASSISTANT':
          navigate('VoiceAssistant');
          await announce('Voice assistant. Tap the microphone and speak a command.', { interrupt: true });
          break;

        case 'REPEAT_INSTRUCTIONS':
          if (c.nav.active) await repeatInstruction();
          else await announceRemainingList();
          break;

        case 'REPEAT_DIRECTION':
          await repeatInstruction();
          break;

        case 'NEXT_ITEM':
          await focusItemByDelta(1);
          break;

        case 'PREVIOUS_ITEM':
          await focusItemByDelta(-1);
          break;

        case 'STOP_NAVIGATION':
          await stopNavigation();
          break;

        case 'START_NAVIGATION': {
          const target = c.nav.target || c.items.find((i) => !i.completed && i.aisle_number);
          if (!target) {
            await announce('No destination selected. First say where is milk, or choose an item from your list.', { interrupt: true });
            break;
          }
          navigate('Navigation');
          await startNavigationTo({
            nodeId: target.nodeId,
            name: target.name,
            aisleNumber: target.aisle_number ?? target.aisleNumber,
            shelfNumber: target.shelf_number ?? target.shelfNumber,
          });
          break;
        }

        case 'NAVIGATE_TO_LOCATION': {
          const { nodes } = await repo.getStoreMap(c.activeStore.id);
          const shelf = nodes.find(
            (n) => n.type === 'shelf' && n.aisle_number === command.aisleNumber &&
              (command.shelfNumber == null || n.shelf_number === command.shelfNumber)
          );
          if (!shelf) {
            await announce('That aisle or shelf does not exist in this store layout.', { interrupt: true });
            break;
          }
          navigate('Navigation');
          await startNavigationTo({ nodeId: shelf.id, label: shelf.label, aisleNumber: shelf.aisle_number, shelfNumber: shelf.shelf_number });
          break;
        }

        case 'WHERE_AM_I':
          await announceWhereAmI();
          break;

        case 'GO_BACK':
          goBack();
          await announce('Going back.', { interrupt: true });
          break;

        case 'READ_LIST':
          await announceRemainingList();
          break;

        case 'CONFIRM_PICKUP': {
          const remaining = c.items.filter((i) => !i.completed);
          const named = command.item
            ? remaining.find((i) => repo.normalizeText(i.name) === repo.normalizeText(command.item))
            : null;
          const pending = named || c.pendingPickupItem || remaining[c.focusedItemIndex % Math.max(1, remaining.length)];
          if (!pending) {
            await announce('There is no item selected for pickup confirmation.', { interrupt: true });
            break;
          }
          const verification = verifySpokenPickup(command.raw, pending.name);
          if (!verification.confirmed) {
            await announce(
              `To confirm you have ${pending.name}, say: Confirm ${pending.name} picked up. Item has not been marked collected.`,
              { interrupt: true }
            );
            break;
          }
          await confirmPickup(pending.id, 'voice');
          break;
        }

        case 'SELECT_STORE': {
          const wanted = repo.normalizeText(command.store);
          const match = c.stores.find(
            (s) => repo.normalizeText(s.name).includes(wanted) || wanted.includes(repo.normalizeText(s.name))
          );
          if (match) {
            await selectStore(match.id);
          } else {
            await announce(`I could not find a store called ${command.store}. Available stores: ${c.stores.map((s) => s.name).join(', ')}.`, { interrupt: true });
          }
          break;
        }

        case 'START_DEMO_MODE':
          await updatePreference('positioningMode', 'demo');
          break;

        case 'STOP_DEMO_MODE':
          await updatePreference('positioningMode', 'beacon');
          break;

        case 'HELP':
          navigate('Help');
          await announce('Help screen. You can say: start shopping, add milk to my list, where is rice, repeat instructions, next item, previous item, stop navigation, start navigation, where am I, or go back.', { interrupt: true });
          break;

        default:
          await announce('I did not understand that command. Try saying: add milk to my list, where is rice, or start navigation. All commands also have buttons on screen.', { interrupt: true });
      }
    },
    [
      navigate, announce, addProduct, removeProductByName, searchProduct, repeatInstruction,
      focusItemByDelta, repeatCurrentItem, findNearestAisle, announceNearestItem,
      announceCompletionSummary, sortListByLayout, prioritizeByName, resumeNavigation,
      pauseNavigation, announceStoreLayout, stopNavigation, startNavigationTo, announceWhereAmI, goBack,
      announceRemainingList, confirmPickup, selectStore, updatePreference,
    ]
  );

  useEffect(() => {
    const sub = recognitionService.subscribe(async (event) => {
      if (event.type === 'start') {
        setListening(true);
        setLastTranscript('');
      } else if (event.type === 'partial') {
        setLastTranscript(event.transcript);
      } else if (event.type === 'result') {
        setListening(false);
        setLastTranscript(event.transcript);
        await handleCommand(parseVoiceCommand(event.transcript));
      } else if (event.type === 'error') {
        setListening(false);
        if (event.message) {
          await announce(event.message, { interrupt: true });
          audioBeepService.playErrorAlert().catch(() => {});
        }
      } else if (event.type === 'end' || event.type === 'aborted') {
        setListening(false);
      }
    });
    return () => sub();
  }, [handleCommand, announce]);

  const value = {
    booting, bootError, retryBoot, prefs, colors, typography, a11y, screenReaderActive, updatePreference, finishOnboarding,
    stores, storeVisits, activeStore, selectStore, createStore, updateStoreDetails,
    updateProductShelf, addProductToLayout,
    activeList, lists, items, remainingItems, completedItems, history, refreshData,
    addProduct, editProduct, removeProduct, removeProductByName, setPriority, sortListByLayout,
    confirmPickup, undoPickup, prioritizeByName, announceCompletionSummary,
    createNewList, switchList, removeList, searchResult, searchCandidates, searchProduct,
    position, refreshPosition, setDemoNode, checkLocationPermission,
    nav, startNavigationTo, stopNavigation, pauseNavigation, resumeNavigation, repeatInstruction,
    advanceDemoWaypoint, findNearestAisle, announceNearestItem, announceStoreLayout,
    focusedItemIndex, setFocusedItemIndex, focusItemByDelta, repeatCurrentItem,
    announceRemainingList, announceWhereAmI,
    pendingPickupItem, setPendingPickupItem, verifySpokenPickup,
    route, canGoBack, navigate, goBack, replaceRoute,
    listening, offline, lastTranscript, lastCommand, statusMessage, announce, vibrate,
    clearAllData,
    account, authenticated, createAccount, loginWithPin, logout, forgotPin,
    startListening, stopListening, handleCommand,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
