import React, { useCallback, useEffect, useRef, useState } from 'react';
import { requestApi } from '../api';
import { cacheDraft, readDraft } from '../interviewDrafts';

export default function InterviewQuestion({ session, token, onUpdate, onSignOut }) {
  const [answer, setAnswer] = useState(() => readDraft(session));
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const answerRef = useRef(answer);
  const activeRequest = useRef(null);
  const question = session.questions[session.currentQuestion];
  const dirty = answer !== session.draft;

  useEffect(() => () => activeRequest.current?.controller.abort(), []);

  const persist = useCallback(async (submit) => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    const text = answerRef.current;
    const saving = submit ? undefined : text;
    activeRequest.current = { controller, saving };
    if (!submit) cacheDraft(session, text, saving);
    setPending(submit ? 'submit' : 'draft');
    setError('');

    try {
      const updated = await requestApi(`/interviews/${session.id}/${submit ? 'answers' : 'draft'}`, {
        token,
        method: submit ? 'POST' : 'PATCH',
        signal: controller.signal,
        body: {
          questionIndex: session.currentQuestion,
          revision: session.revision,
          answer: text,
        },
      });
      if (controller.signal.aborted) return;
      if (submit) cacheDraft(session, session.draft);
      else cacheDraft(updated, answerRef.current);
      onUpdate(updated);
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err.status === 401) {
        onSignOut();
      } else if (err.status === 409 && err.data?.session) {
        setError('This question changed in another tab. Review your draft before saving again.');
        onUpdate(err.data.session);
      } else {
        setError(submit ? 'Could not submit your answer. Try again.' : 'Could not save your draft. Try again.');
      }
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }, [session, token, onUpdate, onSignOut]);

  useEffect(() => {
    if (!dirty || pending || error) return;
    const timer = setTimeout(() => persist(false), 450);
    return () => clearTimeout(timer);
  }, [answer, dirty, pending, error, persist]);

  return (
    <form className="panel interview-panel" onSubmit={event => { event.preventDefault(); persist(true); }}>
      <header className="interview-question-heading">
        <p className="interview-progress">
          Question {session.currentQuestion + 1} of {session.questions.length}
          <span>{question.topic}</span>
          {session.settings && <span className="interview-level">{question.difficulty}</span>}
        </p>
        <progress className="interview-meter" value={session.currentQuestion} max={session.questions.length}
          aria-label="Questions answered" />
        <h2>{question.prompt}</h2>
      </header>
      <label htmlFor="interview-answer">Your answer</label>
      <textarea
        id="interview-answer"
        maxLength={8000}
        rows={8}
        value={answer}
        disabled={pending === 'submit'}
        onChange={event => {
          const text = event.target.value;
          answerRef.current = text;
          setAnswer(text);
          setError('');
          cacheDraft(session, text, activeRequest.current?.saving);
        }}
      />
      {error ? <p role="alert">{error}</p> : (
        <p role="status" className="interview-status">
          {pending === 'submit' ? 'Submitting answer…' :
            pending || dirty ? 'Saving draft…' :
            session.revision > 0 && session.draft ? 'Draft saved' : 'Drafts save as you type.'}
        </p>
      )}
      <div className="interview-actions">
        <button type="button" disabled={!dirty || Boolean(pending)} onClick={() => persist(false)}>
          Save draft
        </button>
        <button type="submit" disabled={!answer.trim() || Boolean(pending)}>
          {session.currentQuestion + 1 === session.questions.length ? 'Finish interview' : 'Submit and continue'}
        </button>
      </div>
    </form>
  );
}
