// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { defaultSpeechLanguage, startSpeechCapture } from './speechCapture';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('restarts after an unexpected end and retains the earlier transcript', () => {
  vi.useFakeTimers();
  const instances = [];
  vi.stubGlobal('SpeechRecognition', class {
    start() { instances.push(this); }
    stop() { this.onend(); }
  });
  const onTranscript = vi.fn();
  const onEnd = vi.fn();
  const capture = startSpeechCapture({ onTranscript, onEnd, language: 'en-IN' });
  instances[0].onresult({ results: [[{ transcript: 'First part.' }]] });
  instances[0].onend();
  vi.advanceTimersByTime(250);
  instances[1].onresult({ results: [[{ transcript: 'Second part.' }]] });
  expect(instances.map(instance => instance.lang)).toEqual(['en-IN', 'en-IN']);
  expect(onTranscript).toHaveBeenLastCalledWith('First part. Second part.');
  capture.stop();
  vi.advanceTimersByTime(250);
  expect(instances).toHaveLength(2);
  expect(onEnd).toHaveBeenCalledTimes(1);
});
it('uses a supported browser locale and falls back to US English', () => {
  vi.stubGlobal('navigator', { language: 'en-IN' });
  expect(defaultSpeechLanguage()).toBe('en-IN');
  vi.stubGlobal('navigator', { language: 'fr-FR' });
  expect(defaultSpeechLanguage()).toBe('en-US');
});