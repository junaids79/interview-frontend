import React, { useEffect, useRef, useState } from 'react';
import { requestApi } from '../api';
import CompletedInterview from './CompletedInterview';
import InterviewQuestion from './InterviewQuestion';
import InterviewSetup from './InterviewSetup';
import PracticeIcon from './PracticeIcon';
import './MockInterview.css';

export default function MockInterview({ token, onSignOut }) {
  const [session, setSession] = useState(null);
  const [feedbackProvider, setFeedbackProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [startError, setStartError] = useState('');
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
          setLoadError('The local API is missing the interview route. Restart the backend and try again.');
        } else {
          setLoadError('Could not load your interview. Try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, onSignOut, reload]);

  const startInterview = async settings => {
    const signal = request.current.signal;
    setStarting(true);
    setStartError('');
    try {
      const nextSession = await requestApi('/interviews', { token, body: settings, signal });
      if (!signal.aborted) {
        setSession(nextSession);
        setShowSetup(false);
      }
    } catch (err) {
      if (signal.aborted) return;
      if (err.status === 401) onSignOut();
      else setStartError(err.status === 400 ? err.message : 'Could not start an interview. Try again.');
    } finally {
      if (!signal.aborted) setStarting(false);
    }
  };

  return (
    <main className="mock-interview page-width page-content">
      <header className="page-heading practice-title practice-page-heading">
        <PracticeIcon name="written" tile />
        <div>
          <h1>Full-stack mock interview</h1>
          <p>Write answers to technical questions, then review and compare your attempts.</p>
        </div>
      </header>
      {loading && <p role="status">Loading your interview…</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && loadError && (
        <button type="button" onClick={() => {
          setLoadError('');
          setLoading(true);
          setReload(count => count + 1);
        }}>Try again</button>
      )}
      {startError && <p role="alert">{startError}</p>}
      {!loading && !loadError && (!session || showSetup) && (
        <InterviewSetup token={token} onSignOut={onSignOut} onStart={startInterview} starting={starting}
          canCancel={Boolean(session)} onCancel={() => { setShowSetup(false); setStartError(''); }} />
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
      {session?.status === 'completed' && !showSetup && (
        <CompletedInterview session={session} token={token} feedbackProvider={feedbackProvider} onUpdate={setSession} onSignOut={onSignOut}>
          <button type="button" onClick={() => setShowSetup(true)}>Start another interview</button>
        </CompletedInterview>
      )}
    </main>
  );
}
