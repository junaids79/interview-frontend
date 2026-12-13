import React, { useState } from 'react';
import { siteName } from '../brand';
import './LandingPage.css';

const modes = [
  { page: 'voice-practice', icon: 'mic', title: 'Voice practice',
    description: 'Answer aloud and review the transcript to spot what you missed.' },
  { page: 'camera-practice', icon: 'camera', title: 'Camera practice',
    description: 'Replay your recording and check your pace and filler words.' },
  { page: 'interview', icon: 'note', title: 'Written interview',
    description: 'Work through technical questions, save drafts and compare retries.' },
];

const questions = [
  ['Can I try it without an account?', 'Yes. Explore demo opens a private 30-minute session with sample reports and scored answers. You can practice with your own answers, too. The demo uses example scores and has live AI review turned off.'],
  ['How does AI feedback work?', 'In a personal account, you can request feedback when an AI provider is available. It reviews your answer against the question’s criteria, quotes relevant parts and suggests a next step. Treat scores as practice guidance.'],
  ['Where do my recordings go?', 'Camera video stays in your browser. Speech recognition may use your browser’s online speech service. AI review uses the question and answer text. You can type a transcript yourself.'],
  ['Can I come back to my answers?', 'Create an account to resume written interviews and keep your practice reports. You can export a report as a PDF. Demo sessions expire after 30 minutes.'],
];

const paths = {
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  mic: <><rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6" /></>,
  camera: <><rect x="2" y="5" width="13.5" height="14" rx="3" /><path d="m15.5 10 5.2-3.2q1.3-.8 1.3.8v8.8q0 1.6-1.3.8L15.5 14Z" /></>,
  note: <><path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8" /><path d="M18 3a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z" /></>,
  report: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6M8 12h8m-8 4h5" /></>,
  wave: <path d="M3 10v4M7.5 6v12M12 2v20m4.5-15v10M21 9v6" />,
  clock: <><circle cx="12" cy="12" r="9.3" /><path d="M12 6v6l4 2" /></>,
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function Brand() {
  return (
    <a className="public-brand" href="#top">
      <span><Icon name="wave" /></span>{siteName}
    </a>
  );
}

function PracticePhoto() {
  return (
    <figure className="practice-photo" aria-label="Camera practice example">
      <img src="/interview-practice.jpg" width="1448" height="1086" fetchPriority="high"
        alt="A candidate practicing an interview answer at his laptop" />
      <span className="photo-timer" aria-hidden="true">01:24</span>
      <figcaption className="pace-example">
        <span className="pace-icon"><Icon name="mic" /></span>
        <div><span>Sample pace</span><strong>138 <small>wpm</small></strong></div>
        <svg className="pace-wave" viewBox="0 0 119 44" fill="none" stroke="currentColor" strokeWidth="3"
          strokeLinecap="round" aria-hidden="true">
          {[4, 10, 16, 7, 20, 31, 12, 19, 38, 24, 14, 6, 10, 22, 13, 26, 34, 18, 9, 16, 6, 13, 5, 2].map((h, i) =>
            <path key={i} d={`M${2 + i * 5} ${22 - h / 2}v${h}`} />)}
        </svg>
      </figcaption>
    </figure>
  );
}

// These worked examples match the demo's React question. They load without an API call.
const attempts = [
  { label: 'First answer', scores: [3, 2, 0],
    answer: 'I fetch the data in useEffect, show a spinner and put the result in state.',
    note: 'The previous request can finish after the user switches records. Explain what happens when the user opens a different profile.' },
  { label: 'Retry', scores: [4, 3, 4],
    answer: 'My effect depends on userId. I set loading, fetch the profile with an AbortController signal, check response.ok and save the result in state. I show an error unless the request was aborted. Cleanup aborts the previous request.',
    note: 'Cancellation prevents stale requests from replacing the new profile. Also describe when loading ends.' },
];

function SampleFeedback() {
  const [index, setIndex] = useState(0);
  const attempt = attempts[index];
  return (
    <section className="public-width sample-feedback" id="sample" aria-labelledby="sample-title">
      <div className="sample-intro">
        <p className="public-label">Sample feedback</p>
        <h2 id="sample-title">See what changed on the second try.</h2>
        <p>Compare two answers to the same React question. Each example uses the same three criteria, worth four points each.</p>
        <div className="attempt-picker" role="group" aria-label="Sample attempt">
          {attempts.map(({ label }, i) => (
            <button key={label} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>{label}</button>
          ))}
        </div>
      </div>
      <article className="answer-sample" aria-live="polite" aria-atomic="true">
        <header><span>React · {attempt.label}</span><strong>{attempt.scores.reduce((sum, n) => sum + n, 0)}/12 points</strong></header>
        <h3>How would you load data from an API in a React component and handle loading, failure, and cleanup?</h3>
        <blockquote>“{attempt.answer}”</blockquote>
        <dl>
          {['Request lifecycle', 'Loading and errors', 'Cleanup and stale responses'].map((label, i) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd><meter aria-label={label} min="0" max="4" value={attempt.scores[i]} />{attempt.scores[i]}/4</dd>
            </div>
          ))}
        </dl>
        <p>{attempt.note}</p>
      </article>
    </section>
  );
}

