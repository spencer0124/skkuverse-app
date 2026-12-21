import { SHELL } from '@/bootstrap/shell.service';
import { SearchScreen } from '@/features/search/SearchScreen';

const SHARED_MAP = SHELL === 'shared-map';

export default function SearchRoute() {
  return <SearchScreen listsStops={SHARED_MAP} opensBeneath={SHARED_MAP} />;
}
