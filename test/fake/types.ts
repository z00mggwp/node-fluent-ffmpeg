// Checked with "npm run test:types"; never run.
import ffmpeg = require('../..');
import { createReadStream, createWriteStream } from 'node:fs';

async function main() {
  const command = ffmpeg('in.avi', { timeout: 10, signal: AbortSignal.timeout(1000) });
  command
    .videoCodec('libx264')
    .size('640x?')
    .audioFilters('volume=0.5', { filter: 'silencedetect', options: { n: '-50dB', d: 5 } })
    .outputOptions(['-crf 20'])
    .outputOptions('-preset', 'fast')
    .complexFilter([[{ filter: 'scale', options: [640, -2] }, 'fps=30'], 'hflip'], 'out')
    .on('progress', (p) => p.percent?.toFixed(1))
    .on('error', (err, stdout, stderr) => console.log(err.message, stdout, stderr))
    .on('codecData', (first, second) => [first.video_details?.length, second?.format])
    .on('end', () => {});
  const { stderr } = await command.runAsync('out.mp4');
  stderr.trim();
  const file = ffmpeg(createReadStream('x')).pipe(createWriteStream('y'), { end: true });
  file.bytesWritten.toFixed();
  ffmpeg().input('a').pipe().read();
  new ffmpeg({ source: 'x' }).screenshots({ count: 2 }).kill('SIGTERM');
  const meta = await ffmpeg.ffprobeAsync('x');
  meta.format.duration?.toFixed();
  ffmpeg.availableFilters((err, filters) => !err && filters.concat.input === 'dynamic');
  const typed: ffmpeg.FfmpegCommand = command.clone();

  // @ts-expect-error sizes are strings
  typed.size(640);
  typed.withProcessOptions({ env: process.env, detached: true });
  // @ts-expect-error unknown method
  typed.nope();
}
main();
