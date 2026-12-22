import { describe, expect, it } from 'vitest';
import type { TaxiAccess } from '../taxi.types';
import { toPostMenuActions } from './post-menu.rules';

const access = (overrides: Partial<TaxiAccess>): TaxiAccess => ({
  role: 'visitor',
  canJoin: false,
  canLeave: false,
  canRemoveParticipants: false,
  canToggleClosed: false,
  canDelete: false,
  canComment: false,
  canReport: false,
  ...overrides,
});

const authorOpen = access({ role: 'author', canRemoveParticipants: true, canToggleClosed: true, canDelete: true, canComment: true });
const authorPast = access({ role: 'author', canDelete: true, canComment: true });
const participantOpen = access({ role: 'participant', canLeave: true, canComment: true, canReport: true });
const participantPast = access({ role: 'participant', canComment: true, canReport: true });
const visitorOpen = access({ canJoin: true, canReport: true });
const visitorPast = access({ canReport: true });

describe('toPostMenuActions', () => {
  it.each([
    ['the author of an open post closes it, asks and deletes, last', authorOpen, false, ['close', 'inquire', 'delete']],
    ['the author of a post they closed reopens it instead', authorOpen, true, ['reopen', 'inquire', 'delete']],
    ['the author of a past post can only ask and delete', authorPast, false, ['inquire', 'delete']],
    ['a participant of an open post leaves, reports and asks', participantOpen, false, ['leave', 'report', 'inquire']],
    ['a participant of a past post can no longer leave', participantPast, false, ['report', 'inquire']],
    ['a visitor reports and asks', visitorOpen, false, ['report', 'inquire']],
    ['a visitor of a past post reports and asks', visitorPast, true, ['report', 'inquire']],
  ] as const)('%s', (_name, given, closedByAuthor, expected) => {
    expect(toPostMenuActions(given, closedByAuthor)).toStrictEqual(expected);
  });
});
