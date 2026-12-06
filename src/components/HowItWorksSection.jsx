import React, { useState } from 'react';
import './Resources.css';

const steps = [
  {
    number: '01',
    title: 'Choose Your Category',
    description:
      'Pick from Technical, Behavioral, or System Design. Each category is curated with real questions asked at top tech companies.',
    detail: 'React, APIs, Microservices, DBMS & more',
  },
  {
    number: '02',
    title: 'Get a Random Question',
    description:
        'Select Get a practice question to see a prompt from the category you chose.',
    detail: '25+ questions across all categories',
  },
  {
    number: '03',
    title: 'Record Your Answer',
    description:
      'Speak your answer aloud using your microphone. The Web Speech API transcribes everything in real-time as you talk.',
    detail: 'Real-time speech-to-text transcription',
  },
  {
    number: '04',
    title: 'Review your feedback',
    description:
      'Review scores for confidence, clarity, and technical depth, along with strengths and areas to improve.',
    detail: 'Scored out of 10 across 3 dimensions',
  },
  {
    number: '05',
    title: 'Download Your Report',
    description:
      'Export a full PDF report of your session — question, transcript, scores, and feedback — to review and track progress.',
    detail: 'PDF export with full session data',
  },
];

export default function HowItWorksSection({ onStart }) {
  const [activeStep, setActiveStep] = useState(0);
  const active = steps[activeStep];

  return (
    <section className="guide-layout" aria-label="Practice walkthrough">
      <ol className="guide-steps">
        {steps.map(({ number, title }, index) => (
          <li key={number}>
            <button type="button" className="guide-step" aria-pressed={activeStep === index} onClick={() => setActiveStep(index)}>
              <span className="guide-step-index">{number}</span>
              <span>{title}</span>
            </button>
          </li>
        ))}
      </ol>
      <article className="panel resource-card guide-detail" aria-live="polite">
        <p className="eyebrow">Step {activeStep + 1} of {steps.length}</p>
        <h2>{active.title}</h2>
        <p>{active.description}</p>
        <p className="guide-detail-note">{active.detail}</p>
        {activeStep === steps.length - 1 ? (
          <button type="button" className="button" onClick={onStart}>Open Voice Practice</button>
        ) : (
          <button type="button" className="button button-secondary" onClick={() => setActiveStep(activeStep + 1)}>Next Step</button>
        )}
      </article>
    </section>
  );
}
