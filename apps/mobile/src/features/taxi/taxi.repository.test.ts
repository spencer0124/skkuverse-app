import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addTaxiComment,
  createTaxiPost,
  deleteTaxiPost,
  fetchHistoryPage,
  fetchPastPage,
  fetchUpcomingPosts,
  reportTaxi,
  setTaxiPostClosed,
  subscribeTaxiComments,
} from './taxi.repository';

const sdk = vi.hoisted(() => ({
  queries: [] as { path: string; constraints: unknown[] }[],
  docs: [] as { id: string; data: Record<string, unknown> }[],
  calls: [] as { name: string; data: unknown }[],
  answer: {} as unknown,
  deleted: [] as string[],
  snapshotHandler: null as null | ((snap: unknown) => void),
}));

vi.mock('@react-native-firebase/app', () => ({ getApp: () => ({}) }));
vi.mock('@react-native-firebase/firestore', () => ({
  Timestamp: { fromMillis: (ms: number) => ({ ts: ms }) },
  getFirestore: () => ({}),
  collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  doc: (parent: { path: string }, id: string) => ({ path: `${parent.path}/${id}` }),
  where: (field: string, op: string, value: unknown) => ({ where: [field, op, value] }),
  orderBy: (field: string, dir: string) => ({ orderBy: [field, dir] }),
  limit: (n: number) => ({ limit: n }),
  startAfter: (cursor: unknown) => ({ startAfter: cursor }),
  query: (source: { path: string }, ...constraints: unknown[]) => ({ path: source.path, constraints }),
  getDocs: async (q: { path: string; constraints: unknown[] }) => {
    sdk.queries.push(q);
    return { docs: sdk.docs.map((d) => ({ id: d.id, data: () => d.data })) };
  },
  onSnapshot: (q: unknown, onNext: (snap: unknown) => void) => {
    sdk.queries.push(q as { path: string; constraints: unknown[] });
    sdk.snapshotHandler = onNext;
    return () => {};
  },
  deleteDoc: async (ref: { path: string }) => {
    sdk.deleted.push(ref.path);
  },
}));
vi.mock('@react-native-firebase/functions', () => ({
  getFunctions: (_app: unknown, region: string) => ({ region }),
  httpsCallable: (fns: { region: string }, name: string) => async (data: unknown) => {
    sdk.calls.push({ name: `${fns.region}/${name}`, data });
    return { data: sdk.answer };
  },
}));

const stamp = (ms: number) => ({ toMillis: () => ms });

function postData(overrides: Record<string, unknown> = {}) {
  return {
    authorUid: 'u1',
    authorTag: 'abc#1',
    from: { group: 'hssc', label: '인사캠', detail: '정문' },
    to: { group: 'nsc', label: '자과캠', detail: '정문' },
    departAt: stamp(1),
    note: '',
    participantUids: ['u1'],
    participants: [{ uid: 'u1', tag: 'abc#1' }],
    closedByAuthor: false,
    commentCount: 0,
    ...overrides,
  };
}

beforeEach(() => {
  sdk.queries.length = 0;
  sdk.docs = [];
  sdk.calls.length = 0;
  sdk.answer = {};
  sdk.deleted.length = 0;
});

