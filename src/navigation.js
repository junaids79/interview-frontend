export const recordingLinks = [
  { page: 'voice-practice', label: 'Voice Practice', shortLabel: 'Voice', icon: 'voice', group: 'Practice' },
  { page: 'camera-practice', label: 'Camera Practice', shortLabel: 'Camera', icon: 'face', group: 'Practice' },
];

export const mainLinks = [
  { page: 'home', label: 'Overview', group: 'Workspace' },
  { page: 'interview', label: 'Mock Interview', group: 'Practice' },
  { page: 'reports', label: 'My Reports', group: 'Workspace' },
  { page: 'practice-set', label: 'Practice Sets', group: 'Resources' },
  { page: 'how-it-works', label: 'How It Works', group: 'Resources' },
  { page: 'tips', label: 'Tips', group: 'Resources' },
];

export const navigationLinks = [...recordingLinks, ...mainLinks];

export function isReportSection(hash) {
  return hash === '#interview-history' || hash === '#interview-progress';
}

export function pageFromHash(hash) {
  const [section] = hash.split('/');
  if (isReportSection(section)) return 'reports';
  return navigationLinks.find(({ page }) => `#${page}` === section)?.page ?? 'home';
}
