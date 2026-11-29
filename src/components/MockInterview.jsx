import React, { useCallback, useEffect, useRef, useState } from 'react';
import { requestApi } from '../api';
import { cacheDraft, readDraft } from '../interviewDrafts';
import InterviewComparison from './InterviewComparison';
import './MockInterview.css';

function InterviewQuestion({ session, token, onUpdate, onSignOut }) {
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
    <form className="interview-panel" onSubmit={event => { event.preventDefault(); persist(true); }}>
      <p className="interview-progress">
        Question {session.currentQuestion + 1} of {session.questions.length}
        <span>{question.topic}</span>
      </p>
      <h2>{question.prompt}</h2>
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

export default function MockInterview({ token, onSignOut }) {
  const [session, setSession] = useState(null);
  const [feedbackProvider, setFeedbackProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const request = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    requestApi('/interviews', { token, signal: controller.signal })
      .then(({ active, latestCompleted, feedbackProvider }) => {
        if (controller.signal.aborted) return;
        setSession(active ?? latestCompleted);
        setFeedbackProvider(feedbackProvider);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 401) {
          onSignOut();
        } else if (import.meta.env.DEV && err.status === 404) {
          setError('The local API is missing the interview route. Restart the backend and try again.');
        } else {
          setError('Could not load your interview. Try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, onSignOut, reload]);

  const startInterview = async () => {
    const signal = request.current.signal;
    setStarting(true);
    setError('');
    try {
      const nextSession = await requestApi('/interviews', { token, body: {}, signal });
      if (!signal.aborted) setSession(nextSession);
    } catch (err) {
      if (signal.aborted) return;
      if (err.status === 401) onSignOut();
      else setError('Could not start an interview. Try again.');
    } finally {
      if (!signal.aborted) setStarting(false);
    }
  };

  return (
    <main className="mock-interview">
      <h1>Full-stack mock interview</h1>
      {loading && <p role="status">Loading your interview…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && error && !session && (
        <button type="button" onClick={() => {
          setError('');
          setLoading(true);
          setReload(count => count + 1);
        }}>Try again</button>
      )}
      {!loading && !error && !session && (
        <section className="interview-panel">
          <p>Answer three questions on React, Express, and MongoDB. Your progress saves as you go.</p>
          <button type="button" onClick={startInterview} disabled={starting}>
            {starting ? 'Starting…' : 'Start interview'}
          </button>
        </section>
      )}
      {session?.status === 'in-progress' && (
        <InterviewQuestion
          key={`${session.id}:${session.currentQuestion}`}
          session={session}
          token={token}
          onUpdate={setSession}
          onSignOut={onSignOut}
        />
      )}
      {session?.status === 'completed' && (
        <section className="interview-panel">
          <h2>Interview complete</h2>
          <p>Review your answers and save one retry per question.</p>
          {feedbackProvider ? (
            <p>Requesting AI feedback sends the question and selected answer to {feedbackProvider === 'groq' ? 'Groq' : 'Anthropic'}.</p>
          ) : (
            <p>AI feedback needs a provider key on the backend. You can still save and compare your answers.</p>
          )}
          <ol className="interview-answers">
            {session.questions.map(question => (
              <InterviewComparison
                key={`${session.id}:${question.key}`}
                question={question}
                sessionId={session.id}
                token={token}
                feedbackAvailable={Boolean(feedbackProvider)}
                onSignOut={onSignOut}
                onUpdate={updated => setSession(previous => previous?.id === session.id ? {
                  ...previous,
                  questions: previous.questions.map(item => item.key === updated.key ? updated : item),
                } : previous)}
              />
            ))}
          </ol>
          <button type="button" onClick={startInterview} disabled={starting}>
            {starting ? 'Starting…' : 'Start another interview'}
          </button>
        </section>
      )}
    </main>
  );
}
