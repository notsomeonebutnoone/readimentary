// Speech-to-text that runs entirely in the browser: Whisper tiny.en through transformers.js.
// The library loads from the jsDelivr CDN at runtime, the model from Hugging Face, and both are
// cached by the browser after the first download. Audio never leaves the device.

const LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const MODEL_ID = 'Xenova/whisper-tiny.en';

let ready = null;

function load() {
  if (ready) return ready;
  ready = (async () => {
    const { pipeline, env } = await import(/* @vite-ignore */ LIB_URL);
    env.allowLocalModels = false;
    const files = new Map();
    const report = () => {
      let loaded = 0;
      let total = 0;
      for (const file of files.values()) { loaded += file.loaded; total += file.total; }
      self.postMessage({ type: 'progress', loaded, total });
    };
    const asr = await pipeline('automatic-speech-recognition', MODEL_ID, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (event) => {
        if (!event?.file) return;
        if (event.status === 'progress' && event.total) {
          files.set(event.file, { loaded: event.loaded || 0, total: event.total });
          report();
        } else if (event.status === 'done' && files.has(event.file)) {
          const file = files.get(event.file);
          files.set(event.file, { loaded: file.total, total: file.total });
          report();
        }
      }
    });
    // One pass over a second of silence compiles the model, so the first real answer is quick.
    self.postMessage({ type: 'warming' });
    await asr(new Float32Array(16000));
    return asr;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

self.onmessage = async ({ data }) => {
  if (data.type === 'load') {
    try {
      await load();
      self.postMessage({ type: 'ready' });
    } catch (error) {
      self.postMessage({ type: 'error', message: String(error?.message || error) });
    }
    return;
  }
  if (data.type === 'transcribe') {
    try {
      const asr = await load();
      const output = await asr(data.audio);
      self.postMessage({ type: 'result', id: data.id, text: String(output?.text || '').trim() });
    } catch (error) {
      self.postMessage({ type: 'result', id: data.id, error: String(error?.message || error) });
    }
  }
};
