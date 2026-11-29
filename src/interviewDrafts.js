const prefix = 'interview-draft:';
const draftKey = session => `${prefix}${session.id}:${session.currentQuestion}`;

export function readDraft(session) {
  try {
    const cached = JSON.parse(sessionStorage.getItem(draftKey(session)));
    if (cached && typeof cached.answer === 'string') {
      const sameRevision = cached.revision === session.revision;
      const acknowledgedWrite = cached.revision + 1 === session.revision && cached.saving === session.draft;
      if (sameRevision || acknowledgedWrite) return cached.answer;
    }
  } catch {
    // The server draft is available when browser storage is disabled.
  }
  return session.draft;
}

export function cacheDraft(session, answer, saving) {
  try {
    const key = draftKey(session);
    if (answer === session.draft && (saving === undefined || saving === answer)) {
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, JSON.stringify({ revision: session.revision, answer, saving }));
    }
  } catch {
    // Autosave can continue without browser storage.
  }
}

export function clearDraftCache() {
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(prefix)) sessionStorage.removeItem(key);
    }
  } catch {
    // Sign-out also works when browser storage is disabled.
  }
}
