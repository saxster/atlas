// record(figure, { out = 'videos', size = '1920x1080', fps = 60, silent = false, samples = 1, shutter = 0.5, loop = false })
// Records a chapter's or figure's ?render tour as an MP4: every frame is drawn by seek(i / fps), so the video is the
// same every run, however slow the machine. When samples > 1, averages sub-frames across the shutter window [t - 0.5*shutter/fps, t + 0.5*shutter/fps]
// for temporal motion blur. Frames go straight to ffmpeg (H.264, yuv420p, explicit BT.709 color tags, faststart). Then:
//   <name>.timeline.json  the tour's duration, page or step starts and designed events (score.mjs reads it)
//   <name>.sheet.jpg      a contact sheet, one frame every 3 s, to read the whole video at a glance
//   unless silent, score.mjs (beside this file) scores it: <name>.mp4 gets a code-made soundtrack at −14 LUFS.
// Checks its own output via qaVideo(): frame count, BT.709 color tags, photosensitivity (<= 3 luminance flips/s),
// and optional loop seam continuity. Needs ffmpeg and ffprobe on PATH.
// Returns true when all QA checks pass and the page logged no errors.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve, launch, open } from './render.mjs';

export function qaVideo(file, { expectedFrames, fps = 60, checkSeam = false, loop = false, portrait = false } = {}) {
  const verifySeam = checkSeam || loop;
  const findings = [];
  const counted = +execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file,
  ]).toString().replace(/[^0-9]/g, '');
  if (expectedFrames != null && counted !== expectedFrames) {
    findings.push(`frame count ${counted}, expected ${expectedFrames}`);
  }

  // Explicit BT.709 color tagging check
  const colorRaw = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,color_space,color_primaries,color_transfer',
    '-of', 'json', file,
  ]).toString();
  const stream = JSON.parse(colorRaw).streams?.[0] || {};
  const isPortrait = portrait || (Number(stream.height) > Number(stream.width));
  const csOk = stream.color_space === 'bt709' && stream.color_primaries === 'bt709' && stream.color_transfer === 'bt709';
  if (!csOk) {
    findings.push(`color tags (${stream.color_space}/${stream.color_primaries}/${stream.color_transfer}), expected bt709/bt709/bt709`);
  }

  // Aspect-matched downsampled grayscale frames (180x320 portrait vs 320x180 landscape) for photosensitivity & loop seam
  const W_QA = isPortrait ? 180 : 320, H_QA = isPortrait ? 320 : 180, NPIX = W_QA * H_QA;
  const rawGray = execFileSync('ffmpeg', [
    '-v', 'error', '-i', file, '-vf', `scale=${W_QA}:${H_QA}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-',
  ], { maxBuffer: 128 * 1024 * 1024 });
  const nFrames = Math.floor(rawGray.length / NPIX);
  const means = new Float64Array(nFrames);
  const pairDiffs = new Float64Array(Math.max(0, nFrames - 1));
  for (let f = 0; f < nFrames; f++) {
    const off = f * NPIX;
    let sum = 0;
    for (let p = 0; p < NPIX; p++) sum += rawGray[off + p];
    means[f] = sum / NPIX;
    if (f > 0) {
      const prev = (f - 1) * NPIX;
      let d = 0;
      for (let p = 0; p < NPIX; p++) d += Math.abs(rawGray[off + p] - rawGray[prev + p]);
      pairDiffs[f - 1] = d / NPIX;
    }
  }

  // Photosensitivity check: count large full-frame luminance swings (|Δmean| > 64 on 0..255) within any 1-second window
  let maxFlashesPerSec = 0;
  const winFrames = Math.max(1, Math.round(fps));
  const flips = new Uint8Array(nFrames);
  for (let f = 1; f < nFrames; f++) {
    if (Math.abs(means[f] - means[f - 1]) > 64) flips[f] = 1;
  }
  let curFlips = 0;
  for (let f = 0; f < nFrames; f++) {
    curFlips += flips[f];
    if (f >= winFrames) curFlips -= flips[f - winFrames];
    if (curFlips > maxFlashesPerSec) maxFlashesPerSec = curFlips;
  }
  if (maxFlashesPerSec > 3) {
    findings.push(`photosensitivity: ${maxFlashesPerSec} luminance flashes/s (> 3 Hz limit)`);
  }

  // Loop-seam & duplicate-frame check (when checkSeam / --loop is enabled)
  let seamRatio = 1;
  if (verifySeam && nFrames >= 4) {
    const sorted = Array.from(pairDiffs).sort((a, b) => a - b);
    const typical = sorted[Math.floor(sorted.length * 0.5)] || 0;
    let lastToFirst = 0;
    const lastOff = (nFrames - 1) * NPIX;
    for (let p = 0; p < NPIX; p++) lastToFirst += Math.abs(rawGray[lastOff + p] - rawGray[p]);
    lastToFirst /= NPIX;
    const firstToSecond = pairDiffs[0] || 0;
    const seamPairMax = Math.max(lastToFirst, firstToSecond);
    // 5 neighboring steps near the seam: up to 3 before the end and 2 after the start
    const neighbors = [];
    for (let k = Math.max(0, pairDiffs.length - 3); k < pairDiffs.length; k++) neighbors.push(pairDiffs[k]);
    for (let k = 1; k < Math.min(3, pairDiffs.length); k++) neighbors.push(pairDiffs[k]);
    const neighborMean = neighbors.length ? neighbors.reduce((a, b) => a + b, 0) / neighbors.length : typical;
    const ref = Math.max(neighborMean, typical, 0.5);
    seamRatio = seamPairMax / ref;
    if (seamRatio > 2.0) {
      findings.push(`loop seam jump ratio ${seamRatio.toFixed(2)}x (> 2.0x neighbor step)`);
    }
    if (typical > 1.0 && lastToFirst < 0.2 * typical) {
      findings.push(`loop seam duplicate frame (seam diff ${lastToFirst.toFixed(2)} < 0.2 * typical ${typical.toFixed(2)})`);
    }
  }

  return {
    ok: findings.length === 0,
    counted,
    colorSpace: stream.color_space,
    maxFlashesPerSec,
    seamRatio,
    findings,
  };
}

export const PORTRAIT_SAFE_AREA = Object.freeze({ xMin: 50, xMax: 810, yMin: 130, yMax: 1290, width: 900, height: 1600 });

export function normalizeSrtWithRtlMarks(srtText) {
  const rtlRe = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return String(srtText || '')
    .split(/\r?\n/)
    .map(line => (rtlRe.test(line) && !line.startsWith('\u200F') ? '\u200F' + line : line))
    .join('\n');
}

function hasVideoToolboxEncoder() {
  if (process.platform !== 'darwin') return false;
  try {
    const enc = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return /\bh264_videotoolbox\b/.test(enc);
  } catch {
    return false;
  }
}

export async function record(target, {
  out = 'videos',
  size = null,
  portrait = false,
  fps = 60,
  silent: quiet = false,
  samples = 1,
  shutter = 0.5,
  loop = false,
  jobs = 1,
  srt = null,
  audio = null,
  maxSeconds = null,
} = {}) {
  const resolvedSize = size || (portrait ? '900x1600' : '1920x1080');
  const [W, H] = resolvedSize.split('x').map(Number), FPS = +fps, SAMPLES = Math.max(1, Math.round(+samples || 1)), SHUTTER = +shutter || 0.5;
  const isPortrait = portrait || H > W;
  const JOBS = Math.max(1, Math.min(8, Math.round(+jobs || 1)));
  if (!Number.isFinite(W) || !Number.isFinite(H) || W <= 0 || H <= 0) throw new RangeError(`record: invalid size "${resolvedSize}"`);
  if (!Number.isFinite(FPS) || FPS <= 0) throw new RangeError(`record: invalid fps "${fps}"`);
  const outDir = path.resolve(out); fs.mkdirSync(outDir, { recursive: true });
  const name = target.replace(/^examples\//, '').replaceAll('/', '-');
  const video = path.join(outDir, `${name}.mp4`);
  const tmpVideo = path.join(outDir, `${name}.tmp.mp4`);
  const silent = path.join(outDir, `${name}.silent.mp4`);

  const { server, base } = serve(), browser = await launch();
  let R = null;
  let ff = null;
  let frames = 0;
  let safeAreaWarnings = [];
  const workerPages = [];
  try {
    R = await open(browser, base, target, W, H);
    const effectiveDur = maxSeconds ? Math.min(R.duration, Number(maxSeconds)) : R.duration;
    frames = Math.max(1, Math.round(effectiveDur * FPS));
    const timeline = { target, duration: effectiveDur, fps: FPS, size: [W, H], portrait: isPortrait, starts: R.starts,
      events: await R.page.evaluate(() => window.__atlas.events || []) };
    fs.writeFileSync(path.join(outDir, `${name}.timeline.json`), JSON.stringify(timeline, null, 1));

    if (isPortrait) {
      safeAreaWarnings = await R.page.evaluate((sa) => {
        const out = [];
        document.querySelectorAll('#labels > *, .corner').forEach(el => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) return;
          if (r.left < sa.xMin || r.right > sa.xMax || r.top < sa.yMin || r.bottom > sa.yMax) {
            out.push((el.textContent || el.id || 'label').trim().slice(0, 40));
          }
        });
        return out;
      }, PORTRAIT_SAFE_AREA);
    }

    const useVT = hasVideoToolboxEncoder() && !process.env.ATLAS_NO_VIDEOTOOLBOX;
    const codecArgs = useVT
      ? ['-c:v', 'h264_videotoolbox', '-b:v', isPortrait ? '6M' : '10M', '-pix_fmt', 'yuv420p']
      : ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p'];

    ff = spawn('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-vf', 'format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv',
      ...codecArgs,
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-movflags', '+faststart', silent,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, fail) => {
      ff.on('error', fail);
      ff.on('close', c => c ? fail(new Error('ffmpeg exited ' + c)) : ok());
    });
    const t0 = Date.now();

    if (JOBS > 1 && SAMPLES === 1 && frames >= JOBS * 2) {
      for (let w = 1; w < JOBS; w++) {
        workerPages.push(await open(browser, base, target, W, H));
      }
      const pool = [R, ...workerPages];
      for (let baseIdx = 0; baseIdx < frames; baseIdx += pool.length) {
        const batch = [];
        for (let w = 0; w < pool.length && baseIdx + w < frames; w++) {
          const idx = baseIdx + w;
          const worker = pool[w];
          batch.push(
            worker.seek(idx / FPS).then(() => worker.page.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true }))
          );
        }
        const bufs = await Promise.all(batch);
        for (const buf of bufs) {
          if (!ff.stdin.write(Buffer.from(buf))) await new Promise(r => ff.stdin.once('drain', r));
        }
      }
    } else {
      for (let i = 0; i < frames; i++) {
        const tCenter = i / FPS;
        if (SAMPLES > 1) {
          const subTimes = [];
          for (let s = 0; s < SAMPLES; s++) {
            const u = (s + 0.5) / SAMPLES - 0.5;
            let ts = tCenter + u * (SHUTTER / FPS);
            if (loop) ts = ((ts % effectiveDur) + effectiveDur) % effectiveDur;
            else ts = Math.max(0, Math.min(effectiveDur, ts));
            subTimes.push(ts);
          }
          for (let s = 0; s < subTimes.length; s++) {
            await R.seek(subTimes[s]);
            await R.page.evaluate((idx, total) => {
              const src = document.querySelector('canvas');
              if (!src) return;
              let acc = document.getElementById('__atlas_mblur');
              if (!acc) {
                acc = document.createElement('canvas');
                acc.id = '__atlas_mblur';
                acc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none';
                document.body.appendChild(acc);
              }
              if (idx === 0) {
                acc.style.display = 'none';
                acc.width = src.width; acc.height = src.height;
                const ctx = acc.getContext('2d');
                ctx.clearRect(0, 0, acc.width, acc.height);
              }
              const ctx = acc.getContext('2d');
              ctx.globalAlpha = 1 / (idx + 1);
              ctx.drawImage(src, 0, 0, acc.width, acc.height);
              if (idx === total - 1) {
                const r = src.getBoundingClientRect();
                acc.style.left = r.left + 'px'; acc.style.top = r.top + 'px';
                acc.style.width = r.width + 'px'; acc.style.height = r.height + 'px';
                acc.style.display = 'block';
              }
            }, s, subTimes.length);
          }
        } else {
          await R.seek(tCenter);
        }
        const buf = await R.page.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true });
        if (SAMPLES > 1) await R.page.evaluate(() => { const acc = document.getElementById('__atlas_mblur'); if (acc) acc.style.display = 'none'; });
        if (!ff.stdin.write(Buffer.from(buf))) await new Promise(r => ff.stdin.once('drain', r));
        if (i % (FPS * 5) === 0) process.stdout.write(`\r${target} ${(i / FPS).toFixed(0)}/${effectiveDur.toFixed(0)} s`);
      }
    }
    ff.stdin.end(); await done;
    console.log(`\r${target}: ${frames} frames (${W}x${H}${useVT ? ' vt' : ' x264'}, jobs=${JOBS}) in ${((Date.now() - t0) / 1000).toFixed(0)} s${R.errors.length ? ' ERRORS ' + R.errors.join(' | ') : ''}`);
    if (safeAreaWarnings.length) {
      console.log(`  portrait safe-area advisory (${safeAreaWarnings.length} outside 50..810 x 130..1290): ${safeAreaWarnings.slice(0, 4).join(', ')}`);
    }
  } catch (err) {
    try { ff?.kill?.('SIGKILL'); } catch {}
    throw err;
  } finally {
    for (const w of workerPages) await w.page.close().catch(() => {});
    await browser.close().catch(() => {});
    server.close();
  }

  const qa = qaVideo(silent, { expectedFrames: frames, fps: FPS, checkSeam: loop, portrait: isPortrait });
  console.log(qa.ok ? 'PASS' : 'FAIL', `video QA: ${qa.counted}/${frames} frames, color=${qa.colorSpace}, flashes=${qa.maxFlashesPerSec}/s${loop ? `, seam=${qa.seamRatio.toFixed(2)}x` : ''}${qa.findings.length ? ' (' + qa.findings.join('; ') + ')' : ''}`);

  const stamp = `drawtext=text='t=%{pts\\:flt}s':x=10:y=10:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=4`;
  const effectiveDurForSheet = maxSeconds ? Math.min(R.duration, Number(maxSeconds)) : R.duration;
  const sheetStep = effectiveDurForSheet < 4 ? Math.max(0.4, effectiveDurForSheet / 4) : 3;
  const sheetCount = Math.max(1, Math.min(16, Math.floor(effectiveDurForSheet / sheetStep)));
  const sheetCols = Math.min(4, sheetCount), sheetRows = Math.max(1, Math.ceil(sheetCount / sheetCols));
  const sheetBase = `fps=1/${sheetStep.toFixed(2)},scale=${isPortrait ? '270:-1' : '480:-1'}`, sheetTile = `tile=${sheetCols}x${sheetRows}`;
  try {
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-vf', `${sheetBase},${stamp},${sheetTile}`, '-frames:v', '1', '-q:v', '4', path.join(outDir, `${name}.sheet.jpg`)], { stdio: 'ignore' });
  } catch {
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-vf', `${sheetBase},${sheetTile}`, '-frames:v', '1', '-q:v', '4', path.join(outDir, `${name}.sheet.jpg`)], { stdio: 'ignore' });
  }
  if (R.starts?.length) {
    const beatFrames = [...new Set(R.starts.map(s => Math.min(frames - 1, Math.max(0, Math.round((s + 0.3) * FPS)))))];
    const sel = beatFrames.map(n => `eq(n\\,${n})`).join('+');
    const cols = Math.min(4, beatFrames.length), rows = Math.ceil(beatFrames.length / cols);
    try {
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-vf', `select='${sel}',scale=480:-1,${stamp},tile=${cols}x${rows}`, '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '4', path.join(outDir, `${name}.beats.jpg`)], { stdio: 'ignore' });
    } catch {
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-vf', `select='${sel}',scale=480:-1,tile=${cols}x${rows}`, '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '4', path.join(outDir, `${name}.beats.jpg`)], { stdio: 'ignore' });
    }
  }

  let rtlSrtPath = null;
  if (srt && fs.existsSync(path.resolve(srt))) {
    rtlSrtPath = path.join(outDir, `${name}.rtl.srt`);
    fs.writeFileSync(rtlSrtPath, normalizeSrtWithRtlMarks(fs.readFileSync(path.resolve(srt), 'utf8')));
  }

  if (audio && fs.existsSync(path.resolve(audio))) {
    const muxArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-i', path.resolve(audio)];
    if (rtlSrtPath) muxArgs.push('-i', rtlSrtPath);
    muxArgs.push('-map', '0:v', '-map', '1:a');
    if (rtlSrtPath) muxArgs.push('-map', '2:s', '-c:s', 'mov_text');
    muxArgs.push('-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', tmpVideo);
    execFileSync('ffmpeg', muxArgs, { stdio: 'inherit' });
    fs.renameSync(tmpVideo, video);
    try { fs.unlinkSync(silent); } catch {}
  } else if (quiet) {
    if (rtlSrtPath) {
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', silent, '-i', rtlSrtPath, '-c:v', 'copy', '-c:s', 'mov_text', '-movflags', '+faststart', tmpVideo], { stdio: 'inherit' });
      fs.renameSync(tmpVideo, video);
      try { fs.unlinkSync(silent); } catch {}
    } else {
      fs.renameSync(silent, video);
    }
  } else {
    execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'score.mjs'), path.join(outDir, `${name}.timeline.json`), silent, tmpVideo], { stdio: 'inherit' });
    fs.renameSync(tmpVideo, video);
  }
  console.log('wrote', path.relative(process.cwd(), video));
  return qa.ok && !R.errors.length;
}
