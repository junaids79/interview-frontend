import React, { useEffect, useRef, useState } from 'react';
import { requestApi } from '../api';

function Attempt({ title, answer, feedback, onEvaluate, busy, disabled }) {
  return (
    <section className="interview-attempt">
      <h4>{title}</h4>
      <p className="interview-attempt-answer">{answer}</p>
      {feedback ? (
        <div className="interview-feedback">
          <p className="interview-rubric-score"><strong>{feedback.total}/{feedback.maximum}</strong> rubric points</p>
          {feedback.missingConcept && <p><strong>Missing concept</strong><br />{feedback.missingConcept}</p>}
          <p><strong>Next step</strong><br />{feedback.nextStep}</p>
          <details>
            <summary>Rubric evidence</summary>
            <ul>
              {feedback.criteria.map(criterion => (
                <li key={criterion.key}>
                  <strong>{criterion.label} · {criterion.score}/4</strong>
                  <p>{criterion.explanation}</p>
                  {criterion.evidence && <blockquote>{criterion.evidence}</blockquote>}
                </li>
              ))}
            </ul>
          </details>
        </div>
      ) : (
        <button
          type="button"
          className="interview-secondary"
          aria-label={`Get AI feedback for ${title.toLowerCase()}`}
          disabled={disabled}
          onClick={onEvaluate}
        >
          {busy ? 'Getting feedback…' : 'Get AI feedback'}
        </button>
      )}
    </section>
  );
}

function ScoreChange({ initial, retry }) {
  if (!initial || !retry || initial.rubricVersion !== retry.rubricVersion ||
      (initial.provider ?? 'anthropic') !== (retry.provider ?? 'anthropic') ||
      initial.model !== retry.model || initial.maximum !== retry.maximum) return null;
  const difference = retry.total - initial.total;
  return (
    <p className="interview-score-change">
      {difference === 0 ? 'Same rubric score on both attempts' :
        `${difference > 0 ? '+' : ''}${difference} rubric points from the first attempt`}
    </p>
  );
}

export default function InterviewComparison({ question, sessionId, token, feedbackAvailable, onUpdate, onSignOut }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  async function save(action) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(action);
    setError('');
    const isSavingRetry = action === 'save-retry';
    try {
      const path = `/interviews/${sessionId}/questions/${encodeURIComponent(question.key)}`;
      const updated = await requestApi(`${path}/${isSavingRetry ? 'retry' : 'feedback'}`, {
        token,
        signal: controller.signal,
        body: isSavingRetry ? { answer: draft } : { attempt: action },
      });
      if (controller.signal.aborted) return;
      onUpdate(updated);
      if (isSavingRetry) {
        setEditing(false);
        setDraft('');
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err.status === 401) {
        onSignOut();
        return;
      }
      if (err.status === 409 && err.data?.question) onUpdate(err.data.question);
      setError(err.status ? err.message : 'Could not reach the server. Please try again.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending('');
    }
  }

  return (
    <li className="interview-comparison">
      <h3>{question.prompt}</h3>
      <div className="interview-attempts">
        <Attempt
          title="Original answer"
          answer={question.answer}
          feedback={question.feedback}
          busy={pending === 'original'}
          disabled={!feedbackAvailable || Boolean(pending)}
          onEvaluate={() => save('original')}
        />
        {question.retry && (
          <Attempt
            title="Retry answer"
            answer={question.retry.answer}
            feedback={question.retry.feedback}
            busy={pending === 'retry'}
            disabled={!feedbackAvailable || Boolean(pending)}
            onEvaluate={() => save('retry')}
          />
        )}
      </div>
      <ScoreChange initial={question.feedback} retry={question.retry?.feedback} />
      {error && <p role="alert">{error}</p>}
      {!question.retry && (editing ? (
        <form
          className="interview-retry"
          onSubmit={event => { event.preventDefault(); save('save-retry'); }}
        >
          <label htmlFor={`retry-${question.key}`}>Your retry</label>
          <textarea
            id={`retry-${question.key}`}
            maxLength={8000}
            rows={5}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            disabled={pending === 'save-retry'}
          />
          <div className="interview-actions">
            <button type="submit" disabled={!draft.trim() || Boolean(pending)}>
              {pending === 'save-retry' ? 'Saving retry…' : 'Save retry'}
            </button>
            <button type="button" disabled={pending === 'save-retry'} onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="interview-secondary" onClick={() => setEditing(true)}>Retry this question</button>
      ))}
    </li>
  );
}
