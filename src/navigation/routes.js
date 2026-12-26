export const ROUTE_PATHS = {
  Login: '/login',
  Welcome: '/',
  Onboarding: '/onboarding',
  Home: '/home',
  VoiceAssistant: '/voice-assistant',
  ShoppingList: '/shopping-list',
  PickupConfirmation: '/pickup-confirmation',
  StoreSelection: '/store-selection',
  StoreLayout: '/store-layout',
  ProductSearch: '/product-search',
  Navigation: '/navigation',
  Settings: '/settings',
  History: '/history',
  Help: '/help',
};

export const ROUTE_NAMES = Object.fromEntries(
  Object.entries(ROUTE_PATHS).map(([name, path]) => [path, name])
);

export const resolveRouteName = (pathname) =>
  ROUTE_NAMES[pathname] || (pathname?.startsWith('/') ? ROUTE_NAMES[`/${pathname.split('/')[1]}`] : null) || 'Home';