describe('the board queries', () => {
  it('reads upcoming posts with a departAt filter and no limit', async () => {
    sdk.docs = [{ id: 'a', data: postData() }];
    const posts = await fetchUpcomingPosts(5_000);
    expect(sdk.queries[0]).toEqual({ path: 'taxiPosts', constraints: [{ where: ['departAt', '>=', { ts: 5_000 }] }, { orderBy: ['departAt', 'asc'] }] });
    expect(posts.map((p) => p.id)).toEqual(['a']);
  });

  it('reads the first past page newest first, limited to 20', async () => {
    await fetchPastPage(5_000, null);
    expect(sdk.queries[0]?.constraints).toEqual([{ where: ['departAt', '<', { ts: 5_000 }] }, { orderBy: ['departAt', 'desc'] }, { limit: 20 }]);
  });

  it('continues a past page after the last document snapshot, never a field value', async () => {
    sdk.docs = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, data: postData() }));
    const first = await fetchPastPage(5_000, null);
    expect(first.hasMore).toBe(true);
    expect(first.cursor).toMatchObject({ id: 'p19' });
    await fetchPastPage(5_000, first.cursor);
    expect(sdk.queries[1]?.constraints.at(-1)).toEqual({ startAfter: first.cursor });
  });

  it('says there is no more past once a page comes back short', async () => {
    sdk.docs = [{ id: 'a', data: postData() }];
    expect((await fetchPastPage(5_000, null)).hasMore).toBe(false);
  });

  it('reads the caller’s history with one array-contains and the departure order', async () => {
    await fetchHistoryPage('me', null);
    expect(sdk.queries[0]).toEqual({
      path: 'taxiPosts',
      constraints: [{ where: ['participantUids', 'array-contains', 'me'] }, { orderBy: ['departAt', 'desc'] }, { limit: 20 }],
    });
  });

  it('adds no where to a board query other than the one on departAt', async () => {
    await fetchUpcomingPosts(1);
    await fetchPastPage(1, null);
    const fields = sdk.queries.flatMap((q) => q.constraints).flatMap((c) => ('where' in (c as object) ? [(c as { where: string[] }).where[0]] : []));
    expect(fields).toEqual(['departAt', 'departAt']);
  });
});

describe('the comment subscription', () => {
  it('orders the post’s comments by createdAt ascending', () => {
    subscribeTaxiComments('p1', () => {}, () => {});
    expect(sdk.queries[0]).toEqual({ path: 'taxiPosts/p1/taxiComments', constraints: [{ orderBy: ['createdAt', 'asc'] }] });
  });

  it('hands over parsed comments', () => {
    const received: unknown[] = [];
    subscribeTaxiComments('p1', (c) => received.push(c), () => {});
    sdk.snapshotHandler?.({
      docs: [{ id: 'c1', data: () => ({ authorUid: 'u', authorTag: 't#1', text: 'hi', deleted: false, createdAt: stamp(9) }) }],
    });
    expect(received).toEqual([[{ id: 'c1', authorUid: 'u', authorTag: 't#1', text: 'hi', deleted: false, createdAt: 9 }]]);
  });
});

describe('the callables', () => {
  it('calls them in asia-northeast3 and returns the new post id', async () => {
    sdk.answer = { postId: 'new1' };
    const from = { group: 'hssc', label: '인사캠', detail: '정문' };
    const to = { group: 'other', detail: '편의점 앞' } as const;
    const id = await createTaxiPost({ from, to, departAt: 1, note: '' });
    expect(id).toBe('new1');
    expect(sdk.calls).toEqual([{ name: 'asia-northeast3/createTaxiPost', data: { from, to, departAt: 1, note: '' } }]);
  });

  it('fails loudly when createTaxiPost answers with no id', async () => {
    sdk.answer = {};
    await expect(createTaxiPost({ from: { group: 'other', detail: 'x' }, to: { group: 'other', detail: 'y' }, departAt: 1, note: '' })).rejects.toThrow();
  });

  it('sends a post report without commentId and note, and a comment report with both', async () => {
    await reportTaxi({ postId: 'p1', commentId: null, reason: 'spam', note: '' });
    await reportTaxi({ postId: 'p1', commentId: 'c1', reason: 'other', note: '자세히' });
    expect(sdk.calls.map((c) => c.data)).toEqual([
      { postId: 'p1', reason: 'spam' },
      { postId: 'p1', reason: 'other', commentId: 'c1', note: '자세히' },
    ]);
  });

  it('sends the closed flag and comment text as given', async () => {
    await setTaxiPostClosed('p1', false);
    await addTaxiComment('p1', '안녕\n하세요');
    expect(sdk.calls.map((c) => c.data)).toEqual([
      { postId: 'p1', closed: false },
      { postId: 'p1', text: '안녕\n하세요' },
    ]);
  });
});

describe('deleteTaxiPost', () => {
  it('deletes the post document itself', async () => {
    await deleteTaxiPost('p1');
    expect(sdk.deleted).toEqual(['taxiPosts/p1']);
  });
});
