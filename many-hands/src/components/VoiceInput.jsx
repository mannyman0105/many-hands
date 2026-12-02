import { useEffect, useRef, useState } from 'react';

const SpeechRecognition = typeof window === 'undefined'
  ? null
  : window.SpeechRecognition || window.webkitSpeechRecognition;

const ERROR_TEXT = {
  'not-allowed': 'Microphone permission was denied.',
  'service-not-allowed': 'Voice recognition is blocked by this browser.',
  'no-speech': 'No speech was detected. Try again.',
  network: 'Voice recognition needs a network connection.',
};

export default function VoiceInput({ onTranscript, disabled = false }) {
  const recognitionRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const toggle = () => {
    if (!SpeechRecognition || disabled) return;
    setMessage('');
    if (recording) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(' ');
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = (event) => {
      setMessage(ERROR_TEXT[event.error] || 'Voice recognition could not start. Try again.');
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setRecording(false);
      }
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setRecording(true);
    } catch (error) {
      recognitionRef.current = null;
      setRecording(false);
      setMessage('Voice recognition could not start. Try again.');
      console.error(error);
    }
  };

  const supported = Boolean(SpeechRecognition);
  const status = !supported
    ? 'Voice input is not supported in this browser.'
    : message || (recording ? 'Listening…' : '');

  return (
    <span className="voice-control">
      <button
        type="button"
        className={`voice-button${recording ? ' is-recording' : ''}`}
        aria-label={recording ? 'Stop voice input' : 'Start voice input'}
        aria-pressed={recording}
        title={supported ? (recording ? 'Stop voice input' : 'Speak to enter text') : status}
        disabled={!supported || disabled}
        onClick={toggle}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="2.5" width="6" height="12" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M9 21.5h6" />
        </svg>
      </button>
      {status && <span className={`voice-status${message ? ' voice-error' : ''}`} role="status">{status}</span>}
    </span>
  );
}
