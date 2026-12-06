import { requestApi } from './api';

export const practiceModes = {
  technical: { label: 'Technical', detail: 'Programming, APIs, and databases' },
  behavioral: { label: 'Behavioral', detail: 'Teamwork, decisions, and past experience' },
  'system-design': { label: 'System Design', detail: 'Architecture and scaling trade-offs' },
};

export function requestPracticeQuestion(mode, exclude, signal) {
  const query = new URLSearchParams({ mode, ...(exclude && { exclude }) });
  return requestApi('/interviews/practice-question?' + query, { signal });
}
