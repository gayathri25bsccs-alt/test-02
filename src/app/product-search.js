import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import ProductSearchScreen from '../screens/ProductSearchScreen';

export default function ProductSearchRoute() {
  const params = useLocalSearchParams();
  return <ProductSearchScreen route={{ params }} />;
}
