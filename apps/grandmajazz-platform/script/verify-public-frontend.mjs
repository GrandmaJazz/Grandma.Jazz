import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

/** Poll public delivery only; never upload, restart, migrate or deploy. */
export async function verifyPublicFrontend({ origin = 'https://www.grandmajazz.com', entry, release, attempts = 8, delayMs = 2000, timeoutMs = 15000 }, {
  fetcher = fetch,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
  report = message => console.log(message),
} = {}) {
  if (!/^\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(entry || '')) throw new Error('Expected exactly one built platform entry');
  if (!/^[a-f0-9]{40}$/.test(release || '')) throw new Error('Expected an exact release commit');
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 12 || delayMs < 0 || delayMs > 5000 || timeoutMs < 1 || timeoutMs > 20000) throw new Error('Invalid verification bounds');
  const base = new URL(origin);
  if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash) throw new Error('Expected a public HTTPS origin');
  const entryPattern = new RegExp(`(?:src|href)=["']${entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\?[^"']*)?["']`);
  const get = async path => {
    const response = await fetcher(new URL(path, base), { signal: AbortSignal.timeout(timeoutMs), headers: { 'Cache-Control': 'no-cache' } });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response;
  };
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      for (const path of ['/api/platform-page/events/', '/garments/']) {
        const url = `${path}?embedded=1&release=${release}`;
        const html = await (await get(url)).text();
        if (!entryPattern.test(html)) {
          const observed = [...new Set(html.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/g) || [])].join(', ') || 'no platform entry';
          throw new Error(`${path}: expected ${entry}, observed ${observed}`);
        }
      }
      for (const path of [entry, '/family-wall/']) {
        const response = await get(path);
        await response.body?.cancel();
      }
      report(`Verified public release ${release}: ${entry} (attempt ${attempt}/${attempts}).`);
      return { release, entry, attempts: attempt };
    } catch (error) {
      lastError = error;
      report(`Public verification ${attempt}/${attempts}: ${error.message}`);
      if (attempt < attempts) await wait(delayMs);
    }
  }
  throw new Error(`Public release verification did not pass; no redeployment attempted. ${lastError?.message}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: { entry: { type: 'string' }, release: { type: 'string' }, origin: { type: 'string' } } });
  try { await verifyPublicFrontend(values); }
  catch (error) { console.error(`::error::${error.message}`); process.exitCode = 1; }
}
