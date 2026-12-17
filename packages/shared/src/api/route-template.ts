/** WHY: the first match wins, so a fixed path comes before the parameter that would swallow it. */
const ROUTES = [
  '/building/list',
  '/building/search',
  '/building/:id',
  '/bus/config/:id',
  '/bus/stops/:id/arrivals',
  '/subway/stations/:id/arrivals',
  '/miniapps/:id',
  '/miniapps/:id/notifications',
  '/games/:id',
  '/v2/notices/source/:id',
  '/v2/notices/share/:id',
  '/v2/notices/:id/:id',
].map((route) => route.split('/'));

/**
 * WHY: a template, never the path, groups one endpoint's calls and keeps an id out of a log. A path the
 * server hands the app matches no route and stays as it is, since it names a layer or a line.
 */
export function routeTemplate(path: string): string {
  const [pathname = ''] = path.split('?');
  const segments = pathname.split('/');
  const route = ROUTES.find(
    (candidate) =>
      candidate.length === segments.length &&
      candidate.every((segment, index) => segment === ':id' || segment === segments[index]),
  );
  return route ? route.join('/') : pathname;
}
