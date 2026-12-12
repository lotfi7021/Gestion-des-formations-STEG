import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mysql = require('../Gestion-Formation-Back-main/node_modules/mysql2/promise');

const BASE = 'http://localhost:8080';
const API = 'http://localhost:3000';
const ROOT = path.resolve('.');
const RAW = path.join(ROOT, 'raw');
const STATES = path.join(ROOT, 'states');

fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(STATES, { recursive: true });

const LOGO =
  'data:image/jpeg;base64,' +
  fs.readFileSync('../Gestion-Formation-Front-main/public/images/logo.png').toString('base64');

const creds = {
  admin: { id: 'admin', pw: '123456', re: /\/admin$/ },
  formateur: { id: 'formateur', pw: '123456', re: /\/formateur\/dashboard/ },
  participant: { id: '84920', pw: '123456', re: /\/catalogue/ },
};

const wait = (page, ms) => page.waitForTimeout(ms);

/* ---------- curseur virtuel ---------- */
function cursorScript() {
  const ensure = () => {
    if (!document.body || document.getElementById('__cur')) return;
    const c = document.createElement('div');
    c.id = '__cur';
    Object.assign(c.style, {
      position: 'fixed',
      left: Math.round(innerWidth * 0.55) + 'px',
      top: Math.round(innerHeight * 0.55) + 'px',
      width: '17px',
      height: '17px',
      borderRadius: '50%',
      background: '#1d4ed8',
      border: '2.5px solid #ffffff',
      boxShadow: '0 2px 12px rgba(2,12,28,.45), 0 0 0 5px rgba(29,78,216,.22)',
      pointerEvents: 'none',
      zIndex: '2147483647',
      transform: 'translate(-50%,-50%)',
      transition: 'width .1s ease, height .1s ease, background .1s ease, box-shadow .1s ease',
    });
    document.documentElement.appendChild(c);
    addEventListener(
      'mousemove',
      (e) => {
        c.style.left = e.clientX + 'px';
        c.style.top = e.clientY + 'px';
      },
      true,
    );
    addEventListener(
      'mousedown',
      () => {
        c.style.width = '30px';
        c.style.height = '30px';
        c.style.background = '#f59e0b';
        c.style.boxShadow = '0 2px 12px rgba(2,12,28,.45), 0 0 0 12px rgba(245,158,11,.25)';
      },
      true,
    );
    addEventListener(
      'mouseup',
      () => {
        c.style.width = '17px';
        c.style.height = '17px';
        c.style.background = '#1d4ed8';
        c.style.boxShadow = '0 2px 12px rgba(2,12,28,.45), 0 0 0 5px rgba(29,78,216,.22)';
      },
      true,
    );
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
}

/* ---------- lower-third ---------- */
async function label(page, title, sub) {
  await page.evaluate(
    ({ title, sub }) => {
      document.getElementById('__lb')?.remove();
      document.getElementById('__lbs')?.remove();
      const st = document.createElement('style');
      st.id = '__lbs';
      st.textContent = `
        #__lb{position:fixed;left:46px;bottom:42px;z-index:2147483646;padding:16px 26px 14px;
          background:rgba(7,19,36,.93);border-left:4px solid #2f6fed;border-radius:12px;color:#fff;
          font-family:"Segoe UI",system-ui,sans-serif;box-shadow:0 18px 44px rgba(2,12,28,.38);
          backdrop-filter:blur(8px);opacity:0;transform:translateY(18px);
          animation:__lbin .6s cubic-bezier(.2,.8,.2,1) forwards}
        #__lb .__k{font-size:10px;letter-spacing:3.2px;color:#7fb0ff;font-weight:700;margin-bottom:5px}
        #__lb .__t{font-size:21px;font-weight:600;line-height:1.2}
        #__lb .__s{font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#a5bcd9;margin-top:7px}
        @keyframes __lbin{to{opacity:1;transform:translateY(0)}}`;
      const el = document.createElement('div');
      el.id = '__lb';
      el.innerHTML = `<div class="__k">STEG FORM · DÉMONSTRATION</div><div class="__t">${title}</div><div class="__s">${sub}</div>`;
      document.documentElement.append(st, el);
    },
    { title, sub },
  );
}

/* ---------- gestes ---------- */
async function move(page, x, y, steps = 24) {
  await page.mouse.move(x, y, { steps });
}
async function hoverLocator(page, locator, settle = 350) {
  const box = await locator.first().boundingBox();
  if (!box) return;
  await move(page, box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(settle);
}
async function clickLocator(page, locator, settle = 300) {
  const box = await locator.first().boundingBox();
  if (box) {
    await move(page, box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(settle);
  }
  await locator.first().click();
}
async function wheel(page, dy, steps = 14, delay = 55) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps);
    await page.waitForTimeout(delay);
  }
}

