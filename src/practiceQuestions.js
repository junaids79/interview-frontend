const questionsByMode = {
  technical: [
    "Explain React hooks with examples.",
    "What is REST API? Design a simple CRUD API.",
    "How does virtual DOM work in React?",
    "Explain async/await vs Promises.",
    "Design a database schema for e-commerce.",
    "What are microservices? Pros and cons.",
    "How would you optimize React app performance?",
    "Explain JWT authentication flow."
  ],
  behavioral: [
    "Tell me about a challenging project you worked on.",
    "Describe a time you faced conflict in a team.",
    "How do you handle tight deadlines?",
    "Tell me about a time you failed and what you learned.",
    "Why should we hire you for this role?",
    "How do you stay updated with new technologies?",
    "Describe your biggest career accomplishment."
  ],
  'system-design': [
    "Design Twitter/Instagram feed system.",
    "Design URL shortener like bit.ly.",
    "Design Netflix recommendation engine.",
    "Design a chat application system.",
    "How would you scale a blog platform?",
    "Design rate limiter for API endpoints."
  ]
};

export const practiceModes = {
  technical: { label: 'Technical', detail: 'Programming, APIs, and databases' },
  behavioral: { label: 'Behavioral', detail: 'Teamwork, decisions, and past experience' },
  'system-design': { label: 'System Design', detail: 'Architecture and scaling trade-offs' },
};

export function randomPracticeQuestion(mode, currentQuestion = '') {
  const choices = questionsByMode[mode].filter(question => question !== currentQuestion);
  return choices[Math.floor(Math.random() * choices.length)];
}
