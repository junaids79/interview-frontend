import React, { useCallback, useEffect, useRef, useState } from 'react';
import { requestApi } from '../api';
import { practiceModes, requestPracticeQuestion } from '../practiceQuestions';
import { defaultSpeechLanguage, speechLanguages, startSpeechCapture } from '../speechCapture';
import RubricFeedback from './RubricFeedback';
import PracticeIcon from './PracticeIcon';
import './VideoAnalysis.css';

const steps = ['Question', 'Camera & record', 'Results'];
const fillerWords = new Set(['um', 'uh', 'er', 'erm', 'hmm']);
const transcriptLimit = 8000;

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function speechMetrics(transcript, duration) {
  const words = transcript.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
  return {
    pace: words.length && duration >= 1 ? Math.round(words.length * 60 / duration) : null,
    fillers: words.length ? words.filter(word => fillerWords.has(word)).length : null,
  };
}

function stopTracks(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

function PrivacyNote() {
  return <p className="video-note"><strong>Video stays in your browser.</strong></p>;
}

export default function VideoAnalysis({ onSignOut }) {
  const cameraRequest = useRef(null);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  const stepHeading = useRef(null);
  const attemptRef = useRef(null);
  const playbackRef = useRef('');
  const feedbackRequest = useRef(null);
  const questionRequest = useRef(null);

  const [phase, setPhase] = useState('setup');
  const [mode, setMode] = useState('technical');
  const [question, setQuestion] = useState('');
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [speechLanguage, setSpeechLanguage] = useState(defaultSpeechLanguage);
  const [cameraPending, setCameraPending] = useState(false);
  const [questionPending, setQuestionPending] = useState(false);
  const [captureError, setCaptureError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [clip, setClip] = useState(null);
  const [recognizedTranscript, setRecognizedTranscript] = useState('');
  const [editedTranscript, setEditedTranscript] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [feedbackPending, setFeedbackPending] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  const isCapture = phase === 'preview' || phase === 'recording' || phase === 'finishing';
  const currentStep = phase === 'setup' ? 0 : isCapture ? 1 : 2;
  const transcript = editedTranscript ?? recognizedTranscript;
  const metrics = clip ? speechMetrics(transcript, clip.duration) : null;

  const releaseMedia = useCallback(() => {
    cameraRequest.current = null;
    const attempt = attemptRef.current;
    attemptRef.current = null;
    if (attempt && attempt.recorder.state !== 'inactive') attempt.recorder.stop();
    attempt?.speech?.abort();
    stopTracks(streamRef.current);
    streamRef.current = null;
    if (playbackRef.current) URL.revokeObjectURL(playbackRef.current);
    playbackRef.current = '';
  }, []);

  useEffect(() => () => {
    releaseMedia();
    feedbackRequest.current?.abort();
    questionRequest.current?.abort();
  }, [releaseMedia]);

  useEffect(() => {
    if (isCapture && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isCapture]);

  useEffect(() => {
    if (phase === 'preview' || phase === 'results') stepHeading.current?.focus();
  }, [phase]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const attempt = attemptRef.current;
    const timer = setInterval(() => setElapsed((performance.now() - attempt.startedAt) / 1000), 250);
    return () => clearInterval(timer);
  }, [phase]);

  async function startCamera() {
    if (cameraRequest.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function') {
      setCaptureError('Camera recording is unavailable. Try a browser with recording support on a secure connection.');
      return;
    }

    const request = {};
    cameraRequest.current = request;
    setCameraPending(true);
    setCaptureError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (cameraRequest.current !== request) {
        stopTracks(stream);
        return;
      }
      streamRef.current = stream;
      setPhase('preview');
    } catch (error) {
      if (cameraRequest.current !== request) return;
      setCaptureError(error.name === 'NotAllowedError'
        ? 'Allow access to your camera and microphone, then try again.'
        : 'Could not open your camera and microphone. Check that both are connected and available.');
    } finally {
      if (cameraRequest.current === request) {
        cameraRequest.current = null;
        setCameraPending(false);
      }
    }
  }

  function startRecording() {
    if (!streamRef.current || attemptRef.current) return;
    setCaptureError('');
    let recorder;
    try {
      recorder = new MediaRecorder(streamRef.current);
      recorder.start();
    } catch {
      setCaptureError('Could not start recording. Try opening the camera again.');
      return;
    }

    const attempt = { recorder, speech: null, startedAt: performance.now(), stoppedAt: null };
    const chunks = [];
    attemptRef.current = attempt;
    recorder.ondataavailable = ({ data }) => {
      if (attemptRef.current === attempt && data.size) chunks.push(data);
    };
    recorder.onerror = () => {
      if (attemptRef.current === attempt) setCaptureError('The recording ended unexpectedly.');
    };
    recorder.onstop = () => {
      if (attemptRef.current !== attempt) return;
      const stoppedAt = attempt.stoppedAt ?? performance.now();
      if (attempt.stoppedAt === null) attempt.speech?.stop();
      stopTracks(streamRef.current);
      streamRef.current = null;
      const recording = new Blob(chunks, { type: recorder.mimeType });
      chunks.length = 0;
      if (recording.size) playbackRef.current = URL.createObjectURL(recording);
      setClip({ url: playbackRef.current, duration: (stoppedAt - attempt.startedAt) / 1000 });
      setPhase('results');
    };

    if (autoTranscribe) {
      try {
        attempt.speech = startSpeechCapture({
          language: speechLanguage,
          onTranscript: text => { if (attemptRef.current === attempt) setRecognizedTranscript(text); },
          onEnd: () => { attempt.speech = null; },
          onError: setCaptureError,
        });
      } catch {
        setCaptureError('Automatic transcription is unavailable. You can enter a transcript after recording.');
      }
    }

    setElapsed(0);
    setPhase('recording');
  }

  function stopRecording() {
    const attempt = attemptRef.current;
    if (!attempt || attempt.recorder.state === 'inactive') return;
    attempt.stoppedAt = performance.now();
    attempt.recorder.stop();
    attempt.speech?.stop();
    setPhase('finishing');
  }

  function resetRecording() {
    releaseMedia();
    feedbackRequest.current?.abort();
    feedbackRequest.current = null;
    setClip(null);
    setCaptureError('');
    setRecognizedTranscript('');
    setEditedTranscript(null);
    setFeedback(null);
    setFeedbackError('');
    setFeedbackPending(false);
    setPhase('setup');
  }

  async function chooseQuestion() {
    if (questionRequest.current) return;
    const controller = new AbortController();
    questionRequest.current = controller;
    setQuestionPending(true);
    setCaptureError('');
    try {
      const next = await requestPracticeQuestion(mode, question, controller.signal);
      if (!controller.signal.aborted) setQuestion(next.prompt);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 401) onSignOut();
      else setCaptureError('Could not load a practice question. You can type one or try again.');
    } finally {
      if (!controller.signal.aborted) {
        questionRequest.current = null;
        setQuestionPending(false);
      }
    }
  }

  async function reviewAnswer() {
    if (feedbackRequest.current || !transcript.trim() || transcript.length > transcriptLimit) return;
    const controller = new AbortController();
    feedbackRequest.current = controller;
    setEditedTranscript(transcript);
    setFeedbackPending(true);
    setFeedbackError('');
    try {
      const data = await requestApi('/interviews/video-feedback', {
        signal: controller.signal,
        body: { question, mode, transcript },
      });
      if (!controller.signal.aborted) setFeedback(data.feedback);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 401) onSignOut();
      else setFeedbackError(error.status ? error.message : 'Could not request answer feedback. Try again.');
    } finally {
      if (!controller.signal.aborted) {
        feedbackRequest.current = null;
        setFeedbackPending(false);
      }
    }
  }

  return (
    <main className="page-width page-content video-page">
      <header className="page-heading practice-title practice-page-heading">
        <PracticeIcon name="face" tile />
        <div>
          <h1>Camera Practice</h1>
          <p>Record a practice answer, replay it, and review your speaking pace and transcript.</p>
        </div>
      </header>
      <ol className="video-steps" aria-label="Recording progress">
        {steps.map((label, index) => (
          <li key={label} aria-current={index === currentStep ? 'step' : undefined} className={index < currentStep ? 'video-step-complete' : undefined}>
            <span aria-hidden="true">{index < currentStep ? '✓' : index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <section className="panel video-panel">
        {phase === 'setup' && (
          <>
            <h2>Choose a question</h2>
            <div className="video-setup-layout">
              <div className="video-question-fields">
                <div className="video-question-tools">
                  <label className="video-field">
                    Practice mode
                    <select value={mode} onChange={event => setMode(event.target.value)} disabled={cameraPending || questionPending}>
                      {Object.entries(practiceModes).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </label>
                  <button type="button" className="button button-secondary" disabled={cameraPending || questionPending}
                    onClick={chooseQuestion}>{questionPending ? 'Loading question…' : 'Random question'}</button>
                </div>
                <label className="video-field">
                  Interview question (optional)
                  <textarea value={question} onChange={event => setQuestion(event.target.value)}
                    rows={3} maxLength={1000} disabled={cameraPending || questionPending} placeholder="Type a question or choose one at random" />
                </label>
              </div>
              <div className="video-privacy">
                <PrivacyNote />
                <label className="video-checkbox">
                  <input type="checkbox" checked={autoTranscribe} disabled={cameraPending || questionPending}
                    onChange={event => setAutoTranscribe(event.target.checked)} />
                  <PracticeIcon name="voice" />
                  Auto-transcribe speech
                </label>
                <label className="video-field">Speech language <select value={speechLanguage} onChange={event => setSpeechLanguage(event.target.value)} disabled={!autoTranscribe || cameraPending || questionPending}>{Object.entries(speechLanguages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
                <p className="video-note">Your browser may use an online speech service. You can also enter a transcript yourself after recording.</p>
              </div>
            </div>
            <div className="video-actions">
              <button type="button" className="button" onClick={startCamera} disabled={cameraPending || questionPending}>
                <PracticeIcon name="face" />
                {cameraPending ? 'Opening camera…' : 'Open camera'}
              </button>
            </div>
          </>
        )}
        {isCapture && (
          <>
            <div className="video-capture-heading">
              <h2 ref={stepHeading} tabIndex={-1}>{phase === 'preview' ? 'Camera preview' : phase === 'recording' ? 'Recording' : 'Finishing recording…'}</h2>
              {phase !== 'preview' && <span className="video-timer">{formatDuration(elapsed)}</span>}
            </div>
            <PrivacyNote />
            {question && <p className="video-prompt">{question}</p>}
            <video ref={videoRef} className="video-player video-preview" aria-label="Camera preview" autoPlay muted playsInline />
            <div className="video-actions">
              {phase === 'preview' ? (
                <>
                  <button type="button" className="button" onClick={startRecording}>
                    <PracticeIcon name="voice" />
                    Start recording
                  </button>
                  <button type="button" className="button button-secondary" onClick={resetRecording}>Back to question</button>
                </>
              ) : (
                <button type="button" className="button button-danger" onClick={stopRecording} disabled={phase === 'finishing'}>
                  {phase === 'finishing' ? 'Finishing…' : 'Stop recording'}
                </button>
              )}
            </div>
          </>
        )}
        {clip && phase === 'results' && (
          <>
            <h2 ref={stepHeading} tabIndex={-1}>Recording results</h2>
            {question && <p className="video-prompt">{question}</p>}
            <div className="video-review-layout">
              <div className="video-review-playback">
                {clip.url ? (
                  <video className="video-player" aria-label="Recording playback" src={clip.url} controls playsInline preload="metadata" />
                ) : (
                  <p role="status">No playable video was captured. You can record another answer.</p>
                )}
              </div>
              <div className="video-review-detail">
                <dl className="video-metrics">
                  <div><dt>Duration</dt><dd>{formatDuration(clip.duration)}</dd></div>
                  <div><dt>Speech pace</dt><dd>{metrics.pace === null ? '—' : `${metrics.pace} words/min`}</dd></div>
                  <div><dt>Filler words</dt><dd>{metrics.fillers ?? '—'}</dd></div>
                </dl>
                <p className="video-note">Pace is estimated across the full recording. The filler count includes um, uh, er, erm, and hmm from the transcript.</p>
                <label className="video-field">
                  Transcript
                  <textarea rows={5} value={transcript} disabled={feedbackPending} maxLength={transcriptLimit}
                    onChange={event => {
                      setEditedTranscript(event.target.value);
                      setFeedback(null);
                      setFeedbackError('');
                    }}
                    placeholder="Enter what you said if automatic transcription is unavailable" />
                </label>
                <div className="video-feedback">
                  <h3>Answer quality</h3>
                  {feedback ? <RubricFeedback feedback={feedback} /> : (
                    <>
                      <p className="video-note">Requesting feedback sends the question and transcript to the AI provider.</p>
                      {!transcript.trim() && <p className="video-note">Add a transcript to see speech metrics and request feedback.</p>}
                      {transcript.length > transcriptLimit && <p className="video-note">Shorten the transcript to 8,000 characters for feedback.</p>}
                      {feedbackError && <p role="alert">{feedbackError}</p>}
                      <button type="button" className="button button-secondary" onClick={reviewAnswer}
                        disabled={feedbackPending || !transcript.trim() || transcript.length > transcriptLimit}>
                        {feedbackPending ? 'Reviewing answer…' : 'Get answer feedback'}
                      </button>
                      {feedbackPending && <p role="status" className="video-note">Reviewing your transcript…</p>}
                    </>
                  )}
                </div>
                <div className="video-actions">
                  <button type="button" className="button button-secondary" onClick={resetRecording}>Record another answer</button>
                </div>
              </div>
            </div>
          </>
        )}
        {captureError && <p role="alert" className="video-error">{captureError}</p>}
      </section>
    </main>
  );
}
