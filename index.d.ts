/// <reference types="node" />
import { EventEmitter } from 'node:events';
import { Readable, Writable, PassThrough } from 'node:stream';
import { SpawnOptions } from 'node:child_process';

declare namespace Ffmpeg {
  type Callback<T> = (err: Error | null, data: T) => void;

  interface Logger {
    error(...data: any[]): void;
    warn(...data: any[]): void;
    info(...data: any[]): void;
    debug(...data: any[]): void;
  }

  type ProcessOptions = Omit<SpawnOptions, 'stdio'>;

  interface FfmpegCommandOptions {
    logger?: Logger;
    /** Process niceness, ignored on Windows. */
    niceness?: number;
    /** Alias for `niceness`. */
    priority?: number;
    /** Directory to load presets from. */
    presets?: string;
    /** Alias for `presets`. */
    preset?: string;
    /** Lines of ffmpeg output to keep in memory, 0 for unlimited. Default 100. */
    stdoutLines?: number;
    /** Processing timeout in seconds. */
    timeout?: number;
    source?: string | Readable;
    cwd?: string;
    /** Use false to not run ffprobe for progress; there is no `percent` then. */
    readMetadata?: boolean;
    processOptions?: ProcessOptions;
    /** Stops the command when aborted. */
    signal?: AbortSignal;
  }

  interface FilterSpecification {
    filter: string;
    inputs?: string | string[];
    outputs?: string | string[];
    options?: string | number | Array<string | number> | Record<string, any>;
  }
  type AudioVideoFilter = FilterSpecification;
  type FilterItem = string | FilterSpecification;

  interface Progress {
    frames: number;
    currentFps: number;
    currentKbps: number;
    targetSize: number;
    timemark: string;
    /** Missing when the duration of the input is not known. */
    percent?: number;
  }

  interface CodecData {
    format: string;
    audio: string;
    video: string;
    duration: string;
    audio_details?: string[];
    video_details?: string[];
  }

  interface ScreenshotsConfig {
    count?: number;
    folder?: string;
    filename?: string;
    timemarks?: Array<number | string>;
    timestamps?: Array<number | string>;
    fastSeek?: boolean;
    size?: string;
  }

  interface FfprobeStream {
    index: number;
    codec_name?: string;
    codec_long_name?: string;
    codec_type?: string;
    width?: number;
    height?: number;
    pix_fmt?: string;
    r_frame_rate?: string;
    avg_frame_rate?: string;
    sample_rate?: number;
    channels?: number;
    duration?: number | string;
    bit_rate?: number | string;
    nb_frames?: number | string;
    tags?: Record<string, string>;
    disposition?: Record<string, number>;
    [key: string]: any;
  }

  interface FfprobeFormat {
    filename?: string;
    nb_streams?: number;
    format_name?: string;
    format_long_name?: string;
    start_time?: number | string;
    duration?: number;
    size?: number;
    bit_rate?: number;
    tags?: Record<string, string>;
    [key: string]: any;
  }

  interface FfprobeData {
    streams: FfprobeStream[];
    format: FfprobeFormat;
    chapters: any[];
    /** Only with the '-show_frames' option. */
    frames?: any[];
  }

  type StreamType = 'audio' | 'video' | 'dynamic' | 'none';
  interface Filter {
    description: string;
    input: StreamType;
    multipleInputs: boolean;
    output: StreamType;
    multipleOutputs: boolean;
  }
  interface Codec {
    type: 'audio' | 'video' | 'subtitle';
    description: string;
    canDecode: boolean;
    canEncode: boolean;
    intraFrameOnly?: boolean;
    isLossy?: boolean;
    isLossless?: boolean;
    drawHorizBand?: boolean;
    directRendering?: boolean;
    weirdFrameTruncation?: boolean;
  }
  interface Encoder {
    type: 'audio' | 'video' | 'subtitle';
    description: string;
    frameMT: boolean;
    sliceMT: boolean;
    experimental: boolean;
    drawHorizBand: boolean;
    directRendering: boolean;
  }
  interface Format {
    description: string;
    canDemux: boolean;
    canMux: boolean;
  }
  type Filters = Record<string, Filter>;
  type Codecs = Record<string, Codec>;
  type Encoders = Record<string, Encoder>;
  type Formats = Record<string, Format>;

  interface RunResult {
    stdout: string;
    stderr: string;
  }
  type PresetFunction = (command: FfmpegCommand) => void;
  interface PipeOptions {
    end?: boolean;
  }

  interface FfmpegCommandEvents {
    start: [commandLine: string];
    progress: [progress: Progress];
    stderr: [line: string];
    codecData: [data: CodecData, ...more: CodecData[]];
    filenames: [filenames: string[]];
    error: [err: Error, stdout: string | null, stderr: string | null];
    end: [stdout: string | null, stderr: string | null];
  }
  type EventName = keyof FfmpegCommandEvents;
  type Listener<K extends EventName> = (...args: FfmpegCommandEvents[K]) => void;

