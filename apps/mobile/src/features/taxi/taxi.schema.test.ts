import { describe, expect, it } from 'vitest';
import { parseTaxiComments, parseTaxiPost, parseTaxiPosts } from './taxi.schema';

const stamp = (ms: number) => ({ toMillis: () => ms });

function postDoc(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    authorUid: 'u1',
    authorTag: 'abc#4821',
    from: { group: 'hssc', detail: '정문' },
    to: { group: 'hyehwa-station', detail: '4번 출구' },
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
      from: { group: 'hssc', detail: '정문' },
      to: { group: 'hyehwa-station', detail: '4번 출구' },
      departAt: 1_000,
      note: '',
      participantUids: ['u1'],
      participants: [{ uid: 'u1', tag: 'abc#4821' }],
      closedByAuthor: false,
      commentCount: 0,
    });
  });

  it('reads an other place as its detail and drops a field the place does not have', () => {
    expect(parseTaxiPost(postDoc({ to: { group: 'other', detail: '편의점 앞', label: 'x' } }))?.to).toEqual({ group: 'other', detail: '편의점 앞' });
  });

  it.each([
    ['a group this build does not know', { from: { group: 'gangnam-station', detail: '1번 출구' } }],
    ['a missing arrival detail', { to: { group: 'nsc' } }],
    ['an empty departure detail', { from: { group: 'hssc', detail: '' } }],
    ['no departure place', { from: undefined }],
    ['the old route and place and no from or to', { from: undefined, to: undefined, route: 'hssc_to_nsc', place: { id: 'gate', label: '정문' } }],
    ['a missing departure', { departAt: undefined }],
    ['a departure that is no timestamp', { departAt: 1_000 }],
    ['the old departure range and no departAt', { departAt: undefined, departFrom: stamp(1_000), departTo: stamp(2_000) }],
    ['no author', { authorUid: '' }],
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
    const posts = parseTaxiPosts([postDoc({ id: 'a' }), postDoc({ id: 'b', to: { group: 'x', detail: 'y' } }), postDoc({ id: 'c' })]);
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
