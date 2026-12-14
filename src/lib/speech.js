import { useEffect, useState } from 'react';

// On-device speech recognition for spoken battle answers.
// The engine and model download once (about 65 MB), then the browser keeps them.

export const MODEL_SIZE_LABEL = 'about 65 MB';
const READY_KEY = 'readimentary-voice-model-ready';

export const micSupported = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext) && typeof Worker !== 'undefined';

let worker = null;
let state = { status: 'idle', loaded: 0, total: 0, error: '', retrying: false };
const listeners = new Set();
const pending = new Map();
let nextId = 1;

const setState = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener(state));
};

const getWorker = () => {
  if (worker) return worker;
  worker = new Worker(new URL('./whisper.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') setState({ status: 'downloading', loaded: data.loaded, total: data.total, retrying: false });
    else if (data.type === 'retrying') setState({ retrying: true });
    else if (data.type === 'warming') setState({ status: 'warming', retrying: false });
    else if (data.type === 'ready') {
      setState({ status: 'ready', error: '' });
      try { localStorage.setItem(READY_KEY, '1'); } catch { /* private mode */ }
    } else if (data.type === 'error') setState({ status: 'error', retrying: false, error: data.message });
    else if (data.type === 'result') {
      const entry = pending.get(data.id);
      if (!entry) return;
      pending.delete(data.id);
      if (data.error) entry.reject(new Error(data.error)); else entry.resolve(data.text);
    }
  };
  worker.onerror = (event) => {
    // A crashed worker cannot be reused, so the next try starts a fresh one.
    worker = null;
    setState({ status: 'error', retrying: false, error: event?.message || 'The speech engine could not start in this browser.' });
  };
  return worker;
};

export const speechModelState = () => state;
export const speechModelWasLoaded = () => { try { return localStorage.getItem(READY_KEY) === '1'; } catch { return false; } };

export function loadSpeechModel(debug = {}) {
  if (state.status === 'ready' || state.status === 'downloading' || state.status === 'warming' || state.status === 'starting') return;
  setState({ status: 'starting', error: '', loaded: 0, total: 0, retrying: false });
  try {
    getWorker().postMessage({ type: 'load', ...debug });
  } catch {
    setState({ status: 'error', error: 'The speech model could not start in this browser.' });
  }
}

export function transcribe(audio) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: 'transcribe', id, audio }, [audio.buffer]);
  });
}

export function useSpeechModel() {
  const [value, setValue] = useState(state);
  useEffect(() => {
    listeners.add(setValue);
    setValue(state);
    return () => { listeners.delete(setValue); };
  }, []);
  return value;
}

export const requestMic = () => navigator.mediaDevices.getUserMedia({
  audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
});

export const releaseMic = (stream) => stream?.getTracks?.().forEach((track) => track.stop());

const TARGET_RATE = 16000;

// Averages each window of input samples into one 16 kHz sample. Plenty for speech, works everywhere.
function downsample(input, rate) {
  if (rate === TARGET_RATE) return input;
  const ratio = rate / TARGET_RATE;
  const output = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < output.length; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += input[j];
    output[i] = sum / Math.max(1, end - start);
  }
  return output;
}

// Records from an open microphone stream. Calls onSilence once the speaker has said something
// and then gone quiet for silenceMs. stop() resolves to 16 kHz mono samples.
export function startRecording(stream, { onLevel, onSilence, silenceMs = 1300 } = {}) {
  const Context = window.AudioContext || window.webkitAudioContext;
  const context = new Context();
  const source = context.createMediaStreamSource(stream);
  const processor = context.createScriptProcessor(4096, 1, 1);
  const chunks = [];
  const startedAt = performance.now();
  let noise = 0.004;
  let heard = false;
  let lastVoice = 0;
  let silenced = false;
  processor.onaudioprocess = (event) => {
    const data = event.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(data));
    let sum = 0;
    for (let i = 0; i < data.length; i += 1) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    const now = performance.now();
    if (now - startedAt < 350) noise = Math.min(0.02, Math.max(noise, rms));
    if (rms > Math.max(0.012, noise * 2.5)) { heard = true; lastVoice = now; }
    onLevel?.(Math.min(1, rms / 0.12));
    if (heard && !silenced && now - lastVoice > silenceMs) { silenced = true; onSilence?.(); }
  };
  source.connect(processor);
  processor.connect(context.destination);
  context.resume?.();
  let stopped = null;
  return {
    stop() {
      if (stopped) return stopped;
      stopped = (async () => {
        processor.onaudioprocess = null;
        try { source.disconnect(); processor.disconnect(); } catch { /* already disconnected */ }
        const rate = context.sampleRate;
        try { await context.close(); } catch { /* already closed */ }
        const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
        const merged = new Float32Array(length);
        let offset = 0;
        for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.length; }
        return { audio: downsample(merged, rate), heard };
      })();
      return stopped;
    }
  };
}
