// simplemerge.app edge script. The pages are static files in ../public/simple-merge (shared with
// flowextractapi.com/simple-merge/). This script only maps addresses onto them. No cookies, no logging, no counters.
const SHORT = { '/pricing': '/pricing.html', '/terms': '/terms.html', '/privacy': '/privacy.html', '/refund': '/refund.html' };
const HIDDEN = new Set(['/README.md']);

const notFound = () => new Response(
  '<!DOCTYPE html><meta charset="utf-8"><title>Not found: Simple Merge</title><link rel="stylesheet" href="/styles.css">' +
  '<main class="wrap" style="padding:80px 24px"><h1>Page not found</h1><p><a href="/">Go to the Simple Merge home page</a></p></main>',
  { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Old home of these pages: flowextractapi.com/simple-merge/... (route in wrangler.jsonc). Everything there now
    // lives at the simplemerge.app root, so send visitors and old links across permanently.
    if (url.hostname.endsWith('flowextractapi.com')) {
      const rest = url.pathname.replace(/^\/simple-merge/, '') || '/';
      return Response.redirect('https://simplemerge.app' + rest + url.search, 301);
    }
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    let path = url.pathname.replace(/\/+$/, '') || '/';
    if (SHORT[path]) return Response.redirect(new URL(SHORT[path] + url.search, url).toString(), 301);
    if (path === '/' || path === '/index.html') path = '/index.html';
    // Paddle's default payment link. Served in place (no redirect): Paddle appends ?_ptxn=txn_… to it,
    // and the page reads that from its own address.
    if (path === '/pay') path = '/pay.html';
    if (HIDDEN.has(path)) return notFound();
    const res = await env.ASSETS.fetch(new Request(new URL(path, url), request));
    return res.status === 404 ? notFound() : res;
  },
};
