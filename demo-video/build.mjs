import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const ROOT = path.resolve('.');
const RAW = path.join(ROOT, 'raw');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'meta.json'), 'utf8'));
const SPEED = Number(process.env.SPEED || 1);

const run = (args) => execFileSync(ffmpeg, args, { stdio: 'inherit' });

const clips = [];
let totalSec = 0;
for (const m of meta) {
  const src = path.join(RAW, `${m.name}.webm`);
  if (!fs.existsSync(src)) {
    console.log(`!! scène manquante: ${m.name}`);
    continue;
  }
  const lead = 0.35;
  const contentStart = (m.tContent - m.t0) / 1000;
  const contentDur = (m.tEnd - m.tContent) / 1000;

  const segs = [];
  if (m.cutFrom && m.cutTo && m.cutTo > m.cutFrom) {
    const cutFromRel = (m.cutFrom - m.tContent) / 1000;
    const cutToRel = (m.cutTo - m.tContent) / 1000;
    segs.push({ start: Math.max(0, contentStart - lead), dur: cutFromRel + lead });
    segs.push({ start: contentStart + cutToRel, dur: Math.max(0.8, contentDur - cutToRel) });
  } else {
    segs.push({ start: Math.max(0, contentStart - lead), dur: Math.max(1.2, contentDur + lead) });
  }

  const segFiles = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const outDur = s.dur / SPEED;
    const filters = ['scale=1920:1080:flags=lanczos', 'fps=30', `setpts=PTS/${SPEED}`];
    if (i === 0) filters.push('fade=t=in:st=0:d=0.35');
    if (i === segs.length - 1) {
      const fo = Math.max(0.2, Math.min(0.45, outDur - 0.6));
      filters.push(`fade=t=out:st=${(outDur - fo - 0.05).toFixed(2)}:d=${fo}`);
    }
    filters.push('format=yuv420p');
    const sf = path.join(OUT, `${m.name}${segs.length > 1 ? `-p${i + 1}` : ''}.mp4`);
    run([
      '-y',
      '-ss', s.start.toFixed(3),
      '-t', s.dur.toFixed(3),
      '-i', src,
      '-vf', filters.join(','),
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '19',
      '-profile:v', 'high',
      '-level', '4.1',
      '-movflags', '+faststart',
      '-an',
      sf,
    ]);
    segFiles.push(sf);
    totalSec += outDur;
  }

  const outDur = segs.reduce((a, s) => a + s.dur / SPEED, 0);
  console.log(`\n▶ ${m.name}  durée=${outDur.toFixed(2)}s${segs.length > 1 ? ' (avec coupe attente IA)' : ''}${m.error ? ' (erreur scène)' : ''}`);

  let dst = segFiles[0];
  if (segFiles.length > 1) {
    dst = path.join(OUT, `${m.name}.mp4`);
    const segList = path.join(OUT, `${m.name}-seg.txt`);
    fs.writeFileSync(segList, segFiles.map((c) => `file '${c.replace(/\\/g, '/')}'`).join('\n'));
    run(['-y', '-f', 'concat', '-safe', '0', '-i', segList, '-c', 'copy', dst]);
  }
  clips.push(dst);
}

const list = path.join(OUT, 'concat.txt');
fs.writeFileSync(list, clips.map((c) => `file '${c.replace(/\\/g, '/')}'`).join('\n'));

const final = path.resolve(ROOT, '..', 'demo_steg_form_4min.mp4');
console.log('\n▶ assemblage final…');
run([
  '-y',
  '-f', 'concat',
  '-safe', '0',
  '-i', list,
  '-f', 'lavfi',
  '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
  '-shortest',
  '-c:v', 'copy',
  '-c:a', 'aac',
  '-b:a', '128k',
  '-movflags', '+faststart',
  final,
]);

const total = totalSec;
console.log(`\n✓ ${final}  (vitesse ×${SPEED})`);
console.log(`Durée ≈ ${String(Math.floor(total / 60)).padStart(2, '0')}:${String(Math.round(total % 60)).padStart(2, '0')}`);