/* ---------- login ---------- */
async function uiLogin(page, id, pw, re) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1300);
    await page.fill('input[name="email"]', id);
    await page.fill('input[name="password"]', pw);
    await page.waitForTimeout(350);
    await page.click('button:has-text("Se connecter")');
    try {
      await page.waitForURL(re, { timeout: 10000 });
      await page.waitForTimeout(600);
      return;
    } catch {
      console.log(`   · login retry ${attempt} → ${page.url()}`);
    }
  }
  throw new Error(`Connexion impossible pour ${id}`);
}

/* ---------- scène ---------- */
const META_PATH = path.join(ROOT, 'meta.json');
const ORDER = [
  '01-intro', '02-public', '03-admin-login', '04-dashboard',
  '05-formations', '05b-participants', '05c-formateurs', '06-sessions', '07-approbations',
  '08-paiements', '09-documents', '10-kpi', '10b-evaluations', '10c-copilote',
  '11-formateur', '12-participant', '12b-catalogue', '12c-ai-resume', '12d-ai-question',
  '13-calendrier', '14-evaluation', '15-certificat', '17-outro',
];
const metaMap = new Map();
if (fs.existsSync(META_PATH)) {
  for (const m of JSON.parse(fs.readFileSync(META_PATH, 'utf8'))) metaMap.set(m.name, m);
}
const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));

async function scene(browser, name, role, fn) {
  if (only.length && !only.includes(name)) return;
  const ctxOpts = {
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: RAW, size: { width: 1920, height: 1080 } },
  };
  if (role !== 'guest') ctxOpts.storageState = path.join(STATES, `${role}.json`);

  const ctx = await browser.newContext(ctxOpts);
  await ctx.addInitScript(cursorScript);
  const t0 = Date.now();
  const page = await ctx.newPage();
  const marks = {};
  let tContent = null;
  const mark = () => {
    if (!tContent) tContent = Date.now();
  };
  let error = null;
  try {
    await fn(page, mark, marks);
  } catch (e) {
    error = e.message;
    console.log(`   ! ${name}: ${e.message}`);
  }
  const tEnd = Date.now();
  const video = page.video();
  await ctx.close();
  const src = await video.path();
  const dest = path.join(RAW, `${name}.webm`);
  fs.renameSync(src, dest);
  if (!tContent) tContent = t0 + 400;
  const entry = { name, t0, tContent, tEnd, error };
  if (marks.cutFrom && marks.cutTo && marks.cutTo > marks.cutFrom) {
    entry.cutFrom = marks.cutFrom;
    entry.cutTo = marks.cutTo;
  }
  metaMap.set(name, entry);
  console.log(
    `   ✓ ${name}  contenu ${(((tEnd - tContent) / 1000) | 0)}s${error ? ' (ERREUR)' : ''}`,
  );
}

