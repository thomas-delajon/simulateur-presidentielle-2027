import { getStore } from '@netlify/blobs';
import { json, namespace, putScenario, readBoundedJSON, validateScenario } from '../lib/short-scenarios.mjs';

export const config = {
  path: '/api/scenarios',
  method: 'POST',
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

export default async function createScenario(request) {
  const url = new URL(request.url);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  if (request.headers.get('origin') !== url.origin) return json({ error: 'origin' }, 403);
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ error: 'content-type' }, 415);
  }
  let scenario;
  try {
    scenario = validateScenario(await readBoundedJSON(request));
  } catch (error) {
    return json({ error: 'invalid-scenario' }, error instanceof RangeError ? 413 : 400);
  }
  try {
    const store = getStore(namespace(url.hostname), { region: 'eu-central-1' });
    return json({ code: await putScenario(store, scenario) }, 201);
  } catch (error) {
    console.error('Short scenario storage unavailable:', error.name);
    return json({ error: 'unavailable' }, 503);
  }
}
