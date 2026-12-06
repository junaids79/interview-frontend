import React from 'react';
import { practiceModes } from '../practiceQuestions';

export default function VoicePracticeSetup({ mode, hasQuestion, busy, loading, onModeChange, onQuestion, onBrowse }) {
  return (
    <section className="panel" aria-label="Voice practice setup">
      <fieldset className="practice-topics" disabled={busy}>
        <legend>Question type</legend>
        {Object.entries(practiceModes).map(([type, { label, detail }]) => (
          <label key={type} className="practice-topic">
            <input type="radio" name="practice-topic" value={type} checked={mode === type} onChange={() => onModeChange(type)} />
            <span><strong>{label}</strong><small>{detail}</small></span>
          </label>
        ))}
      </fieldset>
      <div className="practice-tools">
        <button type="button" className="button" disabled={busy} onClick={onQuestion}>
          {loading ? 'Loading question…' : hasQuestion ? 'New question' : 'Get a practice question'}
        </button>
        <button type="button" className="text-button" onClick={onBrowse}>Browse question bank</button>
      </div>
    </section>
  );
}
