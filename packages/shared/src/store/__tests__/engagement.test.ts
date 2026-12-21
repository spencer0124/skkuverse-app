import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEngagementStore } from '../engagement';

vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: () => null,
    set: () => {},
    remove: () => {},
  }),
}));

const NOW = 1_766_000_000_000;

function migrated(persisted: Record<string, unknown>, version: number): Record<string, unknown> {
  const migrate = useEngagementStore.persist.getOptions().migrate;
  if (!migrate) throw new Error('the engagement store has no migrate');
  return { ...(migrate(persisted, version) as object) };
}

beforeEach(() => {
  useEngagementStore.setState(useEngagementStore.getInitialState());
});

describe('the engagement store migration to v4', () => {
  it('reads a v3 install that was never stamped, stored as 0, as no first launch', () => {
    expect(migrated({ firstLaunchAt: 0, injaShuttleVisitCount: 2 }, 3)).toMatchObject({
      firstLaunchAt: null,
      injaShuttleVisitCount: 2,
    });
  });

  it('keeps a v3 first launch stamp', () => {
    expect(migrated({ firstLaunchAt: NOW }, 3).firstLaunchAt).toBe(NOW);
  });

  it('carries a v2 install through every step to v4', () => {
    const state = migrated({ firstLaunchAt: 0, reviewPromptOutcome: 'positive', lastReviewPromptAt: null }, 2);

    expect(state).toMatchObject({
      firstLaunchAt: null,
      hasGivenPositiveReview: true,
      reviewPromptHistory: {},
      injaShuttleVisitCount: 0,
    });
    expect(state).not.toHaveProperty('reviewPromptOutcome');
  });
});

describe('initFirstLaunchIfNeeded', () => {
  it('stamps the first launch of a new install', () => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW);

    useEngagementStore.getState().initFirstLaunchIfNeeded();

    expect(useEngagementStore.getState().firstLaunchAt).toBe(NOW);
  });

  it('keeps the stamp of an install that already has one', () => {
    useEngagementStore.setState({ firstLaunchAt: NOW - 1000 });

    useEngagementStore.getState().initFirstLaunchIfNeeded();

    expect(useEngagementStore.getState().firstLaunchAt).toBe(NOW - 1000);
  });
});
