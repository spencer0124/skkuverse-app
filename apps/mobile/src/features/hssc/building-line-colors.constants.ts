import availableLines from './available-lines.constants';
import { BUILDING_CENTERS } from './building-centers.constants';
import lineTypes from './hssc.types';

const PLACES = Object.values(availableLines).filter((entry) => entry.itemtype === lineTypes.place);

/**
 * WHY: every entry of one building names the same line color, so the first stands for it. Keyed by the floor map's
 * own building name, with the hex digits as the entries spell them, no `#`. Some passages are entries of a `place` type too.
 */
export const HSSC_BUILDING_LINE_COLORS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.keys(BUILDING_CENTERS).flatMap((name) => {
    const entry = PLACES.find((place) => place.buildingname === name);
    return entry ? [[name, entry.leftColor]] : [];
  }),
);