/* ---------- HTML cartons ---------- */
function introHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;box-sizing:border-box}
  body{height:100vh;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;
    background:radial-gradient(1200px 700px at 75% 15%,#12518f 0%,transparent 55%),
               radial-gradient(900px 600px at 15% 85%,#0a3a6e 0%,transparent 55%),
               linear-gradient(145deg,#061a30,#082a4d 55%,#061a30);color:#fff;
    display:flex;align-items:center;justify-content:center;position:relative}
  .orb{position:absolute;border-radius:50%;filter:blur(2px);opacity:.35;
    background:radial-gradient(circle,#4f9dff,transparent 65%);animation:drift 9s ease-in-out infinite alternate}
  .o1{width:520px;height:520px;left:-140px;top:-180px}
  .o2{width:420px;height:420px;right:-120px;bottom:-160px;animation-delay:-4s}
  @keyframes drift{to{transform:translate(40px,30px) scale(1.08)}}
  .wrap{text-align:center;position:relative;z-index:2;animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
  .logo{width:250px;margin:0 auto 34px;background:#fff;border-radius:18px;padding:18px 26px;
    box-shadow:0 28px 70px rgba(0,0,0,.35);animation:pop 1s .1s cubic-bezier(.2,.8,.2,1) both}
  .logo img{width:100%;display:block}
  .k{font-size:13px;letter-spacing:5px;color:#8fc0ff;font-weight:600;text-transform:uppercase}
  h1{font-size:86px;letter-spacing:-2px;font-weight:800;margin:10px 0 6px;line-height:1}
  h1 span{color:#6fb2ff}
  .sub{font-size:20px;color:#c7d9f0;margin-top:14px}
  .rule{width:180px;height:2px;background:linear-gradient(90deg,transparent,#4f9dff,transparent);margin:34px auto}
  .chips{display:flex;gap:12px;justify-content:center;margin-top:8px}
  .chip{border:1px solid rgba(140,190,255,.35);background:rgba(80,150,255,.12);padding:9px 18px;
    border-radius:999px;font-size:13px;letter-spacing:.6px;color:#dbe9ff}
  .foot{position:absolute;bottom:40px;left:0;right:0;text-align:center;font-size:12px;
    letter-spacing:2px;color:#7f9cbd;text-transform:uppercase}
  @keyframes rise{from{opacity:0;transform:translateY(36px)}to{opacity:1;transform:none}}
  @keyframes pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}
  </style></head><body>
  <div class="orb o1"></div><div class="orb o2"></div>
  <div class="wrap">
    <div class="logo"><img src="${LOGO}"></div>
    <div class="k">Centre de Formation Professionnelle · Bizerte</div>
    <h1>steg<span>_</span>form</h1>
    <div class="sub">Gestion des formations, habilitations et certifications STEG</div>
    <div class="rule"></div>
    <div class="chips"><div class="chip">Administrateur</div><div class="chip">Formateur</div><div class="chip">Participant</div></div>
  </div>
  <div class="foot">Démonstration de la plateforme · 2026</div>
  </body></html>`;
}

function outroHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;box-sizing:border-box}
  body{height:100vh;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;
    background:radial-gradient(1100px 650px at 70% 10%,#12518f 0%,transparent 55%),
               linear-gradient(150deg,#061a30,#0a3057 55%,#061a30);color:#fff;
    display:flex;align-items:center;justify-content:center;position:relative}
  .wrap{text-align:center;animation:rise .8s cubic-bezier(.2,.8,.2,1) both}
  .logo{width:190px;margin:0 auto 30px;background:#fff;border-radius:14px;padding:14px 20px;box-shadow:0 24px 60px rgba(0,0,0,.35)}
  .logo img{width:100%;display:block}
  h1{font-size:96px;font-weight:800;letter-spacing:-2px;line-height:1;margin-bottom:18px}
  p{font-size:23px;color:#c7d9f0;line-height:1.5}
  .small{font-size:13px;letter-spacing:3px;color:#7f9cbd;text-transform:uppercase;margin-top:34px}
  @keyframes rise{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
  </style></head><body><div class="wrap">
  <div class="logo"><img src="${LOGO}"></div>
  <h1>Merci.</h1>
  <p>steg_form — une seule plateforme pour toute votre<br>ingénierie de formation.</p>
  <div class="small">STEG · Direction de la Formation · CFP Bizerte</div>
  </div></body></html>`;
}

/* ---------- main ---------- */
const browser = await chromium.launch({ channel: 'chrome', headless: true });

/* reset des données rejouables */
{
  const c = await mysql.createConnection({
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'gestion_formations',
  });
  await c.query("DELETE FROM evaluations WHERE participantId='d80ed8cc-0def-4c08-b6d0-8adff95e5c7a'");
  const [cert] = await c.query(
    "SELECT certificatUrl FROM certificates WHERE userId='d80ed8cc-0def-4c08-b6d0-8adff95e5c7a' LIMIT 1",
  );
  const certUrl = cert[0]?.certificatUrl || '';
  await c.end();
  fs.writeFileSync(path.join(ROOT, 'config.json'), JSON.stringify({ certUrl }, null, 2));
}

/* états de connexion */
for (const [role, cfg] of Object.entries(creds)) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await uiLogin(page, cfg.id, cfg.pw, cfg.re);
  await ctx.storageState({ path: path.join(STATES, `${role}.json`) });
  await ctx.close();
  console.log(`état ${role} prêt`);
}

/* préchauffage des routes (compilation Vite + caches requêtes) */
for (const [role, routes] of Object.entries({
  admin: ['/admin', '/admin/formations', '/admin/sessions', '/admin/approbations', '/admin/paiements', '/admin/documents', '/admin/kpi', '/admin/participants', '/admin/evaluations', '/admin/planning-copilot', '/connexion'],
  formateur: ['/formateur/dashboard', '/formateur/calendrier', '/connexion'],
  participant: ['/mes-formations', '/participant/calendrier', '/catalogue', '/formations/02bdd5c0-07a9-4d91-b43f-8211e941a9ff', '/connexion'],
})) {
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    storageState: path.join(STATES, `${role}.json`),
  });
  const page = await ctx.newPage();
  for (const r of routes) {
    await page.goto(`${BASE}${r}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
  }
  await ctx.close();
}
console.log('routes préchauffées');

await scene(browser, '01-intro', 'guest', async (page, mark) => {
  await page.setContent(introHtml(), { waitUntil: 'load' });
  mark();
  await wait(page, 6800);
});

await scene(browser, '02-public', 'guest', async (page, mark) => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await wait(page, 2400);
  await mark(), await label(page, 'Plateforme publique', 'Catalogue, sessions et inscription');
  await move(page, 1250, 620, 1);
  await wait(page, 1400);
  await wheel(page, 500, 12, 70);
  await wait(page, 1600);
  await wheel(page, 480, 12, 65);
  await wait(page, 1400);
  const nav = page.getByRole('link', { name: 'Formations', exact: true }).first();
  await clickLocator(page, nav, 400);
  await page.waitForURL(/\/connexion/, { timeout: 8000 }).catch(() => {});
  await wait(page, 1600);
});

await scene(browser, '03-admin-login', 'guest', async (page, mark) => {
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1500);
  await mark(), await label(page, 'Espace Administrateur', 'Connexion sécurisée · JWT');
  await clickLocator(page, page.locator('input[name="email"]'), 300);
  await page.locator('input[name="email"]').pressSequentially('admin', { delay: 110 });
  await wait(page, 300);
  await clickLocator(page, page.locator('input[name="password"]'), 250);
  await page.locator('input[name="password"]').pressSequentially('123456', { delay: 110 });
  await wait(page, 500);
  await clickLocator(page, page.getByRole('button', { name: 'Se connecter' }), 350);
  await page.waitForURL(/\/admin$/, { timeout: 12000 });
  await wait(page, 1900);
});

await scene(browser, '04-dashboard', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1700);
  await mark(), await label(page, 'Espace Administrateur', 'Tableau de bord du CFP Bizerte');
  await move(page, 1100, 700, 1);
  await wait(page, 700);
  const kpis = page.locator('main >> text=SESSIONS CE MOIS').first();
  await hoverLocator(page, kpis, 1000);
  await wheel(page, 330, 10, 60);
  await wait(page, 1100);
  await move(page, 1150, 760, 20);
  await wait(page, 1200);
  await wheel(page, 420, 14, 60);
  await wait(page, 1200);
  await move(page, 1400, 700, 20);
  await wait(page, 1500);
  await wheel(page, 380, 12, 60);
  await wait(page, 1600);
});

await scene(browser, '05-formations', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/formations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1500);
  await mark(), await label(page, 'Gestion pédagogique', 'Catalogue des formations');
  await move(page, 1200, 640, 1);
  await wait(page, 900);
  const row = page.getByText('Maintenance des postes HTA/BT').first();
  await hoverLocator(page, row, 900);
  const add = page.getByRole('button', { name: 'Nouvelle formation' }).first();
  await hoverLocator(page, add, 700);
  await clickLocator(page, add, 200);
  await wait(page, 1100);
  const titleInput = page.locator('input[name="titre"], input#titre, input[placeholder*="titre" i]').first();
  await hoverLocator(page, titleInput, 700).catch(() => {});
  await wait(page, 900);
  const fields = page.locator('form input, form select, form textarea');
  const n = Math.min(await fields.count(), 4);
  for (let i = 1; i < n; i++) await hoverLocator(page, fields.nth(i), 500);
  await wait(page, 900);
  await page.keyboard.press('Escape');
  await wait(page, 1000);
});

await scene(browser, '05b-participants', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/participants`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1700);
  await mark(), await label(page, 'Gestion des apprenants', 'Comptes participants et habilitations');
  await move(page, 1100, 620, 1);
  await wait(page, 900);
  const p1 = page.getByText('Sami Ben Amor').first();
  await hoverLocator(page, p1, 1100);
  const p2 = page.getByText('Inès Gharbi').first();
  await hoverLocator(page, p2, 1100);
  const exp = page.getByRole('button', { name: 'Exporter' }).first();
  await hoverLocator(page, exp, 1400);
  await wheel(page, 340, 11, 60);
  await wait(page, 1800);
});

await scene(browser, '05c-formateurs', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/formateurs`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1800);
  await mark(), await label(page, 'Gestion des formateurs', 'Équipe pédagogique et affectations');
  await move(page, 1100, 620, 1);
  await wait(page, 900);
  const f1 = page.getByText('Mohamed Trabelsi').first();
  await hoverLocator(page, f1, 1200);
  const f2 = page.getByText('Karim Bouazizi').first();
  await hoverLocator(page, f2, 1200);
  const add = page.getByRole('button', { name: 'Ajouter un formateur' }).first();
  await hoverLocator(page, add, 1300);
  await wheel(page, 260, 9, 60);
  await wait(page, 1700);
});

await scene(browser, '06-sessions', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/sessions`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1600);
  await mark(), await label(page, 'Gestion pédagogique', 'Sessions, formateurs et convocations');
  await move(page, 1100, 660, 1);
  await wait(page, 900);
  const s1 = page.getByText('BC/CBR - Consignation et Rétablissement').first();
  await hoverLocator(page, s1, 1000);
  const actions = page.locator('tbody tr').first().locator('button');
  const bn = await actions.count();
  for (let i = 0; i < Math.min(bn, 4); i++) await hoverLocator(page, actions.nth(i), 500);
  await wait(page, 900);
  const s2 = page.getByText('Hygiène et Sécurité au Travail (HSE)').first();
  await hoverLocator(page, s2, 1000);
  await wheel(page, 220, 8, 60);
  await wait(page, 1500);
});

await scene(browser, '07-approbations', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/approbations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1400);
  await mark(), await label(page, 'Gouvernance', "Validation des demandes d'accès");
  await move(page, 1100, 640, 1);
  await wait(page, 900);
  const row = page.getByText('mounir.jelassi@steg.tn').first();
  await hoverLocator(page, row, 900);
  const approve = page.getByRole('button', { name: 'Approuver' }).first();
  await hoverLocator(page, approve, 1900);
  await wait(page, 1200);
});

await scene(browser, '08-paiements', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/paiements`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1500);
  await mark(), await label(page, 'Trésorerie', 'Encaissements et suivi des paiements');
  await move(page, 1100, 640, 1);
  await wait(page, 900);
  const row = page.getByText('ines.gharbi@steg.tn').first();
  await hoverLocator(page, row, 800);
  const pay = page.getByRole('button', { name: 'Paiement reçu' }).first();
  await hoverLocator(page, pay, 1800);
  await wait(page, 900);
  await wheel(page, 420, 14, 60);
  await wait(page, 1500);
});

await scene(browser, '09-documents', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/documents`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1400);
  await mark(), await label(page, 'Conformité', 'Documents signés et signature électronique');
  await move(page, 1100, 640, 1);
  await wait(page, 700);
  const doc = page.getByText('Convention de formation', { exact: false }).first();
  await hoverLocator(page, doc, 800);
  const sign = page.getByRole('button', { name: 'Signer électroniquement' }).first();
  await clickLocator(page, sign, 300);
  await wait(page, 900);
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  if (box) {
    await move(page, box.x + 60, box.y + box.height * 0.6, 12);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) {
      const x = box.x + 60 + (box.width - 150) * (i / 20);
      const y = box.y + box.height * (0.62 - 0.22 * Math.sin((i / 20) * Math.PI * 2));
      await page.mouse.move(x, y, { steps: 4 });
      await page.waitForTimeout(22);
    }
    await page.mouse.up();
    await wait(page, 900);
  }
  await page.keyboard.press('Escape');
  await wait(page, 700);
  const generate = page.getByRole('button', { name: 'Générer un document' }).first();
  await clickLocator(page, generate, 250);
  await wait(page, 1100);
  await page.keyboard.press('Escape');
  await wait(page, 700);
});

await scene(browser, '10-kpi', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/kpi`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1600);
  await mark(), await label(page, 'Pilotage', 'KPI Formations — audit IT-CFP');
  await move(page, 1150, 640, 1);
  await wait(page, 900);
  await wheel(page, 420, 14, 60);
  await wait(page, 1300);
  const exp = page.getByRole('button', { name: 'Exporter Excel' }).first();
  await hoverLocator(page, exp, 1600);
  await wait(page, 1200);
});

await scene(browser, '10b-evaluations', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/evaluations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1700);
  await mark(), await label(page, 'Qualité & satisfaction', 'Résultats des évaluations par session');
  await move(page, 1100, 620, 1);
  await wait(page, 900);
  const title = page.getByText('Suivi des évaluations & satisfaction').first();
  await hoverLocator(page, title, 1300).catch(() => {});
  const card = page.getByText('RECOMMANDE LA FORMATION').first();
  await hoverLocator(page, card, 1800).catch(() => {});
  await wheel(page, 400, 12, 60);
  await wait(page, 1800);
});

await scene(browser, '10c-copilote', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin/planning-copilot`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1900);
  await mark(), await label(page, 'Copilote IA de planification', 'Formateur, créneau et programme argumentés');
  await move(page, 500, 500, 1);
  await wait(page, 900);
  await clickLocator(page, page.getByRole('combobox').first(), 350);
  await wait(page, 700);
  await clickLocator(page, page.getByRole('option', { name: /Hygiène et Sécurité/ }).first(), 300);
  await wait(page, 800);
  const dates = page.locator('input[type="date"]');
  await clickLocator(page, dates.nth(0), 150);
  await dates.nth(0).fill('2027-01-11');
  await clickLocator(page, dates.nth(1), 150);
  await dates.nth(1).fill('2027-01-22');
  await wait(page, 800);
  const duree = page.getByPlaceholder('Auto (durée de la formation)');
  await clickLocator(page, duree, 200);
  await duree.pressSequentially('1', { delay: 120 });
  await wait(page, 700);
  const submit = page.getByRole('button', { name: 'Proposer un planning' });
  await hoverLocator(page, submit, 800);
  await clickLocator(page, submit, 250);
  const title = page.getByText('Proposition du copilote').first();
  await title.waitFor({ timeout: 40000 }).catch(() => {});
  await wait(page, 1500);
  await title.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 900);
  const badge = page.getByText("Générée par l'IA").first();
  await hoverLocator(page, badge, 1200).catch(() => {});
  await wheel(page, 420, 12, 65);
  await wait(page, 1500);
  const sources = page.getByText('Sources', { exact: false }).first();
  await sources.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 1400);
  await wheel(page, 260, 8, 60);
  await wait(page, 1600);
});

