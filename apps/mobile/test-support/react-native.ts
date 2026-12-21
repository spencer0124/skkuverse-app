export const Platform = {
  OS: 'ios' as const,
  Version: '26.0',
  select: <T>(options: { ios?: T; android?: T; native?: T; default?: T }): T | undefined =>
    options.ios ?? options.native ?? options.default,
};

export const AppState = {
  currentState: 'active' as const,
  addEventListener: () => ({ remove: () => {} }),
};
