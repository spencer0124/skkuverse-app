import { SHELL } from '@/bootstrap/shell.service';
import { NativeMapScreen } from '@/features/map/NativeMapScreen';
import { ThisWeekMapTab } from '@/features/map/this-week/ThisWeekMapTab';

const TabBody = SHELL === 'shared-map' ? ThisWeekMapTab : NativeMapScreen;

export default function CampusTab() {
  return <TabBody />;
}
