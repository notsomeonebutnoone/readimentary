// Copies the speech engine and the Whisper model into dist/voice/v2 so the browser downloads
// them from this site instead of three outside CDNs. Runs after `vite build`.
// Files are cached in node_modules/.cache so repeat builds skip the download.
// If anything fails, the build still succeeds and the app falls back to the CDNs.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, stat, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 'v2';
// Big files are also split into 2 MB parts so a dropped connection only costs the part in flight.
const PART_SIZE = 2 * 1024 * 1024;
const LIB = '@huggingface/transformers@3.8.1';
const MODEL = 'Xenova/whisper-tiny.en';
const MODEL_REVISION = '79fb389fc764e7c395bd330e9531d9d32ada7049';

const sources = [
  { out: 'transformers.min.js', url: `https://cdn.jsdelivr.net/npm/${LIB}/dist/transformers.min.js` },
  { out: 'ort/ort-wasm-simd-threaded.jsep.mjs', url: `https://cdn.jsdelivr.net/npm/${LIB}/dist/ort-wasm-simd-threaded.jsep.mjs` },
  { out: 'ort/ort-wasm-simd-threaded.jsep.wasm', url: `https://cdn.jsdelivr.net/npm/${LIB}/dist/ort-wasm-simd-threaded.jsep.wasm`, prefetch: true },
  ...['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
    'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'].map((file) => ({
    out: `models/${MODEL}/${file}`,
    url: `https://huggingface.co/${MODEL}/resolve/${MODEL_REVISION}/${file}`,
    prefetch: true,
    model: file
  }))
];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'dist', 'voice', VERSION);
const cacheDir = path.join(root, 'node_modules', '.cache', 'readimentary-voice', VERSION);

async function fetchWithRetry(url, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
  throw lastError;
}

async function exists(file) {
  try { return (await stat(file)).size > 0; } catch { return false; }
}

async function main() {
  const manifest = { version: VERSION, model: MODEL, files: [] };
  for (const source of sources) {
    const cached = path.join(cacheDir, source.out);
    if (!(await exists(cached))) {
      const body = await fetchWithRetry(source.url);
      await mkdir(path.dirname(cached), { recursive: true });
      await writeFile(cached, body);
      console.log(`voice assets: downloaded ${source.out} (${(body.length / 1e6).toFixed(1)} MB)`);
    }
    const target = path.join(outDir, source.out);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(cached, target);
    const body = await readFile(target);
    if (!source.prefetch) continue;
    const entry = { path: source.out, size: body.length, sha256: createHash('sha256').update(body).digest('hex') };
    if (body.length > PART_SIZE * 2) {
      entry.parts = [];
      for (let offset = 0, index = 0; offset < body.length; offset += PART_SIZE, index += 1) {
        const part = body.subarray(offset, offset + PART_SIZE);
        const partPath = `${source.out}.part${index}`;
        await writeFile(path.join(outDir, partPath), part);
        entry.parts.push({ path: partPath, size: part.length });
      }
      // The browser only fetches the parts. The engine file stays whole as a fallback for ONNX Runtime.
      if (!source.out.endsWith('.wasm')) await rm(target);
    }
    manifest.files.push(entry);
  }
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  const total = manifest.files.reduce((sum, file) => sum + file.size, 0);
  console.log(`voice assets: ready in dist/voice/${VERSION} (${(total / 1e6).toFixed(1)} MB to download in the browser)`);
}

main().catch((error) => {
  console.warn(`voice assets: skipped, the app will use the CDNs instead. ${error?.message || error}`);
});
