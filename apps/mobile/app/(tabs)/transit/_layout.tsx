import { Slot, Stack } from 'expo-router';
import { SHELL } from '@/bootstrap/shell.service';

function TransitStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function TransitSlotLayout() {
  return <Slot />;
}

export default SHELL === 'shared-map' ? TransitSlotLayout : TransitStackLayout;
