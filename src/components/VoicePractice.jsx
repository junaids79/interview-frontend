import React, { useEffect, useRef, useState } from 'react';
import { practiceModes, requestPracticeQuestion } from '../practiceQuestions';
import { requestApi } from '../api';
import { defaultSpeechLanguage, speechLanguages, startSpeechCapture } from '../speechCapture';
import DownloadReportButton from './DownloadReportButton';
import PracticeIcon from './PracticeIcon';
import RubricFeedback from './RubricFeedback';
import VoicePracticeSetup from './VoicePracticeSetup';
import './VoicePractice.css';

export default function VoicePractice({ active, onSignOut, onNavigate, onReportSaved }) {
  const [question, setQuestion] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [report, setReport] = useState(null);
  const [sessionMode, setSessionMode] = useState('technical');
  const [speechLanguage, setSpeechLanguage] = useState(defaultSpeechLanguage);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [scrollRequest, setScrollRequest] = useState(0);
  const practiceRef = useRef(null);
  const speech = useRef(null);
  const lifetime = useRef(null);
  const submissionId = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => {
      controller.abort();
      speech.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!active) speech.current?.stop();
  }, [active]);

  useEffect(() => {
    if (!scrollRequest) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    practiceRef.current?.scrollIntoView({ behavior, block: 'start' });
  }, [scrollRequest]);

  function updateTranscript(value) {
    submissionId.current = null;
    setTranscript(value);
    setReport(null);
  }

  function showError(error, fallback) {
    if (error.status === 401) onSignOut();
    else setError(error.status ? error.message : fallback);
  }

  async function generateQuestion() {
    if (pending) return;
    await runRequest('question', 'Could not load a practice question. Try again.', async signal => {
      const next = await requestPracticeQuestion(sessionMode, question?.key, signal);
      if (signal.aborted) return;
      updateTranscript('');
      setQuestion(next);
      setScrollRequest(count => count + 1);
    });
  }

  async function runRequest(action, fallback, work) {
    const { signal } = lifetime.current;
    setPending(action);
    setError('');
    try {
      await work(signal);
    } catch (error) {
      if (!signal.aborted) showError(error, fallback);
    } finally {
      if (!signal.aborted) setPending(null);
    }
  }

  function startRecording() {
    if (!question || pending) return;
    setError('');
    const prefix = transcript.trim();
    try {
      speech.current = startSpeechCapture({
        interimResults: true,
        language: speechLanguage,
        onTranscript: value => updateTranscript([prefix, value].filter(Boolean).join(' ').slice(0, 8000)),
        onEnd: () => {
          speech.current = null;
          setPending(null);
        },
        onError: setError,
      });
      setPending('recording');
    } catch (error) {
      setError(error instanceof DOMException ? 'Could not start the microphone. You can type your answer instead.' : error.message);
    }
  }

  async function analyzeAnswer() {
    if (pending || !question || !transcript.trim() || report) return;
    submissionId.current ??= crypto.randomUUID();
    await runRequest('feedback', 'Could not request feedback. Your transcript is still available.', async signal => {
      const saved = await requestApi('/interviews/voice-feedback', {
        signal,
        body: { questionKey: question.key, transcript, submissionId: submissionId.current },
      });
      if (signal.aborted) return;
      setReport(saved.report);
      onReportSaved(saved.id);
    });
  }

  if (!active) return null;

  return (
    <main className="voice-practice page-width page-content">
      <header className="page-heading practice-title practice-page-heading">
        <PracticeIcon name="voice" tile />
        <div>
          <h1>Voice Practice</h1>
          <p>Answer a question aloud and review rubric feedback on what you said.</p>
        </div>
      </header>
      <VoicePracticeSetup
        mode={sessionMode}
        hasQuestion={Boolean(question)}
        busy={Boolean(pending)}
        loading={pending === 'question'}
        onModeChange={type => { updateTranscript(''); setSessionMode(type); setQuestion(null); setError(''); }}
        onQuestion={generateQuestion}
        onBrowse={() => onNavigate('practice-set')}
      />
      {error && <p className="voice-error" role="alert">{error}</p>}
      {question && (
        <section className="practice-content" ref={practiceRef} aria-label="Practice recording">
          <div className="panel">
            <p className="practice-prompt-label">{practiceModes[sessionMode].label} question</p>
            <h2 className="practice-prompt">{question.prompt}</h2>
            <label className="voice-language">Speech language <select value={speechLanguage} onChange={event => setSpeechLanguage(event.target.value)} disabled={Boolean(pending) || Boolean(report)}>{Object.entries(speechLanguages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
            <div className="voice-actions">
              {pending === 'recording' ? (
                <button type="button" className="button button-danger" onClick={() => speech.current?.stop()}>
                  <span className="voice-recording-dot" /> Stop recording
                </button>
              ) : (
                <button type="button" className="button" disabled={Boolean(pending) || transcript.length >= 8000} onClick={startRecording}>
                  <PracticeIcon name="voice" /> {transcript.trim() ? 'Continue recording' : 'Record answer'}
                </button>
              )}
              <button type="button" className="button button-secondary" onClick={analyzeAnswer}
                disabled={Boolean(pending) || !transcript.trim() || Boolean(report)}>
                {pending === 'feedback' ? 'Analyzing answer…' : 'Analyze answer'}
              </button>
              <button type="button" className="text-button" onClick={() => onNavigate('camera-practice')}>
                <PracticeIcon name="face" /> Answer on camera
              </button>
            </div>
            <div className="voice-transcript">
              <div className="voice-transcript-heading">
                <label htmlFor="voice-transcript">Your transcript</label>
                <span className="voice-word-count">{transcript.trim() ? transcript.trim().split(/\s+/).length : 0} words</span>
              </div>
              <textarea id="voice-transcript" rows={5} maxLength={8000} value={transcript} disabled={Boolean(pending)}
                placeholder="Record your answer or type it here" onChange={event => { updateTranscript(event.target.value); setError(''); }} />
              <p>Your browser may use an online speech service. Requesting feedback sends the question and transcript to the AI provider and saves the report to your account.</p>
            </div>
          </div>
          {report && (
            <section className="panel" aria-labelledby="voice-feedback-title">
              <h2 className="voice-result-title" id="voice-feedback-title">Answer feedback</h2>
              <div className="voice-overall-score">
                <strong className="voice-score-value">{report.scores.overall}</strong>
                <span>/ 10 overall</span>
              </div>
              <RubricFeedback feedback={report.rubricFeedback} />
              <p role="status">Report saved to My Reports.</p>
              <div className="voice-actions">
                <DownloadReportButton report={report} label="Download PDF Report" />
                <button type="button" className="button button-secondary" disabled={Boolean(pending)} onClick={generateQuestion}>Next question</button>
              </div>
            </section>
          )}
        </section>
      )}
    </main>
  );
}
