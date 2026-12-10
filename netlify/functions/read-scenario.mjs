import { getStore } from '@netlify/blobs';
import { codePattern, json, namespace } from '../lib/short-scenarios.mjs';

export const config = { path: '/api/scenarios/:code', method: 'GET' };

export default async function readScenario(request, context) {
  const code = context.params.code;
  if (typeof code !== 'string' || !codePattern.test(code)) return json({ error: 'missing' }, 404);
  try {
    const store = getStore(namespace(new URL(request.url).hostname), { region: 'eu-central-1' });
    const data = await store.get(code, { type: 'json', consistency: 'strong' });
    return data ? json(data, 200, 'public, max-age=86400, immutable') : json({ error: 'missing' }, 404);
  } catch (error) {
    console.error('Short scenario lookup unavailable:', error.name);
    return json({ error: 'unavailable' }, 503);
  }
}
