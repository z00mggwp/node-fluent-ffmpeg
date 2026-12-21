'use strict';
// Tests for what this fork fixes and adds. They use a fake ffmpeg: node --test test/fake/fork.test.js
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');
const { test, beforeEach } = require('node:test');
const cp = require('node:child_process');

const spawn = cp.spawn;
/** A process that closes its output and only exits 200 ms later, as ffmpeg can do on a busy machine. */
function lingering() {
  const proc = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(), kill() {} });
  proc.stdout.end('data');
  setTimeout(() => {
    proc.stderr.on('close', () => proc.emit('exit', 0, null));
    proc.stderr.destroy();
  }, 200);
  return proc;
}
const FAKE = path.join(__dirname, 'ffmpeg.js');
let calls = [];
cp.spawn = (cmd, args, options) => {
  if (cmd !== 'fake') return spawn(cmd, args, options);
  calls.push(args);
  if (process.env.FAKE_MODE === 'linger' && args.includes('pipe:1')) return lingering();
  return spawn(process.execPath, [FAKE, ...args], options);
};
const ffmpeg = require(process.env.FF_LIB || '../..');

beforeEach(() => {
  calls = [];
  process.env.FAKE_MODE = 'ok';
  ffmpeg.setFfmpegPath('fake');
  ffmpeg.setFfprobePath('fake');
});
const get = (name) => new Promise((resolve, reject) => ffmpeg[name]((err, data) => (err ? reject(err) : resolve(data))));
/** Resolves with every event until 'end' or 'error'. */
const events = (command, start) =>
  new Promise((resolve) => {
    const seen = { progress: [] };
    command.on('progress', (p) => seen.progress.push(p));
    command.on('end', () => resolve({ ...seen, end: true }));
    command.on('error', (error) => resolve({ ...seen, error }));
    start();
  });
const args = () => calls.find((a) => a.includes('-i') && !a.includes('-show_streams'));

test('reads the device column of ffmpeg 7 formats (#1282)', async () => {
  const f = await get('availableFormats');
  assert.deepEqual([f.lavfi.canDemux, f.lavfi.canMux], [true, false]);
  assert.deepEqual([f.alsa.canDemux, f.alsa.canMux], [true, true]);
  assert.deepEqual([f.mp4.canDemux, f.mp4.canMux, f.matroska.canMux, f['3dostr'].canMux], [true, true, true, false]);
  assert.equal(f.lavfi.description, 'Libavfilter virtual input device');
  assert.equal(f['='], undefined);
});

test('lists filters with many or a dynamic number of streams', async () => {
  const f = await get('availableFilters');
  assert.deepEqual(Object.keys(f), ['overlay', 'concat', 'split', 'amix', 'maskedmerge', 'color', 'newstyle']);
  assert.deepEqual([f.concat.input, f.concat.multipleInputs, f.split.multipleOutputs], ['dynamic', true, true]);
  assert.deepEqual([f.color.input, f.color.output], ['none', 'video']);
});

test('reports an error instead of crashing when ffmpeg cannot be started (#1286)', async () => {
  await get('availableFormats');
  await get('availableEncoders');
  ffmpeg.setFfmpegPath(path.join(os.tmpdir(), 'no-such-ffmpeg'));
  const c = ffmpeg('in.mp4').output('out.mp4');
  const r = await events(c, () => c.run());
  assert.equal(r.error.code, 'ENOENT');
});

test('a stream that closes after all data is written is not an error (#1199)', async () => {
  process.env.FAKE_MODE = 'linger';
  const out = new PassThrough();
  let text = '';
  out.on('data', (d) => (text += d));
  const c = ffmpeg('in.mp4').format('mp4');
  const r = await events(c, () => c.pipe(out));
  assert.equal(r.error, undefined);
  assert.equal(text, 'data');
});

test('a stream that closes too early still stops ffmpeg', async () => {
  process.env.FAKE_MODE = 'hang';
  const out = new PassThrough();
  const c = ffmpeg('in.mp4');
  c.on('start', () => setTimeout(() => out.destroy(), 100));
  const r = await events(c, () => c.pipe(out));
  assert.match(r.error.message, /Output stream closed/);
});

