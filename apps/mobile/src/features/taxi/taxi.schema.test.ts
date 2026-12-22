import { describe, expect, it } from 'vitest';
import { parseTaxiComments, parseTaxiPost, parseTaxiPosts, taxiSpotListSchema } from './taxi.schema';

const stamp = (ms: number) => ({ toMillis: () => ms });

function postDoc(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    authorUid: 'u1',
    authorTag: 'abc#4821',
    route: 'hssc_to_nsc',
    place: { id: 'gate', label: '정문' },
    departAt: stamp(1_000),
    note: '',
    participantUids: ['u1'],
    participants: [{ uid: 'u1', tag: 'abc#4821' }],
    closedByAuthor: false,
    commentCount: 0,
    reportCount: 3,
    createdAt: stamp(500),
    ...overrides,
  };
}

describe('parseTaxiPost', () => {
  it('reads the contract fields, turns timestamps into epoch ms and drops operator fields', () => {
    expect(parseTaxiPost(postDoc())).toEqual({
      id: 'p1',
      authorUid: 'u1',
      authorTag: 'abc#4821',
      route: 'hssc_to_nsc',
      place: { id: 'gate', label: '정문' },
      departAt: 1_000,
      note: '',
      participantUids: ['u1'],
      participants: [{ uid: 'u1', tag: 'abc#4821' }],
      closedByAuthor: false,
      commentCount: 0,
    });
  });

  it('keeps free text as a place with a null id', () => {
    expect(parseTaxiPost(postDoc({ place: { id: null, label: '편의점 앞' } }))?.place).toEqual({ id: null, label: '편의점 앞' });
  });

  it.each([
    ['a route this build does not know', { route: 'nsc_to_somewhere' }],
    ['a missing departure', { departAt: undefined }],
    ['a departure that is no timestamp', { departAt: 1_000 }],
    ['the old departure range and no departAt', { departAt: undefined, departFrom: stamp(1_000), departTo: stamp(2_000) }],
    ['no author', { authorUid: '' }],
    ['no spot label', { place: { id: 'x', label: '' } }],
  ])('refuses a post with %s', (_name, overrides) => {
    expect(parseTaxiPost(postDoc(overrides))).toBeNull();
  });

  it('tolerates a missing optional field', () => {
    const post = parseTaxiPost(postDoc({ note: undefined, closedByAuthor: undefined, commentCount: undefined }));
    expect(post).toMatchObject({ note: '', closedByAuthor: false, commentCount: 0 });
  });

  it('drops a malformed participant and keeps the rest', () => {
    const post = parseTaxiPost(postDoc({ participants: [{ uid: 'u1', tag: 'a#1' }, { tag: 'no-uid' }, 7] }));
    expect(post?.participants).toEqual([{ uid: 'u1', tag: 'a#1' }]);
  });
});

describe('parseTaxiPosts', () => {
  it('drops only the unreadable posts of a list', () => {
    const posts = parseTaxiPosts([postDoc({ id: 'a' }), postDoc({ id: 'b', route: 'x' }), postDoc({ id: 'c' })]);
    expect(posts.map((p) => p.id)).toEqual(['a', 'c']);
  });
});

describe('parseTaxiComments', () => {
  it('reads a live comment and a placeholder', () => {
    const comments = parseTaxiComments([
      { id: 'c1', authorUid: 'u1', authorTag: 'abc#1', text: 'hi', deleted: false, createdAt: stamp(10), reportCount: 0 },
      { id: 'c2', authorUid: null, authorTag: '', text: '', deleted: true, createdAt: stamp(20), reportCount: 1 },
    ]);
    expect(comments).toEqual([
      { id: 'c1', authorUid: 'u1', authorTag: 'abc#1', text: 'hi', deleted: false, createdAt: 10 },
      { id: 'c2', authorUid: null, authorTag: '', text: '', deleted: true, createdAt: 20 },
    ]);
  });

  it('drops a comment with no createdAt', () => {
    expect(parseTaxiComments([{ id: 'c1', text: 'hi', deleted: false }])).toEqual([]);
  });
});

describe('taxiSpotListSchema', () => {
  it('reads the list and drops an entry with an unusable id or campus', () => {
    const { departureSpots } = taxiSpotListSchema.parse({
      departureSpots: [
        { id: 'main-gate', label: '정문', campus: 'hssc' },
        { id: 'Bad Id', label: '?', campus: 'hssc' },
        { id: 'lab', label: '공학관', campus: 'moon' },
        { id: 'dorm', label: '기숙사', campus: 'nsc', extra: true },
      ],
    });
    expect(departureSpots).toEqual([
      { id: 'main-gate', label: '정문', campus: 'hssc' },
      { id: 'dorm', label: '기숙사', campus: 'nsc' },
    ]);
  });
});
