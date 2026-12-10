import { createHash } from 'node:crypto';

export const bodyLimit = 20000;
export const codePattern = /^[A-Za-z0-9_-]{9}$/;
const idPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,29}$/;
const configurationPattern = /^[A-Za-z0-9_-]{1,120}$/;
const statuses = new Set(['envisaged', 'official', 'declared', 'withdrawn', 'ineligible']);

export function validateScenario(input) {
  if (input?.version !== 1 || typeof input.configurationId !== 'string' ||
      !configurationPattern.test(input.configurationId) || !Array.isArray(input.candidates) ||
      input.candidates.length < 2 || input.candidates.length > 50 ||
      !input.transfers || Array.isArray(input.transfers) || typeof input.transfers !== 'object') {
    throw new TypeError('Invalid scenario');
  }
  const ids = new Set();
  const transfers = Object.create(null);
  const candidates = input.candidates.map(c => {
    if (typeof c?.id !== 'string' || !idPattern.test(c.id) || Object.hasOwn(Object.prototype, c.id) ||
        ids.has(c.id) || typeof c.name !== 'string' || !c.name.trim() || c.name.length > 60 ||
        !statuses.has(c.status) || !Number.isFinite(c.v) || c.v < 0 || c.v > 100) {
      throw new TypeError('Invalid candidate');
    }
    const rates = Object.hasOwn(input.transfers, c.id) ? input.transfers[c.id] : null;
    if (!Array.isArray(rates) || rates.length !== 2 ||
        !rates.every(x => Number.isFinite(x) && x >= 0 && x <= 100) || rates[0] + rates[1] > 100) {
      throw new TypeError('Invalid transfers');
    }
    ids.add(c.id);
    transfers[c.id] = rates;
    return { id: c.id, name: c.name, status: c.status, v: c.v };
  });
  return { version: 1, configurationId: input.configurationId, candidates, transfers };
}

export async function readBoundedJSON(request) {
  if (!request.body || Number(request.headers.get('content-length')) > bodyLimit) {
    throw new RangeError('Body absent or too large');
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        await reader.cancel();
        throw new RangeError('Body too large');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
}

export async function putScenario(store, scenario) {
  const serialized = JSON.stringify(scenario);
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = createHash('sha256').update('scenarios2027/v1:' + attempt + ':').update(serialized)
      .digest('base64url').slice(0, 9);
    const { modified } = await store.set(code, serialized, { onlyIfNew: true });
    if (modified || await store.get(code, { consistency: 'strong' }) === serialized) return code;
  }
  throw new Error('No code available');
}

export function namespace(hostname) {
  if (hostname === 'scenarios2027.fr' || hostname === 'www.scenarios2027.fr') return 'short-scenarios-v1';
  return 'short-scenarios-preview-' + createHash('sha256').update(hostname).digest('hex').slice(0, 16);
}

export const json = (body, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff'
  } });
