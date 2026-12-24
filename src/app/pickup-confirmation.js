import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import PickupConfirmationScreen from '../screens/PickupConfirmationScreen';

export default function PickupConfirmationRoute() {
  const params = useLocalSearchParams();
  return <PickupConfirmationScreen route={{ params }} />;
}