await scene(browser, '11-formateur', 'admin', async (page, mark) => {
  await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1200);
  await mark(), await label(page, 'Espace Formateur', 'Sessions, calendrier et participants');
  const logout = page.locator('aside').getByText('Déconnexion', { exact: true }).first();
  await clickLocator(page, logout, 300);
  await wait(page, 1000);
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1100);
  await clickLocator(page, page.locator('input[name="email"]'), 250);
  await page.locator('input[name="email"]').pressSequentially('formateur', { delay: 95 });
  await clickLocator(page, page.locator('input[name="password"]'), 200);
  await page.locator('input[name="password"]').pressSequentially('123456', { delay: 95 });
  await wait(page, 450);
  await clickLocator(page, page.getByRole('button', { name: 'Se connecter' }), 300);
  await page.waitForURL(/\/formateur\/dashboard/, { timeout: 12000 });
  await wait(page, 1400);
  await move(page, 1000, 420, 1);
  await wait(page, 700);
  const card = page.getByText('BC/CBR - Consignation et Rétablissement').first();
  await hoverLocator(page, card, 800);
  await wheel(page, 300, 10, 60);
  await wait(page, 800);
  const cal = page.getByRole('link', { name: 'Calendrier' }).first();
  await clickLocator(page, cal, 300);
  await page.waitForURL(/\/formateur\/calendrier/, { timeout: 8000 }).catch(() => {});
  await wait(page, 1300);
  await move(page, 1100, 620, 1);
  await wait(page, 700);
  const next = page.getByRole('button', { name: /Détails de la session/ }).first();
  await hoverLocator(page, next, 1000).catch(() => {});
  await wait(page, 900);
});

