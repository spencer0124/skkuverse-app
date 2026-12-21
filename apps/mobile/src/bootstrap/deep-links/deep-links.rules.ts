export const ALLOWED_PATHS = ['/home', '/campus', '/transit', '/map/hssc', '/search'];

export const TAB_PATHS: Record<string, string> = {
  '/home': '/(tabs)/home',
  '/campus': '/(tabs)/campus',
  '/transit': '/(tabs)/transit',
};

export const NOTICE_PATH_RE = /^\/notices\/([a-z0-9-]+)\/(\d+)$/;

export const SHARED_NOTICE_PATH_RE = /^\/notices\/([A-Za-z0-9_-]{8})$/;

export const MINIAPP_PATH_RE = /^\/m\/(.+)$/;

export const MAP_PATH_RE = /^\/map$/;

export const CHIP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export const TRANSIT_PATH_RE = /^\/transit$/;

export const LINE_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
