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

### Added

- `command.runAsync([output], [pipeOptions])` and `ffmpeg.ffprobeAsync(file, [options])`.
- `signal` command option (AbortSignal).
- Nested arrays in `complexFilter()` are filter chains (upstream #780).
- TypeScript types.

### Changed

- No runtime dependencies. On Windows, executables are only searched in the PATH, no longer in the current directory first.
