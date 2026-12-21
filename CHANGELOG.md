# Changelog

## 2.2.0

First release of the fork. Compatible with 2.1.3.

### Fixed

- Read the device column that ffmpeg 7 added to `-formats`, so `lavfi` and other devices are available again (upstream #1282).
- Emit `error` instead of throwing when the ffmpeg process cannot be started (upstream #1286, #1321).
- Do not report `Output stream closed` when all output had been written (upstream #1199).
- List filters with a dynamic number of streams or more than two streams in `availableFilters()`. Their type can now be `'dynamic'`.
- Read progress lines that start with a log level. Ignore other `key=value` lines.
- `progress.percent` is left out instead of `NaN`, and never negative. Negative timemarks below one hour keep their sign.
- Do not change the options object or screenshot config passed by the caller. Before, reusing a config took screenshots of the next video at the times computed for the first.
- Create nested screenshot folders.
- `ffprobe()` never calls its callback twice when ffprobe cannot be started.
- A failing flvtool run now reports an Error object, not a string.

- Options with spaces around them are split correctly (idea from upstream #914).
- Very small or large times are not passed to ffmpeg in scientific notation (upstream #1131).
- `codecData` details are not split at commas inside parentheses (upstream #799).
- The ffprobe process that is started for progress no longer keeps running after the command has ended.
- Commands without inputs no longer crash when there is a `progress` listener (upstream #897).

### Added

- `ffprobe()` uses the `timeout` and `signal` options (upstream #976, #1288), returns chapters (#1026) and, with `-show_frames`, frames (#1153). It also gets the input format, so progress has a percentage for inputs that need one (idea from #1317).
- `readMetadata: false` command option to not run ffprobe for progress (upstream #930, #1192).
- `withProcessOptions()` and the `processOptions` command option (upstream #1073).
- `command.runAsync([output], [pipeOptions])` and `ffmpeg.ffprobeAsync(file, [options])`.
- `signal` command option (AbortSignal).
- Nested arrays in `complexFilter()` are filter chains (upstream #780).
- TypeScript types.

### Changed

- No runtime dependencies. On Windows, executables are only searched in the PATH, no longer in the current directory first.

### Thanks

Several of these changes were first proposed as pull requests to the original project by Andrewiski, BlackHole1, danielz-mnx, decompi, germingi, ihorboldysh-xtendx, ikariiin, pandominox, relzhong, Semesse, slack2450, srubin, tan-tan-kanarek and tkalliom.
