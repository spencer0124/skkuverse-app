// axios percent-encodes `params` only, so a path segment goes out as written.
export const ApiEndpoints = {
  homeTransit: () => '/ui/home/transit',
  homeScroll: () => '/ui/home/scroll',
  homeCampus: () => '/ui/home/campus',
  homeLayout: () => '/ui/home',

  buildingList: () => '/building/list',
  buildingSearch: () => '/building/search',
  buildingDetail: (skkuId: number) => `/building/${skkuId}`,

  busConfig: () => '/bus/config',
  busConfigGroup: (groupId: string) => `/bus/config/${groupId}`,
  busStops: () => '/bus/stops',
  busStopArrivals: (stopId: string) => `/bus/stops/${stopId}/arrivals`,

  subwayStations: () => '/subway/stations',
  subwayArrivals: (stationId: string) => `/subway/stations/${stationId}/arrivals`,

  meals: (campus: string, date: string) => `/meals?campus=${campus}&date=${date}`,

  journeyRoutes: () => '/journey/routes',

  mapConfig: () => '/map/config',

  appConfig: () => '/app/config',

  miniApps: () => '/miniapps',
  miniAppDetail: (id: string) => `/miniapps/${id}`,
  miniAppFeed: (id: string) => `/miniapps/${encodeURIComponent(id)}/notifications`,

  games: () => '/games',
  gameDetail: (id: string) => `/games/${encodeURIComponent(id)}`,

  noticesTabs: () => '/notices/tabs',
  noticesBySource: (sourceId: string) => `/v2/notices/source/${sourceId}`,
  noticesMulti: () => '/v2/notices',
  noticesPlaces: () => '/v2/notices/places',
  noticeDetail: (sourceId: string, articleNo: number) =>
    `/v2/notices/${sourceId}/${articleNo}`,
  noticeByShareCode: (shareCode: string) => `/v2/notices/share/${encodeURIComponent(shareCode)}`,
} as const;
