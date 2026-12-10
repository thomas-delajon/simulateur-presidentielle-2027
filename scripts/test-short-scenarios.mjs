import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import createScenario from '../netlify/functions/create-scenario.mjs';
import readScenario from '../netlify/functions/read-scenario.mjs';

const origin = 'https://scenarios2027.fr';
const example = {
  version: 1, configurationId: 'ifop-test',
  candidates: [
    { id: 'c0', name: 'Candidate A', status: 'declared', v: 50.125 },
    { id: 'x77', name: 'Élodie Noël 😀 & Cie', status: 'envisaged', v: 49.875 }
  ],
  transfers: { c0: [48.25, 30], x77: [25, 60] }
};

test('short links use immutable, deduplicated snapshots, with validation and strong reads', async t => {
  const values = new Map(), storageRequests = [];
  const server = createServer(async (req, res) => {
    storageRequests.push(req.url);
    if (req.method === 'PUT') {
      const parts = [];
      for await (const chunk of req) parts.push(chunk);
      assert.equal(req.headers['if-none-match'], '*');
      if (values.has(req.url)) { res.writeHead(412).end(); return; }
      values.set(req.url, Buffer.concat(parts));
      res.writeHead(200, { etag: '"stored"' }).end();
    } else {
      const path = req.url.replace(/\?read=strong$/, '');
      if (!values.has(path)) { res.writeHead(404).end(); return; }
      res.writeHead(200).end(values.get(path));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  const edgeURL = 'http://127.0.0.1:' + server.address().port;
  const previous = process.env.NETLIFY_BLOBS_CONTEXT;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({
    edgeURL, uncachedEdgeURL: edgeURL, token: 'local-test', siteID: 'test'
  })).toString('base64');
  t.after(() => {
    if (previous === undefined) delete process.env.NETLIFY_BLOBS_CONTEXT;
    else process.env.NETLIFY_BLOBS_CONTEXT = previous;
  });
  const save = (data, host = origin, headers = {}, body = JSON.stringify(data)) =>
    createScenario(new Request(host + '/api/scenarios', {
      method: 'POST', headers: { origin: host, 'content-type': 'application/json', ...headers }, body
    }));
  const read = (code, host = origin) => readScenario(new Request(host + '/api/scenarios/' + code), { params: { code } });

  assert.equal((await save(example, origin, { origin: 'https://other.invalid' })).status, 403);
  assert.equal((await save({ ...example, candidates: [example.candidates[0], example.candidates[0]] })).status, 400);
  assert.equal((await save({ ...example, transfers: { ...example.transfers, x77: [61, 40] } })).status, 400);
  assert.equal((await save(null, origin, {}, 'x'.repeat(21000))).status, 413);
  assert.equal(storageRequests.length, 0);

  const first = await save({ ...example, privateJunk: 'never stored' });
  assert.equal(first.status, 201);
  const { code } = await first.json();
  assert.match(code, /^[A-Za-z0-9_-]{9}$/);
  assert.equal((await (await save(example)).json()).code, code);
  const restored = await read(code);
  assert.equal(restored.status, 200);
  assert.deepEqual(await restored.json(), example);
  assert.equal(values.size, 1);
  assert.equal((await read(code, 'https://deploy-preview-12--example.netlify.app')).status, 404);
  assert.equal((await read('too-long-or-illegal')).status, 404);

  const changed = structuredClone(example);
  changed.candidates[0].v = 42;
  assert.notEqual((await (await save(changed)).json()).code, code);
  assert.deepEqual(await (await read(code)).json(), example);
});
