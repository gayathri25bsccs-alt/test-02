import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import StoreLayoutScreen from '../screens/StoreLayoutScreen';

export default function StoreLayoutRoute() {
  const params = useLocalSearchParams();
  return <StoreLayoutScreen route={{ params }} />;
}
