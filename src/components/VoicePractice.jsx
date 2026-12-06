import React, { useEffect, useRef, useState } from 'react';
import { practiceModes, randomPracticeQuestion } from '../practiceQuestions';
import { requestApi } from '../api';
import { downloadReport } from '../downloadReport';
import PracticeIcon from './PracticeIcon';
import VoicePracticeSetup from './VoicePracticeSetup';
import './VoicePractice.css';

export default function VoicePractice({ active, token, onSignOut, onNavigate, onReportSaved }) {
  const [question, setQuestion]       = useState('');
  const [transcript, setTranscript]   = useState('');
  const [result, setResult]           = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reportSave, setReportSave]   = useState(null);
  const [sessionMode, setSessionMode] = useState('technical');
  const [scrollRequest, setScrollRequest] = useState(0);

  const practiceRef    = useRef(null);
  const recognitionRef = useRef(null);
  const sessionRequest = useRef(null);
  const questionRequest = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    sessionRequest.current = controller;
    return () => {
      controller.abort();
      questionRequest.current?.abort();
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.abort();
    };
  }, []);

  useEffect(() => {
    if (!active) recognitionRef.current?.abort();
  }, [active]);

  useEffect(() => {
    if (!scrollRequest) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    practiceRef.current?.scrollIntoView({ behavior, block: 'start' });
  }, [scrollRequest]);

  const isSavingReport = reportSave?.status === 'saving';
  const isPracticeBusy = isRecording || isAnalyzing || isSavingReport;

  const resetAnswer = () => {
    questionRequest.current?.abort();
    setTranscript('');
    setResult(null);
    setReportSave(null);
  };

  // Pick a local question while checking whether the API can provide one.
  const generateQuestion = (scrollAfter = false) => {
    if (isPracticeBusy) return;
    resetAnswer();
    setQuestion(randomPracticeQuestion(sessionMode));
    if (scrollAfter) setScrollRequest(count => count + 1);

    const controller = new AbortController();
    questionRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 3000);
    requestApi('/question', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted && data.question) setQuestion(data.question);
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
  };

  const handleStartPractice = () => {
    generateQuestion(true);
  };

  const startRecording = () => {
    if (isPracticeBusy) return;
    if (!question) {
      alert('Generate a question first!');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition only works in Chrome. Please use Google Chrome.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous     = true;
    recognition.interimResults = true;
    recognition.lang           = 'en-US';
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setTranscript(text);
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsRecording(false);
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsRecording(false);
      if (event.error !== 'aborted') alert(`Microphone error: ${event.error}`);
    };
    try {
      recognition.start();
    } catch {
      alert('Could not start the microphone. Please try again.');
      return;
    }
    resetAnswer();
    recognitionRef.current = recognition;
    setIsRecording(true);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
  };

  const analyzeAnswer = async () => {
    if (!question || !transcript.trim() || isPracticeBusy || result) return;
    const signal = sessionRequest.current.signal;
    setIsAnalyzing(true);
    let resultData;
    try {
      resultData = await requestApi('/analyze', {
        signal,
        body: { question, transcript },
      });
    } catch {
      if (signal.aborted) return;
      const words      = transcript.trim().split(/\s+/);
      const wordCount  = words.length;
      const text       = transcript.toLowerCase();

      // ── CONFIDENCE ──────────────────────────────────────────────────────────
      let confidence;
      if (wordCount <= 10)       confidence = 2;
      else if (wordCount <= 20)  confidence = 4;
      else if (wordCount <= 40)  confidence = 5;
      else if (wordCount <= 70)  confidence = 7;
      else if (wordCount <= 100) confidence = 8;
      else                       confidence = Math.min(10, 8 + Math.floor((wordCount - 100) / 40));

      const connectors = ['first', 'second', 'third', 'finally', 'therefore', 'because', 'however', 'for example', 'in addition', 'also', 'additionally', 'moreover', 'furthermore'];
      const connectorCount = connectors.filter(c => text.includes(c)).length;
      confidence = Math.min(10, confidence + Math.min(2, connectorCount));

      // ── CLARITY ─────────────────────────────────────────────────────────────
      const fillerWords = ['um', 'uh', 'like', 'basically', 'actually', 'you know', 'kind of', 'sort of', 'i mean', 'right'];
      const fillerCount = fillerWords.reduce((c, w) => c + (text.split(w).length - 1), 0);
      const clarity     = Math.max(4, 9 - fillerCount);

      // ── TECHNICAL ───────────────────────────────────────────────────────────
      const q = question.toLowerCase();
      const keywordBanks = {
        react:         ['component', 'state', 'props', 'hooks', 'useeffect', 'usestate', 'virtual dom', 'jsx', 'render', 'lifecycle', 'context', 'redux'],
        api:           ['request', 'response', 'http', 'json', 'rest', 'endpoint', 'get', 'post', 'put', 'delete', 'status', 'header', 'crud'],
        database:      ['table', 'schema', 'query', 'index', 'join', 'foreign key', 'primary key', 'sql', 'nosql', 'normalization', 'relation'],
        system:        ['server', 'load balancer', 'cache', 'database', 'scale', 'latency', 'throughput', 'microservice', 'queue', 'cdn', 'availability'],
        async:         ['promise', 'async', 'await', 'callback', 'then', 'catch', 'event loop', 'thread', 'synchronous', 'asynchronous', 'non-blocking'],
        behavioral:    ['situation', 'task', 'action', 'result', 'team', 'challenge', 'learned', 'improved', 'resolved', 'communicated', 'managed', 'delivered'],
        microservices: ['service', 'api', 'deploy', 'docker', 'container', 'independent', 'scale', 'communication', 'fault', 'monolith'],
        auth:          ['token', 'jwt', 'header', 'payload', 'signature', 'bearer', 'session', 'cookie', 'oauth', 'secure', 'expiry'],
        performance:   ['memo', 'usecallback', 'usememo', 'lazy', 'bundle', 'split', 'cache', 'debounce', 'throttle', 'optimize', 'render'],
      };

      let matchedKeywords = [];
      if (q.includes('react') || q.includes('hook') || q.includes('virtual dom')) matchedKeywords.push(...(keywordBanks.react));
      if (q.includes('api') || q.includes('rest') || q.includes('crud'))          matchedKeywords.push(...(keywordBanks.api));
      if (q.includes('database') || q.includes('schema') || q.includes('sql'))    matchedKeywords.push(...(keywordBanks.database));
      if (q.includes('design') || q.includes('scale') || q.includes('system'))    matchedKeywords.push(...(keywordBanks.system));
      if (q.includes('async') || q.includes('promise') || q.includes('await'))    matchedKeywords.push(...(keywordBanks.async));
      if (q.includes('microservice'))                                               matchedKeywords.push(...(keywordBanks.microservices));
      if (q.includes('jwt') || q.includes('auth'))                                 matchedKeywords.push(...(keywordBanks.auth));
      if (q.includes('performance') || q.includes('optim'))                        matchedKeywords.push(...(keywordBanks.performance));
      if (q.includes('team') || q.includes('challenge') || q.includes('tell me'))  matchedKeywords.push(...(keywordBanks.behavioral));
      if (matchedKeywords.length === 0) matchedKeywords = Object.values(keywordBanks).flat();

      const uniqueKeywords = [...new Set(matchedKeywords)];
      const hits           = uniqueKeywords.filter(kw => text.includes(kw)).length;
      const total          = Math.min(uniqueKeywords.length, 12);
      const technical      = Math.max(1, Math.min(10, Math.round((hits / total) * 10) + 1));

      // ── OVERALL ─────────────────────────────────────────────────────────────
      const overallScore = Math.round((confidence + clarity + technical) / 3);

      const feedbackMap = [
        [9, 'Outstanding answer — excellent depth, structure, and technical accuracy.'],
        [7, 'Strong answer with good technical coverage. A few more examples would make it perfect.'],
        [5, 'Decent answer. Work on adding more technical keywords and structuring your response clearly.'],
        [0, 'Answer needs more depth. Practice explaining concepts step-by-step with examples.'],
      ];
      const feedback = feedbackMap.find(([min]) => overallScore >= min)[1];

      const strengthsList  = [];
      if (wordCount > 50)      strengthsList.push('Good answer length');
      if (connectorCount >= 2) strengthsList.push('Well-structured with connectors');
      if (technical >= 6)      strengthsList.push('Strong technical vocabulary');
      if (fillerCount === 0)   strengthsList.push('No filler words — very clear delivery');

      const weaknessesList = [];
      if (wordCount < 30)       weaknessesList.push('Expand your answer with more detail');
      if (fillerCount > 2)      weaknessesList.push(`Reduce filler words (found ${fillerCount})`);
      if (technical < 5)        weaknessesList.push('Use more domain-specific technical terms');
      if (connectorCount === 0) weaknessesList.push('Add structure: use "first", "because", "for example"');

      resultData = {
        confidence,
        clarity,
        technical,
        overallScore,
        feedback,
        strengths:  strengthsList.length  ? strengthsList.join(' · ')  : 'Keep practicing to build strengths',
        weaknesses: weaknessesList.length ? weaknessesList.join(' · ') : 'Great job — nothing major to improve',
      };
    }
    if (signal.aborted) return;
    setResult(resultData);
    setIsAnalyzing(false);
    await saveReport({
      submissionId: crypto.randomUUID(),
      sessionMode,
      question,
      transcript,
      scores: {
        confidence: resultData.confidence,
        clarity: resultData.clarity,
        technical: resultData.technical,
        overall: resultData.overallScore,
      },
      feedback: resultData.feedback,
      strengths: resultData.strengths,
      weaknesses: resultData.weaknesses,
      detailedAnalysis: resultData.detailedAnalysis,
    });
  };

  const saveReport = async (payload) => {
    const signal = sessionRequest.current.signal;
    setReportSave({ status: 'saving', payload });
    try {
      const { id } = await requestApi('/reports', { token, body: payload, signal });
      if (!signal.aborted) {
        setReportSave({ status: 'saved', payload });
        onReportSaved(id);
      }
    } catch (error) {
      if (signal.aborted) return;
      if (error.status === 401) {
        onSignOut();
        return;
      }
      setReportSave({ status: 'error', payload });
    }
  };

  const scoreColor = (score) => {
    if (score >= 8) return 'var(--success)';
    if (score >= 6) return 'var(--warning)';
    return 'var(--danger)';
  };

  if (!active) return null;

  return (
    <main className="voice-practice page-width page-content">
      <header className="page-heading practice-title practice-page-heading">
        <PracticeIcon name="voice" tile />
        <div>
          <h1>Voice Practice</h1>
          <p>Answer one question aloud and review your transcript and feedback.</p>
        </div>
      </header>
      <VoicePracticeSetup
        mode={sessionMode}
        hasQuestion={Boolean(question)}
        busy={isPracticeBusy}
        onModeChange={type => { resetAnswer(); setSessionMode(type); setQuestion(''); }}
        onQuestion={handleStartPractice}
        onBrowse={() => onNavigate('practice-set')}
      />
      {question && (
        <section className="practice-content" ref={practiceRef} id="practice-section" aria-label="Practice recording">
          <div className="panel">
            <p className="practice-prompt-label">{practiceModes[sessionMode].label} question</p>
            <h2 className="practice-prompt">{question}</h2>
            <div className="voice-actions">
              {!isRecording ? (
                <button type="button" className="button" disabled={isPracticeBusy} onClick={startRecording}>
                  <PracticeIcon name="voice" />
                  Record answer
                </button>
              ) : (
                <button type="button" className="button button-danger" onClick={stopRecording}>
                  <span className="voice-recording-dot" />
                  Stop recording
                </button>
              )}
              <button
                type="button"
                className="button button-secondary"
                onClick={analyzeAnswer}
                disabled={isPracticeBusy || !transcript.trim() || Boolean(result)}
              >
                {isAnalyzing ? (
                  <span className="voice-analysis-status">
                    <span className="voice-spinner" /> Analyzing…
                  </span>
                ) : 'Analyze answer'}
              </button>
              <button type="button" className="text-button" onClick={() => onNavigate('camera-practice')}>
                <PracticeIcon name="face" />
                Answer on camera
              </button>
            </div>

            {transcript && (
              <div className="voice-transcript">
                <div className="voice-transcript-heading">
                  <h3>Your transcript</h3>
                  <span className="voice-word-count">{transcript.trim().split(/\s+/).length} words</span>
                </div>
                <p>{transcript}</p>
              </div>
            )}
          </div>

          {/* Results Card */}
          {result && (
            <div className="panel">
              <h2 className="voice-result-title">Evaluation results</h2>

              {/* Overall Score */}
              <div className="voice-overall-score">
                <strong className="voice-score-value">{result.overallScore}</strong>
                <span>/ 10 overall</span>
              </div>

              {/* Sub Scores */}
              <div className="voice-scores">
                {[
                  { label: 'Confidence', value: result.confidence },
                  { label: 'Clarity', value: result.clarity },
                  { label: 'Technical', value: result.technical },
                ].map(({ label, value }) => (
                  <div key={label} className="voice-score-item" style={{ '--score-color': scoreColor(value) }}>
                    <div className="voice-score-value">
                      {value}<small>/10</small>
                    </div>
                    <div className="voice-score-label">{label}</div>
                    <meter className="voice-score-bar" min="0" max="10" value={value} aria-label={label} />
                  </div>
                ))}
              </div>

              {/* Feedback */}
              <div className="voice-feedback">
                <h3>Feedback</h3>
                <p>{result.feedback}</p>
                {result.strengths && (
                  <div className="voice-feedback-note">
                    <strong className="voice-feedback-strength">Strengths:</strong> {result.strengths}
                  </div>
                )}
                {result.weaknesses && (
                  <div className="voice-feedback-note voice-feedback-improvement">
                    <strong className="voice-feedback-improvement">Areas to improve:</strong> {result.weaknesses}
                  </div>
                )}
                {result.detailedAnalysis && (
                  <div className="voice-feedback-note">
                    <strong>Detailed Analysis:</strong>
                    <p className="voice-feedback-detail">{result.detailedAnalysis}</p>
                  </div>
                )}
              </div>

              {reportSave?.status === 'saving' && <p role="status">Saving your report…</p>}
              {reportSave?.status === 'saved' && <p role="status">Report saved to My Reports.</p>}
              {reportSave?.status === 'error' && <p role="alert">Could not save your report. You can retry the save.</p>}
              <div className="voice-actions">
                {reportSave?.status === 'error' && (
                  <button className="button button-secondary" onClick={() => saveReport(reportSave.payload)}>Retry save</button>
                )}
                {reportSave && (
                  <button className="button" onClick={() => downloadReport(reportSave.payload)}>Download PDF Report</button>
                )}
                <button className="button button-secondary" disabled={isPracticeBusy} onClick={() => generateQuestion(true)}>Next Question</button>
                <button type="button" className="button button-secondary" onClick={() => onNavigate('camera-practice')}>
                  <PracticeIcon name="face" />
                  Open Camera Practice
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
