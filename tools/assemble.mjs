// Joins recorded and rendered shots into the finished film.
//
//   node tools/assemble.mjs <cut.json> [--out renders/trailer.mp4] [--crf 14]
//
// cut.json:
//   { "fps": 60, "size": [2560, 1440],
//     "fadeIn": seconds from black at the start, "fadeOut": seconds to black at the end,
//     "clips": [ { "file": "renders/capture/x.mp4",
//                  "start": seconds into the file (default 0), "end": seconds (default: its end),
//                  "dissolve": seconds of cross-dissolve from the clip before (default 0: a plain cut) }, ... ],
//     "title": { "text": "...", "sub": "...", "last": seconds before the end at which it appears,
//                "tail": seconds of black added after the last clip for the title to stand on (the picture
//                        fades out first; "last" is then not used),
//                "font": path to a font file (optional) } }
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string', default: 'renders/trailer.mp4' }, crf: { type: 'string', default: '14' } },
});
if (positionals.length !== 1) {
  console.error('Usage: node tools/assemble.mjs <cut.json> [--out renders/trailer.mp4] [--crf 14]');
  process.exit(1);
}
const cut = JSON.parse(await readFile(positionals[0], 'utf8'));
const fps = cut.fps || 60, [width, height] = cut.size || [2560, 1440];

// how long each clip plays
const clips = [];
for (const clip of cut.clips) {
  if (!existsSync(clip.file)) throw new Error(`missing: ${clip.file}`);
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip.file]);
  const start = clip.start || 0, end = Math.min(clip.end ?? Infinity, Number(stdout));
  if (!(end > start)) throw new Error(`${clip.file}: nothing between ${start} s and ${end} s`);
  clips.push({ ...clip, start, length: end - start, dissolve: clips.length ? clip.dissolve || 0 : 0 });
}

// Every clip is brought to the same size and rate; plain cuts are joined into runs, and runs are
// cross-dissolved into each other.
const graph = [], inputs = [];
clips.forEach((clip, i) => {
  inputs.push('-i', clip.file);
  graph.push(
    `[${i}:v]trim=start=${clip.start}:duration=${clip.length},setpts=PTS-STARTPTS,fps=${fps},` +
      `scale=${width}:${height}:flags=lanczos,setsar=1,format=yuv420p,settb=AVTB[c${i}]`,
  );
});
const runs = [];
clips.forEach((clip, i) => {
  if (!runs.length || clip.dissolve > 0) runs.push({ parts: [], length: 0, dissolve: clip.dissolve });
  const last = runs[runs.length - 1];
  last.parts.push(`[c${i}]`);
  last.length += clip.length;
});
runs.forEach((r, i) => {
  if (r.parts.length === 1) r.label = r.parts[0];
  else {
    r.label = `[r${i}]`;
    graph.push(`${r.parts.join('')}concat=n=${r.parts.length}:v=1:a=0,settb=AVTB${r.label}`);
  }
});
let film = runs[0].label, total = runs[0].length;
runs.slice(1).forEach((r, i) => {
  const d = Math.min(r.dissolve, r.length, total);
  graph.push(`${film}${r.label}xfade=transition=fade:duration=${d}:offset=${(total - d).toFixed(4)}[x${i}]`);
  film = `[x${i}]`;
  total += r.length - d;
});

const temp = await mkdtemp(join(tmpdir(), 'manhattan-cut-'));
try {
  const finish = [];
  if (cut.fadeIn > 0) finish.push(`fade=t=in:st=0:d=${cut.fadeIn}`);
  if (cut.title?.text) {
    const font = cut.title.font || ['/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/STHeiti Medium.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'].find(existsSync);
    if (!font) throw new Error('no font found for the title; give one as title.font');
    let from = Math.max(0, total - (cut.title.last || 4));
    if (cut.title.tail > 0) {
      finish.push(`fade=t=out:st=${(total - 1).toFixed(4)}:d=1`, `tpad=stop_mode=add:stop_duration=${cut.title.tail}:color=black`);
      from = total + 0.2;
      total += cut.title.tail;
    }
    // the words come up over 0.8 s (and leave with the picture, in the fade to black)
    const alpha = `if(lt(t\\,${from})\\,0\\,min(1\\,(t-${from})/0.8))`;
    const lines = [[cut.title.text, 0.085, 0.4], ...(cut.title.sub ? [[cut.title.sub, 0.026, 0.52]] : [])];
    for (const [k, [words, size, at]] of lines.entries()) {
      const file = join(temp, `title${k}.txt`);
      await writeFile(file, words);
      finish.push(
        `drawtext=fontfile='${font}':textfile='${file}':fontsize=${Math.round(height * size)}:fontcolor=white:` +
          `shadowcolor=black@0.6:shadowx=0:shadowy=${Math.round(height * 0.003)}:x=(w-text_w)/2:y=h*${at}:alpha='${alpha}'`,
      );
    }
  }
  if (cut.fadeOut > 0) finish.push(`fade=t=out:st=${(total - cut.fadeOut).toFixed(4)}:d=${cut.fadeOut}`);
  graph.push(`${film}${finish.length ? finish.join(',') : 'null'}[out]`);

  const args = [
    '-y', '-loglevel', 'error', ...inputs, '-filter_complex', graph.join(';'), '-map', '[out]',
    '-c:v', 'libx264', '-crf', values.crf, '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', values.out,
  ];
  console.log(`${clips.length} clips, ${total.toFixed(2)} s at ${width}x${height}, ${fps} fps -> ${values.out}`);
  const code = await new Promise((done) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('close', done));
  if (code !== 0) throw new Error(`ffmpeg failed (exit code ${code})`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