await scene(browser, '12-participant', 'formateur', async (page, mark) => {
  await page.goto(`${BASE}/formateur/dashboard`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1200);
  await mark(), await label(page, 'Espace Participant', 'Profil, parcours et certificats');
  const avatar = page.locator('header button.overflow-hidden').first();
  await clickLocator(page, avatar, 300);
  await wait(page, 700);
  const out = page.getByRole('menuitem', { name: /Déconnexion/ }).first();
  await clickLocator(page, out, 250);
  await wait(page, 1000);
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1100);
  await clickLocator(page, page.locator('input[name="email"]'), 250);
  await page.locator('input[name="email"]').pressSequentially('84920', { delay: 110 });
  await clickLocator(page, page.locator('input[name="password"]'), 200);
  await page.locator('input[name="password"]').pressSequentially('123456', { delay: 95 });
  await wait(page, 450);
  await clickLocator(page, page.getByRole('button', { name: 'Se connecter' }), 300);
  await page.waitForURL(/\/catalogue/, { timeout: 12000 });
  await wait(page, 1200);
  const space = page.getByRole('link', { name: 'Mon espace' }).first();
  await clickLocator(page, space, 300);
  await page.waitForURL(/\/mes-formations/, { timeout: 8000 }).catch(() => {});
  await wait(page, 1300);
  await move(page, 1000, 480, 1);
  await wait(page, 700);
  const stats = page.getByText('FORMATIONS SUIVIES').first();
  await hoverLocator(page, stats, 700);
  await wheel(page, 300, 10, 60);
  await wait(page, 900);
  const cert = page.getByRole('link', { name: /Certificat/ }).first();
  await hoverLocator(page, cert, 1000).catch(() => {});
  await wait(page, 800);
});

