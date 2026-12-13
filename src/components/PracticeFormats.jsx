import React from 'react';
import PracticeIcon from './PracticeIcon';

const formats = [
  {
    page: 'voice-practice', icon: 'voice', title: 'Voice Practice',
    description: 'Answer aloud using your microphone, then review your transcript and feedback.',
    action: 'Open voice practice',
  },
  {
    page: 'camera-practice', icon: 'face', title: 'Camera Practice',
    description: 'Record on camera, then review your replay, speaking pace, and filler words.',
    action: 'Open camera practice',
  },
  {
    page: 'interview', icon: 'written', title: 'Full-stack mock interview',
    description: 'Write answers to questions on React, Express, and MongoDB. Your draft saves as you go.',
    action: 'Open mock interview',
  },
];

export default function PracticeFormats({ onNavigate, disabled = false }) {
  return (
    <div className="mode-list">
      {formats.map(({ page, icon, title, description, action }) => (
        <article key={page}>
          <div className="practice-title">
            <PracticeIcon name={icon} tile />
            <h3>{title}</h3>
          </div>
          <p>{description}</p>
          <button type="button" className="button button-secondary" disabled={disabled} onClick={() => onNavigate(page)}>
            {action} <span aria-hidden="true">→</span>
          </button>
        </article>
      ))}
    </div>
  );
}
