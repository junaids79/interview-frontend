import React, { useState } from 'react';
import './Resources.css';

const tipCategories = {
  before: {
    label: 'Before the interview',
    tips: [
      {
        title: 'Research the Company',
        body: 'Study the company\'s products, tech stack, culture, and recent news. Interviewers love candidates who show genuine interest.',
        tag: 'Essential',
      },
      {
        title: 'Revise DSA Fundamentals',
        body: 'Arrays, strings, trees, graphs, DP — brush up on core data structures and algorithms at least 2 weeks before.',
        tag: 'Technical',
      },
      {
        title: 'Prepare STAR Stories',
        body: 'For behavioral rounds, have 5–6 stories ready in STAR format (Situation, Task, Action, Result) from your past projects.',
        tag: 'Behavioral',
      },
      {
        title: 'Mock Interview Daily',
        body: 'Use this app to simulate real interviews daily. Consistency builds comfort — even 10 minutes a day compounds fast.',
        tag: 'Practice',
      },
      {
        title: 'Sleep & Prepare the Night Before',
        body: 'Lay out everything the night before. 8 hours of sleep improves recall and reduces anxiety significantly.',
        tag: 'Wellbeing',
      },
      {
        title: 'Build a Project Portfolio',
        body: 'Have 2–3 solid projects on GitHub you can speak about deeply — architecture decisions, challenges, and what you\'d improve.',
        tag: 'Portfolio',
      },
    ],
  },
  during: {
    label: 'During the interview',
    tips: [
      {
        title: 'Think Out Loud',
        body: 'Interviewers want to see your reasoning process. Narrate your thought process as you approach a problem — silence is worse than an imperfect answer.',
        tag: 'Essential',
      },
      {
        title: 'Clarify Before Coding',
        body: 'Always ask clarifying questions before jumping into a solution. Edge cases? Input constraints? Expected output format?',
        tag: 'Technical',
      },
      {
        title: 'Manage Your Time',
        body: 'If stuck for more than 3 minutes, ask for a hint — don\'t burn all your time on one approach. Partial solutions with good reasoning beat silence.',
        tag: 'Strategy',
      },
      {
        title: 'Own Your Resume',
        body: 'Never lie or exaggerate. Know every line on your resume deeply — interviewers will drill into anything you\'ve listed.',
        tag: 'Behavioral',
      },
      {
        title: 'Start with Brute Force',
        body: 'State the naive solution first, then optimize. It shows structured thinking and gives you a working baseline to improve.',
        tag: 'Technical',
      },
      {
        title: 'Stay Calm Under Pressure',
        body: 'If you get a hard question, breathe. A calm, systematic attempt beats a panicked correct answer. Interviewers assess composure too.',
        tag: 'Mindset',
      },
    ],
  },
  after: {
    label: 'After the interview',
    tips: [
      {
        title: 'Send a Thank You Note',
        body: 'Email your interviewer within 24 hours thanking them. Mention something specific from the conversation — it shows attention and professionalism.',
        tag: 'Professional',
      },
      {
        title: 'Document Every Question',
        body: 'Write down every question you were asked immediately after. Build a personal question bank — patterns repeat across companies.',
        tag: 'Strategy',
      },
      {
        title: 'Review What You Missed',
        body: 'Identify questions you fumbled and study those topics deeply before your next interview. Each interview is a data point.',
        tag: 'Growth',
      },
      {
        title: 'Follow Up After 5 Days',
        body: 'If you haven\'t heard back after 5 business days, it\'s perfectly professional to send one polite follow-up email.',
        tag: 'Professional',
      },
      {
        title: 'Re-record Your Answers',
        body: 'Use this app to re-answer questions you struggled with. See how your score improves over time — the feedback loop is powerful.',
        tag: 'Practice',
      },
      {
        title: 'Detach from Outcomes',
        body: 'You can give a great interview and not get an offer due to headcount or role changes. Focus on what you can control: preparation quality.',
        tag: 'Mindset',
      },
    ],
  },
};

export default function TipsSection() {
  const [activeTab, setActiveTab] = useState('before');

  return (
    <section aria-label="Tips by interview stage">
      <div className="resource-filters" role="group" aria-label="Interview stage">
        {Object.entries(tipCategories).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            className="filter-button"
            aria-pressed={activeTab === key}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="tips-grid">
        {tipCategories[activeTab].tips.map(({ title, body, tag }) => (
          <article className="panel resource-card tip-card" key={title}>
            <p className="tip-tag">{tag}</p>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
