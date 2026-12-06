import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import './InterviewProgress.css';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export default function InterviewProgress({ token, onSignOut, onOpen }) {
  const [status, setStatus] = useState({ loading: true });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestApi('/interviews/progress', { token, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setStatus({ data }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSignOut();
        else setStatus({ error: true });
      });
    return () => controller.abort();
  }, [token, onSignOut, reload]);

  if (status.loading) return <p role="status">Loading your progress…</p>;
  if (status.error) return (
    <section className="panel report-panel">
      <p role="alert">Could not load your progress. Please try again.</p>
      <button type="button" onClick={() => { setStatus({ loading: true }); setReload(count => count + 1); }}>Try again</button>
    </section>
  );

  const { completedInterviews, topics, retries } = status.data;
  const questionsAnswered = topics.reduce((total, topic) => total + topic.answered, 0);

  return (
    <section className="practice-progress" aria-labelledby="practice-progress-title">
      <h2 id="practice-progress-title">Practice progress</h2>
      <dl className="progress-totals">
        <div><dt>Completed interviews</dt><dd>{completedInterviews}</dd></div>
        <div><dt>Questions answered</dt><dd>{questionsAnswered}</dd></div>
        <div><dt>Improved retries</dt><dd>{retries.compared ? <>{retries.improved} <small>of {retries.compared} compared</small></> : '—'}</dd></div>
      </dl>
      <div className="progress-sections">
        <section className="panel report-panel">
          <h3>Practice by topic</h3>
          {topics.length ? (
            <ul className="progress-topics">
              {topics.map(({ topic, answered }) => (
                <li key={topic}>
                  <div><span>{topic}</span><strong>{answered}</strong></div>
                  <meter min="0" max={questionsAnswered} value={answered} aria-label={`${topic} questions answered`} />
                </li>
              ))}
            </ul>
          ) : <p>Complete a mock interview to see your practice by topic.</p>}
        </section>
        <section className="panel report-panel">
          <h3>Recent retry comparisons</h3>
          {retries.recent.length ? (
            <ul className="progress-retries">
              {retries.recent.map(({ sessionId, questionKey, topic, original, retry, maximum, scoredAt, change }) => (
                <li key={`${sessionId}-${questionKey}`}>
                  <div>
                    <strong>{topic}</strong>
                    <span>{scoredAt ? dateFormat.format(new Date(scoredAt)) : ''}</span>
                  </div>
                  <p>{original}/{maximum} → {retry}/{maximum} <strong>({change > 0 ? '+' : ''}{change})</strong></p>
                  <button type="button" onClick={() => onOpen(sessionId)}>Open interview</button>
                </li>
              ))}
            </ul>
          ) : <p>Review an original answer and its retry to see a comparison here.</p>}
          <p className="report-meta">Score changes use matching rubrics and models.</p>
        </section>
      </div>
    </section>
  );
}