  interface FfmpegCommand extends EventEmitter {
    on<K extends EventName>(event: K, listener: Listener<K>): this;
    on(event: string | symbol, listener: (...args: any[]) => void): this;
    once<K extends EventName>(event: K, listener: Listener<K>): this;
    once(event: string | symbol, listener: (...args: any[]) => void): this;
    clone(): FfmpegCommand;

    // Inputs
    input(source: string | Readable): this;
    addInput(source: string | Readable): this;
    mergeAdd(source: string | Readable): this;
    inputFormat(format: string): this;
    withInputFormat(format: string): this;
    fromFormat(format: string): this;
    inputFps(fps: number): this;
    inputFPS(fps: number): this;
    withInputFps(fps: number): this;
    withInputFPS(fps: number): this;
    withFpsInput(fps: number): this;
    withFPSInput(fps: number): this;
    fpsInput(fps: number): this;
    FPSInput(fps: number): this;
    native(): this;
    nativeFramerate(): this;
    withNativeFramerate(): this;
    seekInput(seek: string | number): this;
    setStartTime(seek: string | number): this;
    loop(duration?: string | number): this;

    // Audio
    noAudio(): this;
    withNoAudio(): this;
    audioCodec(codec: string): this;
    withAudioCodec(codec: string): this;
    audioBitrate(bitrate: string | number): this;
    withAudioBitrate(bitrate: string | number): this;
    audioChannels(channels: number): this;
    withAudioChannels(channels: number): this;
    audioFrequency(freq: number): this;
    withAudioFrequency(freq: number): this;
    audioQuality(quality: number): this;
    withAudioQuality(quality: number): this;
    audioFilter(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    audioFilters(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    withAudioFilter(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    withAudioFilters(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;

    // Video
    noVideo(): this;
    withNoVideo(): this;
    videoCodec(codec: string): this;
    withVideoCodec(codec: string): this;
    videoBitrate(bitrate: string | number, constant?: boolean): this;
    withVideoBitrate(bitrate: string | number, constant?: boolean): this;
    videoFilter(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    videoFilters(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    withVideoFilter(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    withVideoFilters(filters: FilterItem | FilterItem[], ...more: FilterItem[]): this;
    fps(fps: number): this;
    FPS(fps: number): this;
    withFps(fps: number): this;
    withFPS(fps: number): this;
    outputFps(fps: number): this;
    outputFPS(fps: number): this;
    withOutputFps(fps: number): this;
    withOutputFPS(fps: number): this;
    withFpsOutput(fps: number): this;
    withFPSOutput(fps: number): this;
    fpsOutput(fps: number): this;
    FPSOutput(fps: number): this;
    frames(frames: number): this;
    withFrames(frames: number): this;
    takeFrames(frames: number): this;

    // Size
    size(size: string): this;
    withSize(size: string): this;
    setSize(size: string): this;
    aspect(aspect: string | number): this;
    aspectRatio(aspect: string | number): this;
    withAspect(aspect: string | number): this;
    withAspectRatio(aspect: string | number): this;
    setAspect(aspect: string | number): this;
    setAspectRatio(aspect: string | number): this;
    keepPixelAspect(): this;
    keepDisplayAspect(): this;
    keepDisplayAspectRatio(): this;
    keepDAR(): this;
    autopad(pad?: boolean | string, color?: string): this;
    autoPad(pad?: boolean | string, color?: string): this;
    autoPadding(pad?: boolean | string, color?: string): this;
    autopadding(pad?: boolean | string, color?: string): this;
    applyAutopadding(pad?: boolean | string, color?: string): this;
    applyAutoPadding(pad?: boolean | string, color?: string): this;
    applyAutopad(pad?: boolean | string, color?: string): this;
    applyAutoPad(pad?: boolean | string, color?: string): this;
    withAutopadding(pad?: boolean | string, color?: string): this;
    withAutoPadding(pad?: boolean | string, color?: string): this;
    withAutopad(pad?: boolean | string, color?: string): this;
    withAutoPad(pad?: boolean | string, color?: string): this;

    // Output
    output(target: string | Writable, pipeopts?: PipeOptions): this;
    addOutput(target: string | Writable, pipeopts?: PipeOptions): this;
    seek(seek: string | number): this;
    seekOutput(seek: string | number): this;
    duration(duration: string | number): this;
    withDuration(duration: string | number): this;
    setDuration(duration: string | number): this;
    format(format: string): this;
    toFormat(format: string): this;
    withOutputFormat(format: string): this;
    outputFormat(format: string): this;
    map(spec: string): this;
    flvmeta(): this;
    updateFlvMetadata(): this;

    // Custom options
    inputOption(options: string[]): this;
    inputOption(...options: string[]): this;
    inputOptions(options: string[]): this;
    inputOptions(...options: string[]): this;
    addInputOption(options: string[]): this;
    addInputOption(...options: string[]): this;
    addInputOptions(options: string[]): this;
    addInputOptions(...options: string[]): this;
    withInputOption(options: string[]): this;
    withInputOption(...options: string[]): this;
    withInputOptions(options: string[]): this;
    withInputOptions(...options: string[]): this;
    outputOption(options: string[]): this;
    outputOption(...options: string[]): this;
    outputOptions(options: string[]): this;
    outputOptions(...options: string[]): this;
    addOutputOption(options: string[]): this;
    addOutputOption(...options: string[]): this;
    addOutputOptions(options: string[]): this;
    addOutputOptions(...options: string[]): this;
    withOutputOption(options: string[]): this;
    withOutputOption(...options: string[]): this;
    withOutputOptions(options: string[]): this;
    withOutputOptions(...options: string[]): this;
    addOption(options: string[]): this;
    addOption(...options: string[]): this;
    addOptions(options: string[]): this;
    addOptions(...options: string[]): this;
    withOption(options: string[]): this;
    withOption(...options: string[]): this;
    withOptions(options: string[]): this;
    withOptions(...options: string[]): this;
    /** A nested array is a chain of filters applied one after the other. */
    complexFilter(spec: string | FilterSpecification | Array<FilterItem | FilterItem[]>, map?: string | string[]): this;
    filterGraph(spec: string | FilterSpecification | Array<FilterItem | FilterItem[]>, map?: string | string[]): this;

    preset(preset: string | PresetFunction): this;
    usingPreset(preset: string | PresetFunction): this;

    // Processing
    run(): this;
    exec(): this;
    execute(): this;
    /** Runs the command; resolves on 'end' and rejects on 'error'. */
    runAsync(output?: string | Writable, pipeopts?: PipeOptions): Promise<RunResult>;
    save(output: string): this;
    saveToFile(output: string): this;
    pipe<T extends Writable>(stream: T, options?: PipeOptions): T;
    pipe(options?: PipeOptions): PassThrough;
    stream<T extends Writable>(stream: T, options?: PipeOptions): T;
    stream(options?: PipeOptions): PassThrough;
    writeToStream<T extends Writable>(stream: T, options?: PipeOptions): T;
    writeToStream(options?: PipeOptions): PassThrough;
    screenshot(config?: number | ScreenshotsConfig, folder?: string): this;
    screenshots(config?: number | ScreenshotsConfig, folder?: string): this;
    thumbnail(config?: number | ScreenshotsConfig, folder?: string): this;
    thumbnails(config?: number | ScreenshotsConfig, folder?: string): this;
    takeScreenshots(config?: number | ScreenshotsConfig, folder?: string): this;
    concat(target: string | Writable, options?: PipeOptions): this;
    concatenate(target: string | Writable, options?: PipeOptions): this;
    mergeToFile(target: string | Writable, options?: PipeOptions): this;
    renice(niceness?: number): this;
    withProcessOptions(options: ProcessOptions): this;
    kill(signal?: string): this;

    // Metadata and capabilities
    ffprobe(callback: Callback<FfprobeData>): void;
    ffprobe(index: number, callback: Callback<FfprobeData>): void;
    ffprobe(options: string[], callback: Callback<FfprobeData>): void;
    ffprobe(index: number, options: string[], callback: Callback<FfprobeData>): void;
    setFfmpegPath(path: string): this;
    setFfprobePath(path: string): this;
    setFlvtoolPath(path: string): this;
    availableFilters(callback: Callback<Filters>): void;
    getAvailableFilters(callback: Callback<Filters>): void;
    availableCodecs(callback: Callback<Codecs>): void;
    getAvailableCodecs(callback: Callback<Codecs>): void;
    availableEncoders(callback: Callback<Encoders>): void;
    getAvailableEncoders(callback: Callback<Encoders>): void;
    availableFormats(callback: Callback<Formats>): void;
    getAvailableFormats(callback: Callback<Formats>): void;
  }

  interface FfmpegStatic {
    (options?: FfmpegCommandOptions): FfmpegCommand;
    (input?: string | Readable, options?: FfmpegCommandOptions): FfmpegCommand;
    new (options?: FfmpegCommandOptions): FfmpegCommand;
    new (input?: string | Readable, options?: FfmpegCommandOptions): FfmpegCommand;

    ffprobe(file: string | Readable, callback: Callback<FfprobeData>): void;
    ffprobe(file: string | Readable, options: string[], callback: Callback<FfprobeData>): void;
    ffprobe(file: string | Readable, index: number, callback: Callback<FfprobeData>): void;
    ffprobe(file: string | Readable, index: number, options: string[], callback: Callback<FfprobeData>): void;
    ffprobeAsync(file: string | Readable, options?: string[]): Promise<FfprobeData>;
    setFfmpegPath(path: string): void;
    setFfprobePath(path: string): void;
    setFlvtoolPath(path: string): void;
    availableFilters(callback: Callback<Filters>): void;
    getAvailableFilters(callback: Callback<Filters>): void;
    availableCodecs(callback: Callback<Codecs>): void;
    getAvailableCodecs(callback: Callback<Codecs>): void;
    availableEncoders(callback: Callback<Encoders>): void;
    getAvailableEncoders(callback: Callback<Encoders>): void;
    availableFormats(callback: Callback<Formats>): void;
    getAvailableFormats(callback: Callback<Formats>): void;
  }
}

declare const Ffmpeg: Ffmpeg.FfmpegStatic;
export = Ffmpeg;
