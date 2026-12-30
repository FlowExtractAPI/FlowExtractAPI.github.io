// demo-shape.js: turn an actor's raw rows into what a "Try it live" visitor may see. Pure JavaScript, no Worker APIs,
// so the Worker (demo.js) and the operator tool live-demo/fill-sample.mjs use the SAME rules.
//
// cfg (one entry of demo-actors.json):
//   fields: { "<actor output path, dots for nesting>": "<name shown>" }   allow-list: nothing else is shown
//   pseudonymize: shown names whose values are private people (commenters, reviewers) → "Viewer 1", "Viewer 2"…
//                 (label: cfg.pseudonymLabel)
//   dates: shown names turned into YYYY-MM-DD (unix seconds/ms or ISO strings)
// A row with fewer than 2 allow-listed fields (e.g. a summary or notice row) is dropped.
export function shapeRows(cfg, rows, maxRows) {
  const pick = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const people = new Map();
  return rows.slice(0, maxRows).map((p) => {
    const row = {};
    for (const [k, v] of Object.entries(cfg.fields)) {
      let val = pick(p, k);
      if (val === undefined || val === null || val === '') continue;
      if ((cfg.dates || []).includes(v)) { const d = typeof val === 'number' ? new Date(val < 1e12 ? val * 1000 : val) : new Date(val); if (!isNaN(d)) val = d.toISOString().slice(0, 10); }
      if ((cfg.pseudonymize || []).includes(v)) { if (!people.has(val)) people.set(val, `${cfg.pseudonymLabel || 'Person'} ${people.size + 1}`); val = people.get(val); }
      row[v] = val;
    }
    return row;
  }).filter((row) => Object.keys(row).length >= 2);
}
