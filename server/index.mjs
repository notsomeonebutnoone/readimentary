import http from 'node:http';
import { handle } from './app.mjs';

const port = Number(process.env.API_PORT || 8787);
http.createServer(handle).listen(port, () => console.log(`Readimentary API listening on http://localhost:${port}`));
