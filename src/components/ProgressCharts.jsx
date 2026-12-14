import React, { useState } from 'react';
import { practiceModes } from '../practiceQuestions';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

function hasScores(groups) {
  return groups.some(group => group.recentScores?.length);
}

function scoreHistory(groups, topic, limit) {
  return groups
    .filter(group => !topic || group.topic === topic)
    .flatMap(group => (group.recentScores ?? []).map(point => ({
      ...point, label: group.label, date: new Date(point.scoredAt), percent: point.total / point.maximum * 100,
    })))
    .sort((a, b) => a.date - b.date || a.id.localeCompare(b.id))
    .slice(-limit);
}

function ScorePlot({ points, voice, onNavigate }) {
  const [selected, setSelected] = useState(points.length - 1);
  const active = points[selected];
  const mean = Math.round(points.reduce((sum, point) => sum + point.percent, 0) / points.length);
  // Equally spaced answers line up with the centers of the keyboard and touch targets.
  const coords = points.map(({ percent }, i) => [(i + 0.5) * 1000 / points.length, 100 - percent]);
  const area = [[coords[0][0], 100], ...coords, [coords.at(-1)[0], 100]];

  function move(event, index) {
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: points.length - 1 };
    const next = targets[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    event.currentTarget.parentElement.children[next]?.focus();
  }

  return (
    <>
      <div className="trend-summary">
        <strong>{mean}%</strong> average across {points.length} scored {points.length === 1 ? 'answer' : 'answers'}
      </div>
      <div className="trend-chart">
        {[100, 75, 50, 25, 0].map(tick => <div className="trend-tick" key={tick}><span>{tick}%</span></div>)}
        <svg className="trend-line" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity=".18" />
              <stop offset="100%" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <polygon fill="url(#score-fill)" points={area.join(' ')} />
          <polyline points={coords.join(' ')} vectorEffect="non-scaling-stroke" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <div className="trend-points" role="group" aria-label="Scores in order. Use left and right arrows to explore.">
          {points.map(({ date, label, percent, total, maximum }, i) => {
            const description = `Answer ${i + 1}, ${label}, ${total}/${maximum} (${Math.round(percent)}%), ${dateTime.format(date)}`;
            return (
              <button type="button" key={i} tabIndex={selected === i ? 0 : -1} aria-pressed={selected === i}
                aria-label={description} onClick={() => setSelected(i)}
                onFocus={() => setSelected(i)} onKeyDown={event => move(event, i)}>
                <svg aria-hidden="true">
                  <circle cx="50%" cy={100 - percent + '%'} r={selected === i ? 6 : 4} />
                  <text x="50%" y={100 - percent + '%'} dy={percent > 84 ? 24 : -13}
                    textAnchor="middle">{Math.round(percent)}%</text>
                </svg>
              </button>
            );
          })}
        </div>
      </div>
      <div className="trend-dates">
        <span>{shortDate.format(points[0].date)}</span>
        {points.length > 1 && <span>{shortDate.format(points.at(-1).date)}</span>}
      </div>
      <div className="trend-detail">
        <div aria-live="polite" aria-atomic="true">
          <strong>{active.label} · {active.total}/{active.maximum} ({Math.round(active.percent)}%)</strong>
          <time dateTime={active.scoredAt}>{dateTime.format(active.date)}</time>
        </div>
        <div className="trend-actions">
          {points.length > 1 && <>
            <button type="button" aria-label="Previous score" disabled={selected === 0}
              onClick={() => setSelected(selected - 1)}>←</button>
            <button type="button" aria-label="Next score" disabled={selected === points.length - 1}
              onClick={() => setSelected(selected + 1)}>→</button>
          </>}
          <button type="button" onClick={() => onNavigate((voice ? '#reports/' : '#interview-history/') + active.id)}>
            {voice ? 'Open report' : 'Open interview'}
          </button>
        </div>
      </div>
    </>
  );
}

