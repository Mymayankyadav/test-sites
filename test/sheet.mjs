// Puts pictures side by side for looking at them: node test/sheet.mjs out.png a.png b.png ...
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...files] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: files.length * 420, height: 915 } });
await page.setContent('<body style="margin:0;display:flex;gap:8px;background:#f0f">' + files.map((f) => '<img width=412 height=915 style="object-fit:contain;object-position:top" src="data:image/png;base64,' + readFileSync(f).toString('base64') + '">').join(''));
await page.screenshot({ path: out });
await browser.close();
