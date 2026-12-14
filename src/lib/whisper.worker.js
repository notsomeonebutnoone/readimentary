// Speech-to-text that runs entirely in the browser: Whisper tiny.en through transformers.js.
// The engine and model are served from this site (/voice/v1, copied in at build time) and
// downloaded here with resume and stall detection, so a dropped or slow connection picks up
// where it left off instead of failing. Files are kept in the Cache API after the first time.
// If this deployment has no local copy, it falls back to jsDelivr and Hugging Face.
// Audio never leaves the device.

const LOCAL_BASE = new URL('/voice/v1/', self.location.origin).href;
const CDN_LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
const MODEL_ID = 'Xenova/whisper-tiny.en';
const CACHE_NAME = 'readimentary-voice-v1';
const STALL_MS = 20000;
const MAX_FAILED_TRIES = 6;

let ready = null;
let simulateDrop = false; // TEMP voicecheck: cuts one download once to test resuming

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openCache() {
  try { return await caches.open(CACHE_NAME); } catch { return null; }
}

async function sha256(blob) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Downloads one file. Resumes with a Range request after a drop, and treats 20 seconds
// without a byte as a drop. Gives up after six tries in a row that bring nothing new.
async function download(url, size, onBytes) {
  let parts = [];
  let got = 0;
  let failed = 0;
  while (got < size) {
    const controller = new AbortController();
    let timer = null;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), STALL_MS); };
    const before = got;
    try {
      arm();
      const response = await fetch(url, { headers: got ? { Range: `bytes=${got}-` } : {}, signal: controller.signal });
      if (got && response.status === 200) { onBytes(-got); parts = []; got = 0; } // the server sent the whole file again
      else if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        onBytes(value.length);
        arm();
        if (simulateDrop && got > 3e6) { simulateDrop = false; controller.abort(); }
      }
      clearTimeout(timer);
      if (got > size) { onBytes(-got); parts = []; got = 0; throw new Error('size mismatch'); }
      if (got < size) throw new Error('connection closed early');
    } catch (error) {
      clearTimeout(timer);
      failed = got > before ? 1 : failed + 1;
      if (failed >= MAX_FAILED_TRIES) throw new Error(`Download of ${url.split('/').pop()} failed: ${error?.name === 'AbortError' ? 'no data for 20 seconds' : error?.message || error}`);
      self.postMessage({ type: 'retrying' });
      await sleep(Math.min(8000, 1000 * 2 ** (failed - 1)));
    }
  }
  return new Blob(parts);
}

async function fetchLocalFiles(manifest) {
  const cache = await openCache();
  const total = manifest.files.reduce((sum, file) => sum + file.size, 0);
  let loaded = 0;
  let lastPost = 0;
  const report = (force) => {
    const now = Date.now();
    if (!force && now - lastPost < 120) return;
    lastPost = now;
    self.postMessage({ type: 'progress', loaded, total });
  };
  report(true);
  const blobs = new Map();
  const queue = [...manifest.files].sort((a, b) => b.size - a.size);

  const fetchOne = async (file) => {
    const url = LOCAL_BASE + file.path;
    const hit = cache && await cache.match(url).catch(() => undefined);
    if (hit) {
      const blob = await hit.blob().catch(() => null);
      if (blob && blob.size === file.size) {
        blobs.set(url, blob);
        loaded += file.size;
        report();
        return;
      }
    }
    const onBytes = (bytes) => { loaded += bytes; report(); };
    let blob = await download(url, file.size, onBytes);
    if (await sha256(blob) !== file.sha256) {
      loaded -= blob.size;
      blob = await download(url, file.size, onBytes);
      if (await sha256(blob) !== file.sha256) throw new Error(`${file.path} arrived damaged`);
    }
    blobs.set(url, blob);
    if (cache) await cache.put(url, new Response(blob, { headers: { 'Content-Length': String(blob.size) } })).catch(() => {});
  };

  // Two files at a time: steady on slow connections, and the big ones start first.
  const lane = async () => { while (queue.length) await fetchOne(queue.shift()); };
  await Promise.all([lane(), lane()]);
  report(true);
  return { blobs, cache };
}

async function loadLocal(manifest) {
  const { blobs, cache } = await fetchLocalFiles(manifest);
  self.postMessage({ type: 'warming' });
  const { pipeline, env } = await import(/* @vite-ignore */ LOCAL_BASE + 'transformers.min.js');
  env.allowLocalModels = false;
  env.remoteHost = LOCAL_BASE + 'models/';
  env.remotePathTemplate = '{model}/';
  env.useBrowserCache = false;
  env.useCustomCache = true;
  env.customCache = {
    async match(key) {
      const blob = blobs.get(String(key));
      if (blob) return new Response(blob, { headers: { 'Content-Length': String(blob.size) } });
      return cache ? cache.match(String(key)).catch(() => undefined) : undefined;
    },
    async put(key, response) {
      if (cache) await cache.put(String(key), response).catch(() => {});
    }
  };
  const wasm = blobs.get(LOCAL_BASE + 'ort/ort-wasm-simd-threaded.jsep.wasm');
  env.backends.onnx.wasm.wasmPaths = LOCAL_BASE + 'ort/';
  if (wasm) env.backends.onnx.wasm.wasmBinary = await wasm.arrayBuffer();
  return pipeline('automatic-speech-recognition', MODEL_ID, { dtype: 'q8', device: 'wasm' });
}

async function loadFromCdn() {
  const { pipeline, env } = await import(/* @vite-ignore */ CDN_LIB_URL);
  env.allowLocalModels = false;
  const files = new Map();
  let warming = false;
  const report = () => {
    let loaded = 0;
    let total = 0;
    for (const file of files.values()) { loaded += file.loaded; total += file.total; }
    self.postMessage({ type: 'progress', loaded, total });
    if (files.size >= 2 && total && loaded >= total && !warming) { warming = true; self.postMessage({ type: 'warming' }); }
  };
  return pipeline('automatic-speech-recognition', MODEL_ID, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (event) => {
      if (!event?.file || !String(event.file).endsWith('.onnx')) return;
      if (event.status === 'progress' && event.total) files.set(event.file, { loaded: event.loaded || 0, total: event.total });
      else if (event.status === 'done' && files.has(event.file)) files.set(event.file, { loaded: files.get(event.file).total, total: files.get(event.file).total });
      else return;
      report();
    }
  });
}

async function readManifest() {
  try {
    const response = await fetch(LOCAL_BASE + 'manifest.json');
    if (!response.ok) return null;
    const manifest = await response.json();
    return Array.isArray(manifest?.files) && manifest.files.length ? manifest : null;
  } catch {
    return null;
  }
}

function load() {
  if (ready) return ready;
  ready = (async () => {
    const manifest = await readManifest();
    const asr = manifest ? await loadLocal(manifest) : await loadFromCdn();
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
    if (data.debugDrop) simulateDrop = true;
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
