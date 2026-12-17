import type { BoardingMapImages } from './boarding-map-image.rules';

/**
 * WHY: the campus shuttle's four stops are all the server gives a map card, and each card is a pin alone.
 * Naver labels these stops the same in en and zh, so zh reuses the en stills.
 */
export const BOARDING_MAP_IMAGES: readonly BoardingMapImages<number>[] = [
  {
    coords: { lat: 37.587367, lng: 126.993643 },
    sources: {
      ko: require('../../../../assets/images/boarding-maps/hssc-bus-lot-ko.jpg'),
      en: require('../../../../assets/images/boarding-maps/hssc-bus-lot-en.jpg'),
      zh: require('../../../../assets/images/boarding-maps/hssc-bus-lot-en.jpg'),
    },
  },
  {
    coords: { lat: 37.587258, lng: 126.993904 },
    sources: {
      ko: require('../../../../assets/images/boarding-maps/hssc-600th-ko.jpg'),
      en: require('../../../../assets/images/boarding-maps/hssc-600th-en.jpg'),
      zh: require('../../../../assets/images/boarding-maps/hssc-600th-en.jpg'),
    },
  },
  {
    coords: { lat: 37.292298, lng: 126.975057 },
    sources: {
      ko: require('../../../../assets/images/boarding-maps/nsc-n-center-ko.jpg'),
      en: require('../../../../assets/images/boarding-maps/nsc-n-center-en.jpg'),
      zh: require('../../../../assets/images/boarding-maps/nsc-n-center-en.jpg'),
    },
  },
  {
    coords: { lat: 37.292536, lng: 126.975077 },
    sources: {
      ko: require('../../../../assets/images/boarding-maps/nsc-opposite-ko.jpg'),
      en: require('../../../../assets/images/boarding-maps/nsc-opposite-en.jpg'),
      zh: require('../../../../assets/images/boarding-maps/nsc-opposite-en.jpg'),
    },
  },
];