await scene(browser, '12b-catalogue', 'participant', async (page, mark) => {
  await page.goto(`${BASE}/catalogue`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1800);
  await mark(), await label(page, 'Espace Participant', 'Catalogue : recherche et filtres');
  await move(page, 1100, 620, 1);
  await wait(page, 900);
  const search = page.getByPlaceholder(/Rechercher une formation/).first();
  await clickLocator(page, search, 250);
  await search.pressSequentially('sécurité', { delay: 110 });
  await wait(page, 700);
  await clickLocator(page, page.getByRole('button', { name: 'Rechercher' }).first(), 250);
  await wait(page, 2200);
  await wheel(page, 380, 11, 60);
  await wait(page, 1500);
});

const FORMATION_URL = `${BASE}/formations/02bdd5c0-07a9-4d91-b43f-8211e941a9ff`;

await scene(browser, '12c-ai-resume', 'participant', async (page, mark, marks) => {
  await page.goto(FORMATION_URL, { waitUntil: 'domcontentloaded' });
  await wait(page, 2400);
  await mark(), await label(page, 'Assistant IA de la formation', 'Résumé généré depuis les supports de cours');
  const head = page.getByText('Assistant IA de la formation').first();
  await head.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 700);
  await clickLocator(page, head, 400);
  await wait(page, 900);
  const gen = page.getByRole('button', { name: 'Générer le résumé' }).first();
  await hoverLocator(page, gen, 800);
  const tClick = Date.now();
  await clickLocator(page, gen, 200);
  await page.getByRole('button', { name: 'Régénérer' }).first().waitFor({ timeout: 200000 }).catch(() => {});
  marks.cutFrom = tClick;
  marks.cutTo = Date.now();
  await wait(page, 500);
  const first = page.getByText(/Objectifs pédagogiques/).first();
  await first.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 700);
  await move(page, 1250, 620, 18);
  await wait(page, 4200);
  await wheel(page, 240, 8, 60);
  await wait(page, 2600);
});

