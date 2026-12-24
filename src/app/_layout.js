import React from 'react';
import { AppProvider } from '../context/AppContext';
import ShopSenseShell from '../navigation/AppNavigator';

export default function RootLayout() {
  return (
    <AppProvider>
      <ShopSenseShell />
    </AppProvider>
  );
}
