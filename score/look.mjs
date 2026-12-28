import fs from 'fs';
const [corpus, pp, ...names] = process.argv.slice(2);
const puppeteer = (await import(pp)).default;
const data = JSON.parse(fs.readFileSync(`${corpus}/out.json`));
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const n of names) {
  const p = await b.newPage(); await p.setJavaScriptEnabled(false); await p.setViewport({ width: 1600, height: 900 });
  await p.setContent(`<body style="margin:0;display:flex;gap:20px;align-items:flex-start">${['hemo','off'].map(t => `<img style="max-width:790px;max-height:890px" src="data:image/svg+xml;base64,${Buffer.from((data[n][t]||'<svg xmlns="http://www.w3.org/2000/svg"/>').split('\n@@GEO')[0]).toString('base64')}">`).join('')}`);
  await p.screenshot({ path: `${corpus}/${n}.png` }); await p.close();
}
await b.close();
