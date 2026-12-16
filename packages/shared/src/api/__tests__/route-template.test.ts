/**
 * Every endpoint's path maps to a template that carries none of its ids, so a
 * log groups calls by endpoint. The table is keyed by endpoint: a new one does
 * not compile until it says which template it should have.
 */
import { describe, expect, it } from 'vitest';
import { ApiEndpoints } from '../endpoints';
import { routeTemplate } from '../route-template';

const EXPECTED: Record<keyof typeof ApiEndpoints, [path: string, template: string]> = {
  homeTransit: [ApiEndpoints.homeTransit(), '/ui/home/transit'],
  homeScroll: [ApiEndpoints.homeScroll(), '/ui/home/scroll'],
  homeCampus: [ApiEndpoints.homeCampus(), '/ui/home/campus'],
  homeLayout: [ApiEndpoints.homeLayout(), '/ui/home'],
  buildingList: [ApiEndpoints.buildingList(), '/building/list'],
  buildingSearch: [ApiEndpoints.buildingSearch(), '/building/search'],
  buildingDetail: [ApiEndpoints.buildingDetail(27), '/building/:id'],
  busConfig: [ApiEndpoints.busConfig(), '/bus/config'],
  busConfigGroup: [ApiEndpoints.busConfigGroup('hssc'), '/bus/config/:id'],
  busStops: [ApiEndpoints.busStops(), '/bus/stops'],
  busStopArrivals: [ApiEndpoints.busStopArrivals('01-504'), '/bus/stops/:id/arrivals'],
  subwayStations: [ApiEndpoints.subwayStations(), '/subway/stations'],
  subwayArrivals: [ApiEndpoints.subwayArrivals('hyehwa'), '/subway/stations/:id/arrivals'],
  meals: [ApiEndpoints.meals('hssc', '2026-12-16'), '/meals'],
  journeyRoutes: [ApiEndpoints.journeyRoutes(), '/journey/routes'],
  mapConfig: [ApiEndpoints.mapConfig(), '/map/config'],
  appConfig: [ApiEndpoints.appConfig(), '/app/config'],
  miniApps: [ApiEndpoints.miniApps(), '/miniapps'],
  miniAppDetail: [ApiEndpoints.miniAppDetail('festival'), '/miniapps/:id'],
  miniAppFeed: [ApiEndpoints.miniAppFeed('festival'), '/miniapps/:id/notifications'],
  games: [ApiEndpoints.games(), '/games'],
  gameDetail: [ApiEndpoints.gameDetail('runner'), '/games/:id'],
  noticesTabs: [ApiEndpoints.noticesTabs(), '/notices/tabs'],
  noticesBySource: [ApiEndpoints.noticesBySource('skku-main'), '/v2/notices/source/:id'],
  noticesMulti: [ApiEndpoints.noticesMulti(), '/v2/notices'],
  noticesPlaces: [ApiEndpoints.noticesPlaces(), '/v2/notices/places'],
  noticeDetail: [ApiEndpoints.noticeDetail('skku-main', 1234), '/v2/notices/:id/:id'],
  noticeByShareCode: [ApiEndpoints.noticeByShareCode('aB3/x'), '/v2/notices/share/:id'],
};

describe('routeTemplate', () => {
  it.each(Object.entries(EXPECTED))('gives %s its template', (_endpoint, [path, template]) => {
    expect(routeTemplate(path)).toBe(template);
  });

  it('keeps a path the server handed the app, without its query', () => {
    expect(routeTemplate('/map/overlays/campus?lang=en')).toBe('/map/overlays/campus');
  });
});
