const PARAM = ':id';

const literalSegments = (route: readonly string[]) => route.filter((segment) => segment !== PARAM).length;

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
]
  .map((route) => route.split('/'))
  .sort((a, b) => literalSegments(b) - literalSegments(a));

export function routeTemplate(path: string): string {
  const [pathname = ''] = path.split('?');
  const segments = pathname.split('/');
  const route = ROUTES.find(
    (candidate) =>
      candidate.length === segments.length &&
      candidate.every((segment, index) => segment === PARAM || segment === segments[index]),
  );
  return route ? route.join('/') : pathname;
}
