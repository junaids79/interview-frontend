import React from 'react';
import './RubricFeedback.css';

export default function RubricFeedback({ feedback }) {
  return (
    <div className="rubric-feedback">
      <p><strong>{feedback.total}/{feedback.maximum}</strong> rubric points</p>
      <ul>
        {feedback.criteria.map(criterion => (
          <li key={criterion.key}>
            <strong>{criterion.label} · {criterion.score}/4</strong>
            <p>{criterion.explanation}</p>
            {criterion.evidence && <blockquote>{criterion.evidence}</blockquote>}
          </li>
        ))}
      </ul>
      {feedback.missingConcept && <p><strong>What to add</strong><br />{feedback.missingConcept}</p>}
      <p><strong>Next step</strong><br />{feedback.nextStep}</p>
    </div>
  );
}
