import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import CompletedInterview from './CompletedInterview';

function CompletedDate({ date }) {
  return <time dateTime={date}>{new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>;
}

function HistoryList({ token, onSignOut, onOpen }) {
  const [page, setPage] = useState({ items: [], nextCursor: null });
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const query = cursor ? `?${new URLSearchParams({ cursor })}` : '';
    requestApi(`/interviews/history${query}`, { token, signal: controller.signal })
      .then(({ items, nextCursor }) => {
        if (controller.signal.aborted) return;
        setPage(previous => ({ items: cursor ? [...previous.items, ...items] : items, nextCursor }));
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 401) onSignOut();
        else setError('Could not load interview history. Try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [cursor, retry, token, onSignOut]);

  return (
    <>
      {page.items.length > 0 && (
        <ul className="reports-list">
          {page.items.map(item => (
            <li key={item.id} className="report-row">
              <div>
                <h2 id={`interview-title-${item.id}`}><CompletedDate date={item.completedAt} /></h2>
                <div className="report-meta">
                  <span>{item.topics.join(', ')}</span>
                  {item.settings && <span><span className="interview-level">{item.settings.difficulty}</span> · {item.settings.length} {item.settings.length === 1 ? 'question' : 'questions'}</span>}
                  <span>{item.scoredAttempts === 0 ? 'No feedback yet' : `${item.scoredAttempts} of ${item.attemptCount} answers scored`}</span>
                </div>
              </div>
              <button type="button" aria-describedby={`interview-title-${item.id}`} onClick={() => onOpen(item.id)}>Open interview</button>
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status">{cursor ? 'Loading more interviews…' : 'Loading interview history…'}</p>}
      {!loading && !error && page.items.length === 0 && <p className="panel empty-state">Complete a full-stack mock interview to see it here.</p>}
      {error && (
        <div className="history-actions">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => {
            setError('');
            setLoading(true);
            setRetry(count => count + 1);
          }}>Try again</button>
        </div>
      )}
      {page.nextCursor && !error && (
        <div className="history-actions">
          <button type="button" disabled={loading} onClick={() => {
            setLoading(true);
            setCursor(page.nextCursor);
          }}>Load more interviews</button>
        </div>
      )}
    </>
  );
}

function HistoryDetail({ interviewId, token, onSignOut, onBack }) {
  const [session, setSession] = useState(null);
  const [provider, setProvider] = useState(null);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestApi(`/interviews/history/${encodeURIComponent(interviewId)}`, { token, signal: controller.signal })
      .then(({ session, feedbackProvider }) => {
        if (controller.signal.aborted) return;
        setSession(session);
        setProvider(feedbackProvider);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 401) onSignOut();
        else setError({ missing: err.status === 404 });
      });
    return () => controller.abort();
  }, [interviewId, retry, token, onSignOut]);

  return (
    <>
      <div className="history-detail-bar">
        <button type="button" onClick={onBack}>← Interview History</button>
        {session && <CompletedDate date={session.completedAt} />}
      </div>
      {!session && !error && <p role="status">Loading interview…</p>}
      {error && (
        <div className="panel report-panel">
          <p role="alert">{error.missing ? 'This completed interview is unavailable.' : 'Could not load this interview. Try again.'}</p>
          {!error.missing && <button type="button" onClick={() => {
            setError(null);
            setRetry(count => count + 1);
          }}>Try again</button>}
        </div>
      )}
      {session && (
        <CompletedInterview session={session} token={token} feedbackProvider={provider} onUpdate={setSession} onSignOut={onSignOut} />
      )}
    </>
  );
}

export default function InterviewHistory({ interviewId, token, onSignOut, onOpen }) {
  return interviewId ? (
    <HistoryDetail key={interviewId} interviewId={interviewId} token={token} onSignOut={onSignOut} onBack={() => onOpen()} />
  ) : (
    <HistoryList token={token} onSignOut={onSignOut} onOpen={onOpen} />
  );
}
