export const speechLanguages = { 'en-US': 'English (US)', 'en-IN': 'English (India)', 'en-GB': 'English (UK)', 'en-AU': 'English (Australia)', 'en-CA': 'English (Canada)' };
export const defaultSpeechLanguage = () => Object.keys(speechLanguages).includes(navigator.language) ? navigator.language : 'en-US';
const transcriptLimit = 8000;
const maxEmptyRestarts = 3;

const microphoneErrors = {
  'not-allowed': 'Allow microphone access to record your answer.',
  'service-not-allowed': 'Your browser blocked speech recognition.',
  'audio-capture': 'Your microphone is unavailable. Check your connection.',
  'network': 'The browser speech service could not connect.',
};

export function startSpeechCapture({ onTranscript, onEnd, onError, interimResults = false, language = 'en-US' }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) throw new Error('Speech recognition is unavailable in this browser. You can type your answer instead.');

  let current;
  let restartTimer;
  let stopping = false;
  let completed = '';
  let segment = '';
  let emptyRestarts = 0;

  function combined() {
    return [completed, segment].filter(Boolean).join(' ').trim().slice(0, transcriptLimit);
  }

  function finish() {
    clearTimeout(restartTimer);
    current = null;
    onEnd?.();
  }

  function begin() {
    const speech = new SpeechRecognition();
    speech.continuous = true;
    speech.interimResults = interimResults;
    speech.lang = language;
    speech.onresult = event => {
      if (current !== speech) return;
      segment = Array.from(event.results, result => result[0].transcript).join(' ').trim();
      const text = combined();
      onTranscript(text);
      if (text.length >= transcriptLimit) {
        stopping = true;
        speech.stop();
      }
    };
    speech.onerror = event => {
      if (current !== speech || event.error === 'no-speech' || event.error === 'aborted') return;
      stopping = true;
      onError?.(microphoneErrors[event.error] || 'Speech recognition stopped. You can edit the transcript and try again.');
      finish();
    };
    speech.onend = () => {
      if (current !== speech) return;
      current = null;
      emptyRestarts = segment ? 0 : emptyRestarts + 1;
      completed = combined();
      segment = '';
      if (stopping) return finish();
      if (emptyRestarts >= maxEmptyRestarts) {
        onError?.('The microphone stopped after a pause. You can edit or continue your answer.');
        return finish();
      }
      restartTimer = setTimeout(() => {
        try {
          begin();
        } catch {
          onError?.('The microphone could not restart. You can edit your transcript or resume recording.');
          finish();
        }
      }, 200);
    };
    current = speech;
    try {
      speech.start();
    } catch (error) {
      current = null;
      throw error;
    }
  }

  begin();
  return {
    stop() {
      stopping = true;
      clearTimeout(restartTimer);
      try {
        if (current) current.stop();
        else finish();
      } catch {
        finish();
      }
    },
    abort() {
      clearTimeout(restartTimer);
      const speech = current;
      current = null;
      speech?.abort();
    },
  };
}
