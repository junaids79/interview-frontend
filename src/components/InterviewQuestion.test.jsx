// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import InterviewQuestion from './InterviewQuestion';
import { cacheDraft } from '../interviewDrafts';
import { requestApi } from '../api';

vi.mock('../api', () => ({ requestApi: vi.fn() }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('restores a cached draft and submits its current revision to autosave', async () => {
  vi.useFakeTimers();
  const session = {
    id: 'session',
    currentQuestion: 0,
    revision: 3,
    draft: 'Saved on the server',
    questions: [{ topic: 'React', prompt: 'How do you use state?' }],
  };
  cacheDraft(session, 'Typing before refresh');
  const onUpdate = vi.fn();
  render(<InterviewQuestion session={session} onUpdate={onUpdate} onSignOut={vi.fn()} />);
  const textbox = screen.getByRole('textbox', { name: 'Your answer' });
  expect(textbox.value).toBe('Typing before refresh');
  fireEvent.change(textbox, { target: { value: 'Updated answer' } });
  const updated = { ...session, draft: 'Updated answer', revision: 4 };
  requestApi.mockResolvedValue(updated);

  await act(() => vi.advanceTimersByTimeAsync(450));
  expect(requestApi).toHaveBeenCalledWith('/interviews/session/draft', expect.objectContaining({
    method: 'PATCH',
    body: { questionIndex: 0, revision: 3, answer: 'Updated answer' },
  }));
  expect(onUpdate).toHaveBeenCalledWith(updated);
});
