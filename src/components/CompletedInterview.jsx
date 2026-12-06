import React from 'react';
import InterviewComparison from './InterviewComparison';
import './MockInterview.css';

export default function CompletedInterview({ session, token, feedbackProvider, onUpdate, onSignOut, children }) {
  const updateQuestion = updated => onUpdate(previous => previous?.id === session.id ? {
    ...previous,
    questions: previous.questions.map(question => question.key === updated.key ? updated : question),
  } : previous);

  return (
    <section className="panel interview-panel">
      <h2>Interview complete</h2>
      {session.settings && <p><span className="interview-level">{session.settings.difficulty}</span> · {session.questions.length} {session.questions.length === 1 ? 'question' : 'questions'}</p>}
      <p>Review your answers and save one retry per question.</p>
      {feedbackProvider ? (
        <p>Requesting AI feedback sends the question and selected answer to {feedbackProvider === 'groq' ? 'Groq' : 'Anthropic'}.</p>
      ) : (
        <p>AI feedback needs a provider key on the backend. You can still save and compare your answers.</p>
      )}
      <ol className="interview-answers">
        {session.questions.map(question => (
          <InterviewComparison
            key={`${session.id}:${question.key}`}
            question={question}
            sessionId={session.id}
            token={token}
            feedbackAvailable={Boolean(feedbackProvider)}
            onSignOut={onSignOut}
            onUpdate={updateQuestion}
          />
        ))}
      </ol>
      {children}
    </section>
  );
}
