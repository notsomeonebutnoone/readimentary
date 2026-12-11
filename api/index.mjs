// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json).
import { handle } from '../server/app.mjs';

export const config = { api: { bodyParser: false } };
export default function handler(req, res) {
  return handle(req, res);
}