await scene(browser, '12d-ai-question', 'participant', async (page, mark, marks) => {
  await page.goto(FORMATION_URL, { waitUntil: 'domcontentloaded' });
  await wait(page, 2400);
  await mark(), await label(page, 'Assistant IA · Questions & réponses', 'Réponses sourcées dans les documents');
  const head = page.getByText('Assistant IA de la formation').first();
  await head.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 700);
  await clickLocator(page, head, 400);
  await wait(page, 800);
  await clickLocator(page, page.getByRole('button', { name: 'Poser une question' }).first(), 350);
  await wait(page, 800);
  const input = page.getByPlaceholder('Posez une question sur la formation…').first();
  await clickLocator(page, input, 250);
  await input.pressSequentially('Quels sont les objectifs de cette formation ?', { delay: 65 });
  await wait(page, 500);
  const tClick = Date.now();
  await page.keyboard.press('Enter');
  await page
    .getByText(/Maintenance_Postes_HTA_BT\.pdf/)
    .last()
    .waitFor({ timeout: 150000 })
    .catch(() => {});
  marks.cutFrom = tClick;
  marks.cutTo = Date.now();
  await wait(page, 600);
  await move(page, 1250, 500, 14);
  await wait(page, 4200);
  await wheel(page, 200, 8, 60);
  await wait(page, 2200);
});

