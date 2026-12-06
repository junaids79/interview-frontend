// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cacheDraft, clearDraftCache, readDraft } from './interviewDrafts';

const session = { id: 'session', currentQuestion: 0, revision: 3, draft: 'Server draft' };

afterEach(() => sessionStorage.clear());

describe('interview draft recovery', () => {
  it('restores unsent edits for the current revision', () => {
    cacheDraft(session, 'Unsaved edits');
    expect(readDraft(session)).toBe('Unsaved edits');
    expect(readDraft({ ...session, currentQuestion: 1, draft: '' })).toBe('');
  });

  it('recovers newer typing when the server acknowledged an earlier save', () => {
    cacheDraft(session, 'Still typing', 'Earlier save');
    expect(readDraft({ ...session, revision: 4, draft: 'Earlier save' })).toBe('Still typing');
    expect(readDraft({ ...session, revision: 4, draft: 'From another tab' })).toBe('From another tab');
  });

  it('clears draft data on sign-out without removing unrelated state', () => {
    cacheDraft(session, 'Local edit');
    sessionStorage.setItem('unrelated', 'keep');
    clearDraftCache();
    expect(readDraft(session)).toBe('Server draft');
    expect(sessionStorage.getItem('unrelated')).toBe('keep');
  });
});
