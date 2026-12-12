import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://localhost:8080';
const OUT = 'probe';
fs.mkdirSync(OUT, { recursive: true });

const roles = {
  admin: { id: 'admin', pw: '123456', re: /\/admin/ },
  formateur: { id: 'formateur', pw: '123456', re: /\/formateur\/dashboard/ },
  participant: { id: '84920', pw: '123456', re: /\/catalogue/ },
};

const pages = {
  admin: [
    ['/admin', 'admin-dashboard'],
    ['/admin/sessions', 'admin-sessions'],
    ['/admin/formations', 'admin-formations'],
    ['/admin/approbations', 'admin-approbations'],
    ['/admin/paiements', 'admin-paiements'],
    ['/admin/documents', 'admin-documents'],
    ['/admin/kpi', 'admin-kpi'],
    ['/admin/evaluations', 'admin-evaluations'],
  ],
  formateur: [
    ['/formateur/dashboard', 'formateur-dashboard'],
    ['/formateur/calendrier', 'formateur-calendrier'],
  ],
  participant: [
    ['/mes-formations', 'participant-mes-formations'],
    ['/participant/calendrier', 'participant-calendrier'],
  ],
};

export async function login(page, id, pw, re) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1200);
    await page.fill('input[name="email"]', id);
    await page.fill('input[name="password"]', pw);
    await page.click('button:has-text("Se connecter")');
    try {
      await page.waitForURL(re, { timeout: 9000 });
      await page.waitForTimeout(500);
      return;
    } catch {
      console.log(`  login retry ${attempt} (${page.url()})`);
    }
  }
  throw new Error(`login failed for ${id}`);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

for (const [role, cfg] of Object.entries(roles)) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await login(page, cfg.id, cfg.pw, cfg.re);
  console.log(role, 'logged →', page.url());
  for (const [route, name] of pages[role]) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log('shot', name);
  }
  if (role === 'participant') {
    await page.goto(`${BASE}/evaluation/4f5767b8-2d04-4808-bd0e-3d6129edee0a`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}/participant-evaluation.png` });
    await page.goto(`${BASE}/mes-formations`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    await page.click('button[title="Assistant steg_form"]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/participant-chatbot.png` });
  }
  await ctx.close();
}

await browser.close();
console.log('done');
