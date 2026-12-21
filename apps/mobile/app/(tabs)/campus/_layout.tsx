import { Slot, Stack } from 'expo-router';
import { SHELL } from '@/bootstrap/shell.service';

function CampusStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function CampusSlotLayout() {
  return <Slot />;
}

export default SHELL === 'shared-map' ? CampusSlotLayout : CampusStackLayout;
