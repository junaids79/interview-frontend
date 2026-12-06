import React from 'react';
import './PracticeIcon.css';

export default function PracticeIcon({ name, tile = false }) {
  return (
    <span className={`practice-icon${tile ? ' practice-icon--tile' : ''}`} aria-hidden="true">
      <span className={`practice-icon-glyph practice-icon--${name}`}><span /></span>
    </span>
  );
}
