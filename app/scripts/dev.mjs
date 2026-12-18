import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { execFileSync } from 'node:child_process';
import { assets } from './build.mjs';
import { loadNganCatalogue } from './catalogue.mjs';
import { createStudyApi, hybridQuestionVersion } from '../backend/p2/api.mjs';
import buildCatalogue from '../data/catalogue.p2.json' with { type: 'json' };

const useNganCatalogue = process.argv.includes('--ngan-catalogue');
const port = Number(process.env.PORT || (useNganCatalogue ? 3001 : 3000));
const mode = process.env.P2_STUDY_MODE || 'synthetic';
const memory = process.argv.includes('--synthetic-memory');
if (memory && mode !== 'synthetic') throw new Error('The local memory store is for synthetic rehearsal.');
if (useNganCatalogue && !memory) throw new Error('Use --synthetic-memory with --ngan-catalogue.');
const ngan = useNganCatalogue ? await loadNganCatalogue() : null;
const catalogue = ngan?.catalogue ?? buildCatalogue;
const localCatalogueBody = useNganCatalogue ? Buffer.from(JSON.stringify(catalogue), 'utf8') : null;
const build = process.env.P2_BUILD
  || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
let store;
if (memory) {
  const { createMemoryStudyStore } = await import('../backend/p2/memory-store.mjs');
  store = createMemoryStudyStore();
} else if (process.env.MONGODB_URI) {
  const { createMongoStudyStore } = await import('../backend/p2/storage.mjs');
  store = createMongoStudyStore({ uri: process.env.MONGODB_URI, mode });
}
const handle = createStudyApi({
  store,
  catalogue,
  build,
  formTemplate: process.env.GOOGLE_FORM_URL_TEMPLATE,
  questionVersion: process.env.QUESTIONNAIRE_VERSION || hybridQuestionVersion,
  retentionDate: process.env.P2_RETENTION_DATE || (memory ? '2099-01-01' : null),
  studyContact: process.env.P2_STUDY_CONTACT || (memory ? 'the test operator' : null),
  exportToken: process.env.P2_EXPORT_TOKEN,
  mode,
  localRehearsal: useNganCatalogue,
});

const mimeTypes = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png',
};
const origin = 'http://localhost:' + port;
createServer(async (request, reply) => {
  try {
    const url = new URL(request.url, origin);
    const operation = /^\/api\/p2\/([a-z-]+)$/.exec(url.pathname)?.[1];
    reply.setHeader('Referrer-Policy', 'no-referrer');
    reply.setHeader('X-Content-Type-Options', 'nosniff');
    if (ngan && url.pathname === '/api/catalogue/comments' && request.method === 'GET') {
      const comments = ngan.commentsByNovel.get(url.searchParams.get('id'));
      if (!comments) {
        reply.writeHead(404).end();
        return;
      }
      reply.writeHead(200, { 'Content-Type': mimeTypes.json, 'Cache-Control': 'no-store' });
      reply.end(JSON.stringify(comments));
      return;
    }
    if (operation) {
      const init = { method: request.method, headers: request.headers };
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = Readable.toWeb(request);
        init.duplex = 'half';
      }
      const response = await handle(new Request(url, init), operation);
      reply.writeHead(response.status, Object.fromEntries(response.headers));
      reply.end(Buffer.from(await response.arrayBuffer()));
      return;
    }

    const asset = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (!assets.has(asset) || !['GET', 'HEAD'].includes(request.method)) {
      reply.writeHead(404).end();
      return;
    }
    const body = asset === 'catalogue.json' && localCatalogueBody
      ? localCatalogueBody
      : await readFile('dist/' + asset);
    reply.writeHead(200, { 'Content-Type': mimeTypes[asset.split('.').at(-1)], 'Cache-Control': 'no-cache' });
    reply.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    reply.writeHead(500).end('Request failed.');
  }
}).listen(port, 'localhost', () => {
  console.log('Novel Curator running at %s', origin);
  if (useNganCatalogue) console.log('Local catalogue %s | %d records', catalogue.catalogueVersion, catalogue.novels.length);
  if (memory) console.log('Synthetic rehearsal with an in-memory store. Restarting clears study records.');
});