export default function LandingPage({ onAccount, onDemo, notice, pending, onRetry }) {
  const busy = Boolean(pending);
  const progress = 'interview-progress';
  return (
    <div id="top" className="public-site">
      <header className="public-header">
        <div className="public-width">
          <Brand />
          <nav aria-label="Main">
            <a href="#practice-modes">Practice modes</a>
            <a href="#sample">Sample feedback</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="account-links">
            <button className="sign-in" disabled={busy} onClick={() => onAccount('login')}>Sign in</button>
            <button className="button" disabled={busy} onClick={() => onAccount('register')}>Create account</button>
          </div>
        </div>
      </header>
      <main>
        <section className="public-hero" aria-labelledby="public-heading">
          <div className="public-width">
            <div className="hero-copy">
              <h1 id="public-heading">Practice for your <span>next interview.</span></h1>
              <p>Practice aloud, on camera, or in writing. Get AI feedback that quotes your answer and suggests what to add on your next try.</p>
              <div className="hero-actions">
                <button className="button" type="button" disabled={busy} onClick={() => onDemo(progress)}>
                  {pending === progress ? 'Opening demo…' : 'Explore demo'} <Icon name="arrow" />
                </button>
                <a className="button button-secondary" href="#sample"><Icon name="report" />View sample</a>
              </div>
              <div className="demo-details"><Icon name="clock" />30-minute demo <span>·</span> No sign-up required</div>
              {notice && [progress, 'me'].includes(notice.target) && (
                <p className="connection-note" role={notice.error ? 'alert' : 'status'}>
                  {notice.message}
                  {notice.target === 'me' && notice.error && <button className="text-button" onClick={onRetry}>Try again</button>}
                </p>
              )}
            </div>
            <PracticePhoto />
          </div>
        </section>
        <section id="practice-modes" aria-labelledby="modes-heading" className="practice-options">
          <div className="public-width">
            <h2 id="modes-heading">Three ways to practice</h2>
            <div className="mode-list">
              {modes.map(({ page, icon, title, description }) => (
                <article key={page}>
                  <div className="mode-symbol"><Icon name={icon} /></div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <button type="button" disabled={busy} onClick={() => onDemo(page)}
                    aria-label={`Try ${title.toLowerCase()} in demo`}>
                    {pending === page ? 'Opening demo…' : 'Try in demo'} <Icon name="arrow" />
                  </button>
                  {notice?.target === page && (
                    <p className="connection-note" role={notice.error ? 'alert' : 'status'}>{notice.message}</p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
        <SampleFeedback />
        <section id="faq" className="public-faq public-width" aria-labelledby="faq-heading">
          <h2 id="faq-heading">Frequently asked questions</h2>
          <div>
            {questions.map(([title, answer]) => (
              <details key={title}><summary>{title}</summary><p>{answer}</p></details>
            ))}
          </div>
        </section>
      </main>
      <footer className="public-footer">
        <div className="public-width">
          <Brand />
          <nav aria-label="Project links">
            <a href="https://github.com/junaids79/interview-frontend">Frontend on GitHub ↗</a>
            <a href="https://github.com/junaids79/interview-backend">API on GitHub ↗</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