test('progress: percent is a sane number or missing', async () => {
  const c = ffmpeg('in.mp4').output('out.mp4');
  await new Promise((resolve) => c.ffprobe(0, (_, data) => resolve((c._ffprobeData = data))));
  const r = await events(c, () => c.run());
  assert.deepEqual(r.progress.map((p) => p.percent), [undefined, 0, 50]);
});

test('filter chains in complexFilter (#780)', () => {
  const c = ffmpeg('in.mp4').complexFilter([[{ filter: 'scale', options: { w: 640, h: -2 }, inputs: '0:v' }, { filter: 'fps', options: 30, outputs: 'a' }], { filter: 'hflip', inputs: 'a', outputs: 'b' }], 'b');
  assert.deepEqual(c._getArguments().slice(2, 6), ['-filter_complex', '[0:v]scale=w=640:h=-2,fps=30[a];[a]hflip[b]', '-map', '[b]']);
});

test('option objects are not changed and can be reused', async () => {
  const options = { timeout: 30 };
  assert.equal(ffmpeg('a.mp4', options)._inputs[0].source, 'a.mp4');
  assert.deepEqual(options, { timeout: 30 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-'));
  const config = { count: 1, folder: path.join(dir, 'new', 'folder'), filename: 'x.png' };
  const c = ffmpeg('in.mp4');
  await events(c, () => c.screenshots(config));
  assert.deepEqual(Object.keys(config), ['count', 'folder', 'filename']);
  assert.ok(fs.existsSync(config.folder));
  assert.ok(args().includes(50) || args().includes('50'));
  fs.rmSync(dir, { recursive: true });
});

test('runAsync', async () => {
  const r = await ffmpeg('in.mp4').runAsync('out.mp4');
  assert.match(r.stderr, /time=00:00:50/);
  assert.equal(args().at(-1), 'out.mp4');
  process.env.FAKE_MODE = 'fail';
  await assert.rejects(ffmpeg('in.mp4').runAsync('out.mp4'), (err) => {
    assert.equal(err.message, 'ffmpeg exited with code 3: something went wrong\n');
    assert.match(err.stderr, /details/);
    return true;
  });
  await assert.rejects(ffmpeg('in.mp4').runAsync(), /No output specified/);
  await assert.rejects(ffmpeg('in.mp4').format('nope').runAsync('x'), /Output format nope is not available/);
});

test('ffprobeAsync', async () => {
  const data = await ffmpeg.ffprobeAsync('in.mp4', ['-show_chapters']);
  assert.deepEqual([data.streams[0].width, data.streams[0].tags.rotate, data.format.duration], [640, '90', 100]);
  assert.ok(calls[0].includes('-show_chapters'));
});

test('AbortSignal stops a command before and while it runs', async () => {
  process.env.FAKE_MODE = 'hang';
  const running = new AbortController();
  const c = ffmpeg('in.mp4', { signal: running.signal });
  let proc;
  c.on('start', () => {
    proc = c.ffmpegProc;
    setTimeout(() => running.abort(), 50);
  });
  await assert.rejects(c.runAsync('out.mp4'), { name: 'AbortError', code: 'ABORT_ERR' });
  if (proc.exitCode === null && proc.signalCode === null) await new Promise((resolve) => proc.on('exit', resolve));
  calls = [];
  await assert.rejects(ffmpeg('in.mp4', { signal: AbortSignal.abort() }).runAsync('out.mp4'), { name: 'AbortError' });
  assert.equal(calls.length, 0);
});

test('ffprobe: chapters, frames and the input format (#1026, #1153, #1317)', async () => {
  const c = ffmpeg('testsrc').inputFormat('lavfi').inputOptions('-re');
  const data = await new Promise((resolve, reject) => c.ffprobe(['-show_frames'], (e, d) => (e ? reject(e) : resolve(d))));
  assert.deepEqual([data.chapters[0].tags.title, data.frames[0].tags.x], ['Intro', '1']);
  assert.ok(calls[0].join(' ').includes('-f lavfi') && !calls[0].includes('-re'));
  assert.equal('frames' in (await ffmpeg.ffprobeAsync('x')), false);
});

test('ffprobe can time out and be aborted (#976, #1288)', async () => {
  process.env.FAKE_MODE = 'hang';
  const probe = (options) => new Promise((resolve) => ffmpeg('x', options).ffprobe((err) => resolve(err)));
  assert.match((await probe({ timeout: 0.1 })).message, /ffprobe ran into a timeout/);
  assert.equal((await probe({ signal: AbortSignal.timeout(100) })).name, 'AbortError');
  assert.equal((await probe({ signal: AbortSignal.abort() })).name, 'AbortError');
});

test('ffprobe is stopped when the command ends, without hiding unhandled errors', async () => {
  process.env.FAKE_MODE = 'hang';
  const c = ffmpeg('in.mp4', { timeout: 0.5 }).output('out.mp4');
  await events(c, () => c.run());
  const probe = c._metadataProbe;
  if (probe.exitCode === null && probe.signalCode === null) await new Promise((resolve) => probe.on('exit', resolve));
  assert.equal(c.listenerCount('error'), 1); // only the one added by this test
});

test('readMetadata: false does not run ffprobe (#930)', async () => {
  const c = ffmpeg('in.mp4', { readMetadata: false }).output('out.mp4');
  await events(c, () => c.run());
  assert.ok(!calls.some((a) => a.includes('-show_streams')));
});

test('a command without inputs can report progress (#897)', async () => {
  const c = ffmpeg().output('out.mp4');
  assert.equal((await events(c, () => c.run())).end, true);
});

test('process options (#1073)', async () => {
  const c = ffmpeg('in.mp4').withProcessOptions({ env: { ...process.env, FROM_OPTIONS: '1' }, stdio: 'ignore' });
  assert.match((await c.runAsync('out.mp4')).stderr, /env seen/);
});

test('codec details keep commas inside parentheses (#799)', async () => {
  const c = ffmpeg('in.mp4').output('out.mp4');
  let data;
  c.on('codecData', (d) => (data = d));
  await events(c, () => c.run());
  assert.deepEqual(data.video_details, ['h264 (High)', 'yuv420p(tv, bt709)', '640x360']);
});

test('times are never in scientific notation (#1131) and options may have spaces around them (#914)', () => {
  const a = ffmpeg('in.mp4').seekInput(1e-7).seek(2.5).duration(1e-8).outputOptions([' -crf 20 '])._getArguments();
  assert.deepEqual(a, ['-ss', '0.0000001000', '-i', 'in.mp4', '-ss', 2.5, '-t', '0.0000000100', '-crf', '20']);
});

test('every public method has a type', () => {
  const types = fs.readFileSync(path.join(__dirname, '../../index.d.ts'), 'utf8');
  const [commandTypes, staticTypes] = types.split('interface FfmpegStatic');
  const declared = (text, name) => new RegExp(`^ +${name}(<[^>]+>)?\\(`, 'm').test(text);
  const missing = Object.keys(ffmpeg.prototype).filter((k) => !k.startsWith('_') && k !== 'constructor' && !declared(commandTypes, k));
  assert.deepEqual([...missing, ...Object.keys(ffmpeg).filter((k) => k !== 'super_' && !declared(staticTypes, k))], []);
});

test('finds executables in the PATH', async () => {
  const which = require('../../lib/which');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff which '));
  const file = path.join(dir, process.platform === 'win32' ? 'some-tool.EXE' : 'some-tool');
  fs.writeFileSync(file, '', { mode: 0o755 });
  const before = process.env.PATH;
  process.env.PATH = [path.join(dir, 'missing'), dir].join(path.delimiter);
  try {
    assert.equal((await new Promise((resolve, reject) => which('some-tool', (e, p) => (e ? reject(e) : resolve(p))))).toLowerCase(), file.toLowerCase());
    await assert.rejects(new Promise((resolve, reject) => which('no-such-tool', (e, p) => (e ? reject(e) : resolve(p)))), /not found/);
  } finally {
    process.env.PATH = before;
    fs.rmSync(dir, { recursive: true });
  }
});