function ActivityBars({ groups, topic, onSelect, voice }) {
  const total = groups.reduce((sum, group) => sum + group.answered, 0);
  return (
    <section className="activity-chart" aria-labelledby="activity-title">
      <h3 id="activity-title">{voice ? 'Voice reports by mode' : 'Mock answers by topic'}</h3>
      <p>Select a bar to filter your scores.</p>
      <button type="button" aria-pressed={!topic} onClick={() => onSelect(null)}>
        {voice ? 'All modes' : 'All topics'}<strong>{total}</strong>
      </button>
      {groups.map(group => {
        const share = group.answered / total * 100;
        const selected = topic === group.topic;
        return (
          <button type="button" key={group.topic} aria-pressed={selected}
            onClick={() => onSelect(selected ? null : group.topic)}>
            <span>{group.label}</span>
            <span><strong>{group.answered}</strong> · {Math.round(share)}%</span>
            <svg width="100%" height="8" aria-hidden="true">
              <rect width={share + '%'} height="8" rx="4" fill="currentColor" />
            </svg>
          </button>
        );
      })}
    </section>
  );
}

export default function ProgressCharts({ topics, voiceModes, onNavigate }) {
  const [voice, setVoice] = useState(() => !topics.length ? voiceModes.length > 0 : !hasScores(topics) && hasScores(voiceModes));
  const [topic, setTopic] = useState(null);
  const [limit, setLimit] = useState(10);
  const groups = (voice ? voiceModes : topics).map(group => ({
    ...group, label: voice ? practiceModes[group.topic]?.label ?? group.topic : group.topic,
  }));
  const points = scoreHistory(groups, topic, limit);
  const filter = groups.find(group => group.topic === topic)?.label;

  function switchSource(next) {
    if (next !== voice) {
      setVoice(next);
      setTopic(null);
    }
  }

  return (
    <section className="panel progress-charts" aria-label="Progress charts">
      <div className="chart-toolbar">
        <div role="group" aria-label="Practice type">
          <button type="button" aria-pressed={!voice} onClick={() => switchSource(false)}>Mock interviews</button>
          <button type="button" aria-pressed={voice} onClick={() => switchSource(true)}>Voice practice</button>
        </div>
        {points.length > 0 && <select aria-label="Score history length" value={limit} onChange={event => setLimit(Number(event.target.value))}>
          {[5, 10, 20].map(size => <option key={size} value={size}>Last {size} scores</option>)}
        </select>}
      </div>
      <div className="chart-columns">
        <section className="score-trend" aria-labelledby="trend-title">
          <h3 id="trend-title">AI score trend{filter && ' · ' + filter}</h3>
          {points.length > 0 ? (
            <ScorePlot key={[voice, topic, limit].join('-')} points={points} voice={voice} onNavigate={onNavigate} />
          ) : (
            <div className="trend-empty">
              {voice ? <>
                <p>Save a voice answer with AI feedback to see your score here. Legacy scores are excluded.</p>
                <button type="button" onClick={() => onNavigate('#voice-practice')}>Start voice practice</button>
              </> : groups.length ? <>
                <p>Open a completed interview and request feedback for an original answer{filter && ' on ' + filter} to start this trend.</p>
                <button type="button" onClick={() => onNavigate('#interview-history')}>View interview history</button>
              </> : <>
                <p>Complete a mock interview to see your topic breakdown. Request feedback to start tracking scores.</p>
                <button type="button" onClick={() => onNavigate('#interview')}>Start mock interview</button>
              </>}
            </div>
          )}
        </section>
        {groups.length > 0 && <ActivityBars groups={groups} topic={topic} onSelect={setTopic} voice={voice} />}
      </div>
      {points.length > 0 && <p className="trend-note">
        {voice ? 'Each point is a saved AI score. Legacy scores are excluded.' : 'Each point is an original answer. Retries are shown separately.'}
        {' '}Scores are shown as a percentage of the available points.
      </p>}
    </section>
  );
}
