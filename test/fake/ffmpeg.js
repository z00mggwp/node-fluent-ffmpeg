'use strict';
// Stands in for ffmpeg and ffprobe, so that process handling can be tested on any machine.
const args = process.argv.slice(2);
const has = (a) => args.includes(a);

const FORMATS = `Formats:
 D.. = Demuxing supported
 .E. = Muxing supported
 ..d = Is a device
 ---
 D   3dostr          3DO STR
  E  mp4             MP4 (MPEG-4 Part 14)
 D   mov,mp4,m4a     QuickTime / MOV
 DE  matroska        Matroska
 D d lavfi           Libavfilter virtual input device
 DEd alsa            ALSA audio output
`;
const ENCODERS = `Encoders:
 V..... = Video
 ------
 V....D libx264              libx264 H.264 / AVC
 A....D aac                  AAC (Advanced Audio Coding)
`;
const FILTERS = `Filters:
  T.. = Timeline support
  .S. = Slice threading
  | = Source or sink filter
 TSC overlay           VV->V      Overlay a video source on top of the input.
 ... concat            N->N       Concatenate audio and video streams.
 ... split             V->N       Pass on the input to N video outputs.
 ..C amix              N->A       Audio mixing.
 TS. maskedmerge       VVV->V     Merge first stream with second stream using third stream as mask.
 ... color             |->V       Provide an uniformly colored input.
 TS newstyle           A->A       Two flag columns.
`;

if (has('-formats')) process.stdout.write(FORMATS);
else if (has('-encoders')) process.stdout.write(ENCODERS);
else if (has('-filters')) process.stdout.write(FILTERS);
else if (has('-show_streams')) {
  if (process.env.FAKE_MODE === 'hang') return void setInterval(() => {}, 1000);
  if (has('-show_frames')) process.stdout.write('[FRAME]\nmedia_type=video\nTAG:x=1\n[/FRAME]\n');
  process.stdout.write('[CHAPTER]\nid=0\nTAG:title=Intro\n[/CHAPTER]\n[STREAM]\nindex=0\ncodec_type=video\nwidth=640\nheight=360\nduration=100.0\nTAG:rotate=90\n[/STREAM]\n[FORMAT]\nfilename=x\nduration=100.0\n[/FORMAT]\n');
} else {
  const mode = process.env.FAKE_MODE || 'ok';
  const progress = (time) => process.stderr.write(`frame=   10 fps= 25 q=1.0 size=     256KiB time=${time} bitrate= 100.0kbits/s speed=1x elapsed=0:00:01.00\r`);
  if (mode === 'hang') {
    setInterval(() => progress('00:00:01.00'), 50);
  } else if (mode === 'fail') {
    process.stderr.write('[mp4 @ 0x1] details\nsomething went wrong\n');
    process.exitCode = 3;
  } else {
    process.stderr.write(`Input #0, mov, from 'x':\n  Stream #0:0: Video: h264 (High), yuv420p(tv, bt709), 640x360\nStream mapping:\n`);
    if (process.env.FROM_OPTIONS) process.stderr.write('env seen\n');
    progress('N/A');
    progress('-00:00:00.02');
    process.stderr.write('[info] ');
    progress('00:00:50.00');
    process.stderr.write('a=1 b=2\n');
    if (has('pipe:1')) process.stdout.write('data');
  }
}
