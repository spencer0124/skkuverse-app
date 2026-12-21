import availableLines from './available-lines.constants';
import { BUILDING_CENTERS } from './building-centers.constants';
import lineTypes from './hssc.types';

const PLACES = Object.values(availableLines).filter((entry) => entry.itemtype === lineTypes.place);

export const HSSC_BUILDING_LINE_COLORS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.keys(BUILDING_CENTERS).flatMap((name) => {
    const entry = PLACES.find((place) => place.buildingname === name);
    return entry ? [[name, entry.leftColor]] : [];
  }),
);
