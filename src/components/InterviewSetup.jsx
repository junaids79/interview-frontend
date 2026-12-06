import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';

export default function InterviewSetup({ token, onSignOut, onStart, starting, canCancel, onCancel }) {
  const [options, setOptions] = useState(null);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestApi('/interviews/options', { token, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setOptions(data); })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.status === 401) onSignOut();
        else setError(true);
      });
    return () => controller.abort();
  }, [token, onSignOut, reload]);

  const selected = settings ?? options?.defaults;

  return (
    <form className="panel interview-panel" onSubmit={event => { event.preventDefault(); if (selected && !starting) onStart(selected); }}>
      <header className="interview-setup-heading">
        <h2>Set up your interview</h2>
        <p>Choose what to practice and how many questions to answer.</p>
      </header>
      {!options && !error && <p role="status">Loading interview options…</p>}
      {error && <p role="alert">Could not load interview options. Please try again.</p>}
      {options && (
        <div className="interview-settings">
          <label>
            Topic
            <select value={selected.topic} onChange={event => setSettings({ ...selected, topic: event.target.value })} disabled={starting}>
              {options.topics.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Difficulty
            <select value={selected.difficulty} onChange={event => setSettings({ ...selected, difficulty: event.target.value })} disabled={starting}>
              {options.difficulties.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Interview length
            <select value={selected.length} onChange={event => setSettings({ ...selected, length: Number(event.target.value) })} disabled={starting}>
              {options.lengths.map(length => <option key={length} value={length}>{length} {length === 1 ? 'question' : 'questions'}</option>)}
            </select>
          </label>
        </div>
      )}
      <div className="interview-actions">
        {error && <button type="button" onClick={() => { setError(false); setReload(count => count + 1); }}>Retry options</button>}
        {options && <button type="submit" disabled={starting}>{starting ? 'Starting…' : 'Start interview'}</button>}
        {canCancel && <button type="button" disabled={starting} onClick={onCancel}>Back to completed interview</button>}
      </div>
    </form>
  );
}
