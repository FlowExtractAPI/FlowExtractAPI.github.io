// flight-demo-link.mjs: give the Google Flights live demo a fresh example link (its dates are inside the link and
// expire). The build check (check-content.mjs) fails 14 days before the example's departure date and points here.
//
//   node scripts/flight-demo-link.mjs [daysAhead=150] [tripDays=7] [FROM TO]
//   e.g. node scripts/flight-demo-link.mjs 150 7 JFK CDG
//
// The link's tfs= value is Google's encoded search. Dates (YYYY-MM-DD) and airport codes (3 letters) sit in it as
// fixed-length text, so they are swapped in place and the link stays valid (checked: decode + re-encode is exact).
// Writes the same link to the three places that must agree (check-content enforces it):
//   content/actors/google-flights-scraper.json  liveDemo.sample
//   worker/demo-actors.json                     google-flights.sample
//   ../live-demo/patches/google-flights-scraper.json  sample (direct Cloud Run tests)
// Then: npm run deploy. The Worker ignores a stored answer made for an older link; the cron refills it (04:17/16:17 UTC),
// or at once with: cd ../live-demo && node fill-sample.mjs google-flights-scraper
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [daysAhead = '150', tripDays = '7', from, to] = process.argv.slice(2);
const CONTENT = path.join(ROOT, 'content/actors/google-flights-scraper.json');
const WORKER = path.join(ROOT, 'worker/demo-actors.json');
const PATCH = path.join(ROOT, '..', 'live-demo/patches/google-flights-scraper.json');

const decode = (t) => Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const encode = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function flightDates(link) {
  try { const t = new URL(link).searchParams.get('tfs'); return t ? decode(t).toString('latin1').match(/\d{4}-\d{2}-\d{2}/g) || [] : []; } catch { return []; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const content = JSON.parse(fs.readFileSync(CONTENT, 'utf8'));
  const old = new URL(content.liveDemo.sample);
  let s = decode(old.searchParams.get('tfs')).toString('latin1');
  const dates = s.match(/\d{4}-\d{2}-\d{2}/g) || [];
  if (dates.length < 1) throw new Error('no dates found in the current link');
  const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const depart = day(Number(daysAhead));
  const ret = day(Number(daysAhead) + Number(tripDays));
  s = s.replace(dates[0], depart);
  if (dates[1]) s = s.replace(dates[1], ret);
  if (from && to) {
    const codes = [...new Set((s.match(/\u0012\u0003([A-Z]{3})/g) || []).map((x) => x.slice(2)))];
    if (codes.length !== 2) throw new Error(`expected 2 airport codes in the link, found ${codes.join(',')}`);
    const map = { [codes[0]]: from.toUpperCase(), [codes[1]]: to.toUpperCase() };
    s = s.replace(/\u0012\u0003([A-Z]{3})/g, (m, c) => '\u0012\u0003' + (map[c] || c));
  }
  old.searchParams.set('tfs', encode(Buffer.from(s, 'latin1')));
  const link = old.toString();
  content.liveDemo.sample = link;
  fs.writeFileSync(CONTENT, JSON.stringify(content, null, 2) + '\n');
  const w = JSON.parse(fs.readFileSync(WORKER, 'utf8'));
  w['google-flights'].sample = link;
  fs.writeFileSync(WORKER, JSON.stringify(w, null, 2) + '\n');
  if (fs.existsSync(PATCH)) { const p = JSON.parse(fs.readFileSync(PATCH, 'utf8')); p.sample = link; fs.writeFileSync(PATCH, JSON.stringify(p, null, 2) + '\n'); }
  console.log(`Google Flights demo link: ${flightDates(link).join(' → ')}${from && to ? `, ${from.toUpperCase()} → ${to.toUpperCase()}` : ''}\n${link}`);
}
