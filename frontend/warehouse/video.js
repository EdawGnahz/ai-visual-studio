// Single H.264 track. Baseline AVC has no frame reordering. Store one chunk
// with the sample sizes and sync table in moov, after the contiguous media.
function muxAvc(frames, config, fps, width, height) {
  const bytes = (...v) => new Uint8Array(v),
    zero = (n) => new Uint8Array(n);
  const ascii = (s) => new TextEncoder().encode(s);
  const short = (n) => bytes(n >>> 8, n);
  const int = (n) => bytes(n >>> 24, n >>> 16, n >>> 8, n);
  function join(...parts) {
    const data = zero(parts.reduce((s, p) => s + p.byteLength, 0));
    let at = 0;
    for (const part of parts) {
      data.set(part, at);
      at += part.byteLength;
    }
    return data;
  }
  function box(tag, ...parts) {
    const n = 8 + parts.reduce((s, p) => s + p.byteLength, 0);
    return join(int(n), ascii(tag), ...parts);
  }
  const full = (tag, ...parts) => box(tag, int(0), ...parts);
  const matrix = join(
    int(65536),
    zero(12),
    int(65536),
    zero(12),
    int(1073741824),
  );
  const ftyp = box("ftyp", ascii("isom"), int(512), ascii("isomiso2avc1mp41"));
  const times = join(zero(8), int(fps), int(frames.length));
  const mvhd = full(
    "mvhd",
    times,
    int(65536),
    short(256),
    zero(10),
    matrix,
    zero(24),
    int(2),
  );
  const tkhd = box(
    "tkhd",
    int(7),
    zero(8),
    int(1),
    int(0),
    int(frames.length),
    zero(16),
    matrix,
    int(width * 65536),
    int(height * 65536),
  );
  const mdhd = full("mdhd", times, short(0x55c4), short(0));
  const hdlr = full(
    "hdlr",
    int(0),
    ascii("vide"),
    zero(12),
    ascii("VideoHandler"),
    zero(1),
  );
  const avc = box(
    "avc1",
    zero(6),
    short(1),
    zero(16),
    short(width),
    short(height),
    int(72 * 65536),
    int(72 * 65536),
    int(0),
    short(1),
    zero(32),
    short(24),
    short(65535),
    box("avcC", config),
  );
  const keys = frames.flatMap((f, i) => (f.key ? [int(i + 1)] : []));
  const stbl = box(
    "stbl",
    full("stsd", int(1), avc),
    full("stts", int(1), int(frames.length), int(1)),
    full("stss", int(keys.length), ...keys),
    full("stsc", int(1), int(1), int(frames.length), int(1)),
    full(
      "stsz",
      int(0),
      int(frames.length),
      ...frames.map((f) => int(f.data.length)),
    ),
    full("stco", int(1), int(ftyp.length + 8)),
  );
  const minf = box(
    "minf",
    box("vmhd", int(1), zero(8)),
    box("dinf", full("dref", int(1), box("url ", int(1)))),
    stbl,
  );
  const moov = box(
    "moov",
    mvhd,
    box("trak", tkhd, box("mdia", mdhd, hdlr, minf)),
  );
  return new Blob([ftyp, box("mdat", ...frames.map((f) => f.data)), moov], {
    type: "video/mp4",
  });
}
async function encodeClip(canvas, show) {
  const fps = 24,
    frames = [],
    config = {
      codec: "avc1.42001f",
      width: 1280,
      height: 720,
      framerate: fps,
      bitrate: 5300000,
      latencyMode: "realtime",
      avc: { format: "avc" },
    };
  if (
    !window.VideoEncoder ||
    !(await VideoEncoder.isConfigSupported(config)).supported
  )
    throw Error(
      "需要支持 WebCodecs H.264 的新版 Chrome 或 Edge（本机文件或 HTTPS）",
    );
  let error, header;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      if (meta.decoderConfig?.description)
        header = new Uint8Array(meta.decoderConfig.description);
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      frames.push({ data, key: chunk.type === "key", time: chunk.timestamp });
    },
    error(e) {
      error = e;
    },
  });
  try {
    encoder.configure(config);
    const adapter = makeFrames(canvas, fps);
    for (let n = 0; n < adapter.getDurationFrames(); n++) {
      if (error) throw error;
      adapter.seekFrame(n);
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((n * 1e6) / fps),
      });
      try {
        encoder.encode(frame, { keyFrame: n % (fps * 2) === 0 });
      } finally {
        frame.close();
      }
      if (encoder.encodeQueueSize > 5) await encoder.flush();
      if (n % 4 === 0) {
        show(n / fps);
        await nextFrame();
      }
    }
    await encoder.flush();
    if (error) throw error;
    if (
      !header ||
      frames.length !== fps * 18 ||
      frames.some((f, i) => f.time !== Math.round((i * 1e6) / fps))
    )
      throw Error("编码帧不完整，请重试");
    return muxAvc(frames, header, fps, 1280, 720);
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
}