await scene(browser, '13-calendrier', 'participant', async (page, mark) => {
  await page.goto(`${BASE}/mes-formations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1500);
  await mark(), await label(page, 'Espace Participant', 'Calendrier personnel des sessions');
  const btn = page.getByRole('link', { name: /Voir mon calendrier/ }).first();
  await clickLocator(page, btn, 300);
  await page.waitForURL(/\/participant\/calendrier/, { timeout: 8000 }).catch(() => {});
  await wait(page, 1800);
  await move(page, 760, 700, 1);
  await wait(page, 900);
  const day = page.getByRole('button', { name: /15 décembre/ }).first();
  await day.scrollIntoViewIfNeeded().catch(() => {});
  await clickLocator(page, day, 300);
  await wait(page, 1700);
  await move(page, 1400, 560, 26);
  await wait(page, 2100);
});

await scene(browser, '14-evaluation', 'participant', async (page, mark) => {
  await page.goto(`${BASE}/mes-formations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1400);
  await mark(), await label(page, 'Espace Participant', 'Évaluation de la formation');
  const card = page.locator('div.group').filter({ hasText: 'Maintenance des postes HTA/BT' }).last();
  const evalBtn = card.getByRole('link', { name: 'Évaluer' }).first();
  await hoverLocator(page, evalBtn, 500);
  await clickLocator(page, evalBtn, 250);
  await page.waitForURL(/\/evaluation\//, { timeout: 8000 }).catch(() => {});
  await wait(page, 1400);
  if (await page.getByText('Déjà évalué').count()) {
    console.log('   ! évaluation déjà remplie');
  }
  const fours = page.getByRole('button', { name: '4', exact: true });
  const total = await fours.count();
  for (let i = 0; i < total; i++) {
    const b = fours.nth(i);
    try {
      await b.scrollIntoViewIfNeeded();
      await clickLocator(page, b, 60);
      await wait(page, 90);
    } catch {}
  }
  await wait(page, 700);
  const send = page.getByRole('button', { name: "Envoyer l'évaluation" }).first();
  await send.scrollIntoViewIfNeeded().catch(() => {});
  await wait(page, 700);
  await hoverLocator(page, send, 600);
  await clickLocator(page, send, 250);
  await wait(page, 2000);
});

await scene(browser, '15-certificat', 'participant', async (page, mark) => {
  const { certUrl } = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
  await page.goto(`${BASE}/mes-formations`, { waitUntil: 'domcontentloaded' });
  await wait(page, 1700);
  await mark(), await label(page, 'Espace Participant', 'Certificat PDF généré automatiquement');
  const card = page.locator('div.group').filter({ hasText: 'Maintenance des postes HTA/BT' }).last();
  const cert = card.getByRole('link', { name: /Certificat/ }).first();
  await hoverLocator(page, cert, 1200).catch(() => {});
  await wait(page, 800);
  if (certUrl) {
    await page.goto(`${API}${certUrl}`, { waitUntil: 'load' });
    await wait(page, 2800);
  }
});

await scene(browser, '17-outro', 'guest', async (page, mark) => {
  await page.setContent(outroHtml(), { waitUntil: 'load' });
  mark();
  await wait(page, 6500);
});

const meta = ORDER.filter((n) => metaMap.has(n)).map((n) => metaMap.get(n));
fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2));
const total = meta.reduce((a, m) => a + (m.tEnd - m.tContent) / 1000, 0);
console.log(`\nTotal contenu ≈ ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')} (${meta.length} scènes)`);
await browser.close();
