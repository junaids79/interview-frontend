import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import ProgressCharts from './ProgressCharts';
import './InterviewProgress.css';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export default function InterviewProgress({ onSignOut, onNavigate }) {
  const [status, setStatus] = useState({ loading: true });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestApi('/interviews/progress', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setStatus({ data }); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSignOut();
        else setStatus({ error: true });
      });
    return () => controller.abort();
  }, [onSignOut, reload]);

  if (status.loading) return <p role="status">Loading your progress…</p>;
  if (status.error) return (
    <section className="panel report-panel">
      <p role="alert">Could not load your progress. Please try again.</p>
      <button type="button" onClick={() => { setStatus({ loading: true }); setReload(count => count + 1); }}>Try again</button>
    </section>
  );

  const { completedInterviews, topics, voiceModes = [], retries } = status.data;
  const questionsAnswered = topics.reduce((total, topic) => total + topic.answered, 0);
  const voiceReports = voiceModes.reduce((total, mode) => total + mode.answered, 0);

  return (
    <section className="practice-progress" aria-labelledby="practice-progress-title">
      <h2 id="practice-progress-title">All-time progress</h2>
      <dl className="progress-totals">
        <div><dt>Completed interviews</dt><dd>{completedInterviews}</dd></div>
        <div><dt>Mock answers</dt><dd>{questionsAnswered}</dd></div>
        <div><dt>Voice reports</dt><dd>{voiceReports}</dd></div>
        <div><dt>Improved retries</dt><dd>{retries.compared ? <>{retries.improved} <small>of {retries.compared} compared</small></> : '—'}</dd></div>
      </dl>
      <ProgressCharts topics={topics} voiceModes={voiceModes} onNavigate={onNavigate} />
      {completedInterviews > 0 && (
        <section className="panel report-panel progress-comparisons">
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
                  <button type="button" onClick={() => onNavigate('#interview-history/' + sessionId)}>Open interview</button>
                </li>
              ))}
            </ul>
          ) : <p>Review an original answer and its retry to see a comparison here.</p>}
          <p className="report-meta">Score changes use matching rubrics and models.</p>
        </section>
      )}
    </section>
  );
}
