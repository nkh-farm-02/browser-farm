// One browser job. Payload, state and result are AES-256-GCM encrypted; the key is a repo secret. Nothing sensitive is ever printed or uploaded as an artifact.
const crypto = require('crypto'); const { chromium, firefox, webkit } = require('playwright-core');
const E = process.env; const K = Buffer.from(E.FARM_KEY, 'base64');
const dec = (b64) => { const b = Buffer.from(b64, 'base64'); const d = crypto.createDecipheriv('aes-256-gcm', K, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString(); };
const enc = (t) => { const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', K, iv); const ct = Buffer.concat([c.update(t), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64'); };
const H = { 'x-farm-token': E.FARM_TOKEN };
const job = JSON.parse(dec(E.PAYLOAD)); const t0 = Date.now(); const out = { browser_id: job.id, browser: job.browser, steps: [] };
(async () => {
  let state; const g = await fetch(`${E.HUB_URL}/farm/state/${job.id}`, { headers: H }); if (g.status === 200) { try { state = JSON.parse(dec(Buffer.from(await g.arrayBuffer()).toString())); out.state_restored = true; } catch { out.state_restored = false; out.state_error = 'decrypt failed'; } } else out.state_restored = false;
  const b = job.browser === 'firefox' ? await firefox.launch() : job.browser === 'webkit' ? await webkit.launch() : job.browser === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await chromium.launch();
  out.version = b.version(); const ctx = await b.newContext(state ? { storageState: state } : {}); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  for (const s of (job.steps || []).slice(0, 30)) {
    const r = { op: s.op };
    try {
      if (s.op === 'goto') { if (!/^https?:\/\//i.test(s.url)) throw new Error('bad url'); const x = await p.goto(s.url, { waitUntil: 'domcontentloaded', timeout: 30000 }); r.status = x && x.status(); r.title = await p.title(); }
      else if (s.op === 'fill') await p.fill(s.selector, String(s.value));
      else if (s.op === 'click') await p.click(s.selector);
      else if (s.op === 'press') await p.keyboard.press(s.key);
      else if (s.op === 'wait') await p.waitForTimeout(Math.min(Number(s.ms) || 1000, 10000));
      else if (s.op === 'text') r.text = (await (s.selector ? p.locator(s.selector).first().innerText() : p.evaluate(() => document.body.innerText))).slice(0, 1500);
      else if (s.op === 'shot') r.shot_b64 = (await p.screenshot({ type: 'jpeg', quality: 50 })).toString('base64').slice(0, 150000);
      else throw new Error('unknown op');
    } catch (e) { r.error = String(e.message).slice(0, 160); }
    out.steps.push(r);
  }
  const ns = await ctx.storageState(); await b.close();
  const sites = [...new Set(ns.cookies.map((c) => c.domain.replace(/^\./, '')))].slice(0, 30);
  out.cookies_saved = ns.cookies.length; out.sites = sites; out.total_ms = Date.now() - t0;
  const meta = Buffer.from(JSON.stringify({ engine: job.browser, sites, run: E.RUN_URL })).toString('base64');
  const pu = await fetch(`${E.HUB_URL}/farm/state/${job.id}`, { method: 'PUT', headers: { ...H, 'x-farm-meta': meta }, body: enc(JSON.stringify(ns)) }); out.state_saved = pu.status === 200;
})().catch((e) => { out.error = String(e.message).slice(0, 300); }).finally(async () => {
  await fetch(`${E.HUB_URL}/farm/result/${E.TAG}-${E.IDX}`, { method: 'PUT', headers: H, body: enc(JSON.stringify(out)) }).catch(() => {}); process.exit(0);
});
