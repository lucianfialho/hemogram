import fs from 'fs';
const [corpus, puppeteerPath, mermaidPath] = process.argv.slice(2);
const puppeteer = (await import(puppeteerPath)).default;
const data = JSON.parse(fs.readFileSync(`${corpus}/out.json`));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
let page;
async function fresh() {
  if (page) await page.close().catch(() => {});
  page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', r => r.url().startsWith('data:') || r.url().startsWith('about:') ? r.continue() : r.abort());
  await page.setContent('<meta charset=utf-8><body style="margin:0"><div id=box></div>');
  await page.addScriptTag({ path: mermaidPath });
  await page.evaluate(() => mermaid.initialize({ startOnLoad: false, htmlLabels: false, flowchart: { htmlLabels: false }, maxTextSize: 200000 }));
}
await fresh();
const out = {};
for (const [name, r] of Object.entries(data)) {
  out[name] = {};
  for (const tool of ['mermaid', 'hemo', 'off']) {
    if (tool !== 'mermaid' && !r[tool]) continue;
    const [svgText, geo] = tool === 'mermaid' ? [null, null] : r[tool].split('\n@@GEO\n');
    try {
      out[name][tool] = await Promise.race([page.evaluate(measure, tool, r.src, svgText, geo ?? null),
        new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]);
    } catch (e) { await fresh(); }
  }
}
await browser.close();
fs.writeFileSync(`${corpus}/measures.json`, JSON.stringify(out));

async function measure(tool, src, svgText, geo) {
  const box = document.getElementById('box');
  box.innerHTML = tool === 'mermaid' ? (await mermaid.render('m' + Math.random().toString(36).slice(2), src)).svg : svgText;
  const svg = box.querySelector('svg');
  const vb = svg.viewBox.baseVal;
  svg.style.maxWidth = 'none'; svg.setAttribute('width', vb.width); svg.setAttribute('height', vb.height);
  const o = svg.getBoundingClientRect();
  const rect = el => { const b = el.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; };
  const sample = path => {
    const m = path.getScreenCTM(), len = path.getTotalLength(), pts = [];
    for (let d = 0; d <= len; d += 3) { const p = path.getPointAtLength(d).matrixTransform(m); pts.push([p.x - o.left, p.y - o.top]); }
    return pts;
  };
  let nodes = [], edges = [];
  if (tool === 'mermaid') {
    nodes = [...svg.querySelectorAll('g.node')].map(rect);
    edges = [...svg.querySelectorAll('path.flowchart-link')].map(sample);
  } else if (tool === 'hemo') {
    nodes = [...svg.querySelectorAll('.node')].map(rect);
    // Double circles and subroutine bars are several elements of one box.
    nodes = nodes.filter((a, i) => !nodes.some((b, j) => i !== j && a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1 && (b.w * b.h > a.w * a.h || j < i)));
    edges = [...svg.querySelectorAll('path.edge')].map(sample);
  } else {
    for (const line of geo.split('\n')) {
      const [kind, ...v] = line.split(' '); const n = v.map(Number);
      if (kind === 'N') nodes.push({ x: n[0], y: n[1], w: n[2], h: n[3] });
      if (kind === 'E') {
        const pts = [];
        for (let i = 2; i + 1 < n.length; i += 2) {
          const [ax, ay, bx, by] = [n[i - 2], n[i - 1], n[i], n[i + 1]], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
          for (let s = 0; s <= steps; s++) pts.push([ax + (bx - ax) * s / steps, ay + (by - ay) * s / steps]);
        }
        edges.push(pts);
      }
    }
  }
  const inside = ([x, y], b, m) => x > b.x + m && x < b.x + b.w - m && y > b.y + m && y < b.y + b.h - m;
  let through = 0, overlap = 0, spill = 0;
  for (const e of edges) {
    if (!e.length) continue;
    const ends = [e[0], e[e.length - 1]];
    if (nodes.some(b => !ends.some(p => inside(p, b, -12)) && e.some(p => inside(p, b, 4)))) through++;
  }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 3 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 3) overlap++;
  }
  const texts = [...svg.querySelectorAll('text')];
  for (const t of texts) {
    const r = rect(t); if (!r.w) continue;
    const c = [r.x + r.w / 2, r.y + r.h / 2];
    const home = nodes.find(b => inside(c, b, 0));
    if (home && (r.x < home.x - 2 || r.x + r.w > home.x + home.w + 2)) spill++;
  }
  // Where each labelled box sits along the reading direction, to compare with mermaid.js.
  const head = (src.match(/^\s*(?:graph|flowchart)[ \t]+(TD|TB|BT|LR|RL)/m) || [, 'TD'])[1];
  const places = {};
  for (const b of nodes) {
    const label = texts.filter(t => { const r = rect(t); return inside([r.x + r.w / 2, r.y + r.h / 2], b, 0); }).map(t => t.textContent).join('').replace(/\s+/g, '');
    const at = head === 'LR' || head === 'RL' ? b.x + b.w / 2 : b.y + b.h / 2;
    if (label) places[label] = label in places ? null : (head === 'RL' || head === 'BT' ? -at : at);
  }
  return { places, w: vb.width, h: vb.height, nodes: nodes.length, edges: edges.length, through, overlap, spill,
    text: texts.map(t => t.textContent).join('').replace(/\s+/g, '') };
}
