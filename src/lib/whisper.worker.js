// Speech-to-text that runs entirely in the browser: Whisper tiny.en through transformers.js.
// The engine and model are served from this site (/voice/v2, copied in at build time) and
// downloaded here with resume and stall detection, so a dropped or slow connection picks up
// where it left off instead of failing. Files are kept in the Cache API after the first time.
// If this deployment has no local copy, it falls back to jsDelivr and Hugging Face.
// Audio never leaves the device.

const LOCAL_BASE = new URL('/voice/v2/', self.location.origin).href;
const CDN_LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
const MODEL_ID = 'Xenova/whisper-tiny.en';
const CACHE_NAME = 'readimentary-voice-v2';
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

// Downloads one piece in full. Treats 20 seconds without a byte as a drop, and gives up
// after six tries in a row that fail. Big files come as 2 MB parts, so a drop only
// costs the part in flight, with no Range requests for a CDN or proxy to mishandle.
async function download(url, size, onBytes) {
  for (let attempt = 1; ; attempt += 1) {
    const controller = new AbortController();
    let timer = null;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), STALL_MS); };
    const parts = [];
    let got = 0;
    try {
      arm();
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        onBytes(value.length);
        arm();
        if (simulateDrop && got > 1e6) { simulateDrop = false; controller.abort(); }
      }
      clearTimeout(timer);
      if (got !== size) throw new Error(`got ${got} of ${size} bytes`);
      return new Blob(parts);
    } catch (error) {
      clearTimeout(timer);
      onBytes(-got);
      if (attempt >= MAX_FAILED_TRIES) throw new Error(`Download of ${url.split('/').pop()} failed: ${error?.name === 'AbortError' ? 'no data for 20 seconds' : error?.message || error}`);
      self.postMessage({ type: 'retrying' });
      await sleep(Math.min(8000, 1000 * 2 ** (attempt - 1)));
    }
  }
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
  const onBytes = (bytes) => { loaded += bytes; report(); };
  report(true);

  const fromCache = async (url, size) => {
    if (!cache) return null;
    const hit = await cache.match(url).catch(() => undefined);
    const blob = hit ? await hit.blob().catch(() => null) : null;
    return blob && blob.size === size ? blob : null;
  };
  const toCache = (url, blob) => (cache ? cache.put(url, new Response(blob, { headers: { 'Content-Length': String(blob.size) } })).catch(() => {}) : Promise.resolve());

  // Every whole file and every part is one piece of work. Finished pieces are cached, so a
  // later try skips them. Three at a time keeps a slow connection busy without crowding it.
  const blobs = new Map();
  const pieces = [];
  for (const file of manifest.files) {
    const url = LOCAL_BASE + file.path;
    const whole = await fromCache(url, file.size);
    if (whole) { blobs.set(url, whole); loaded += file.size; continue; }
    for (const part of file.parts || [{ path: file.path, size: file.size }]) pieces.push({ url: LOCAL_BASE + part.path, size: part.size, file });
  }
  report(true);
  const done = new Map();
  const work = async (piece) => {
    let blob = await fromCache(piece.url, piece.size);
    if (blob) onBytes(piece.size);
    else {
      blob = await download(piece.url, piece.size, onBytes);
      if (piece.file.parts) await toCache(piece.url, blob);
    }
    done.set(piece.url, blob);
  };
  const queue = [...pieces];
  const lane = async () => { while (queue.length) await work(queue.shift()); };
  await Promise.all([lane(), lane(), lane()]);

  for (const file of manifest.files) {
    const url = LOCAL_BASE + file.path;
    if (blobs.has(url)) continue;
    const blob = file.parts ? new Blob(file.parts.map((part) => done.get(LOCAL_BASE + part.path))) : done.get(url);
    if (await sha256(blob) !== file.sha256) {
      if (cache) await Promise.all((file.parts || []).map((part) => cache.delete(LOCAL_BASE + part.path).catch(() => {})));
      throw new Error(`${file.path.split('/').pop()} arrived damaged, try again`);
    }
    blobs.set(url, blob);
    await toCache(url, blob);
    if (cache) await Promise.all((file.parts || []).map((part) => cache.delete(LOCAL_BASE + part.path).catch(() => {})));
  }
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
    const response = await fetch(LOCAL_BASE + 'manifest.json', { cache: 'no-cache' });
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
