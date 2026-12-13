// Deterministic HTML composition for the selected pallet, also playable offline.
function composition() {
  const data = JSON.stringify(story, (key, value) =>
    key === "lot" ? undefined : value,
  ).replaceAll("<", "\\u003c");
  const html = originalPage
    .replace(
      "<head>",
      () =>
        '<head><script type="application/json" id="jobSeed">' +
        data +
        "<" +
        "/script>",
    )
    .replace(
      "<article>",
      '<article data-composition-id="inbound" data-start="0" data-duration="18" data-width="1280" data-height="720">',
    );
  return "<!doctype html>" + html;
}
function bootComposition() {
  const seed = $("jobSeed");
  if (!seed) return;
  const j = JSON.parse(seed.textContent);
  j.items.forEach((c) => (c.lot = j));
  startStory(j);
  document.body.classList.add("standalone");
  $("exitFilm").hidden = true;
  $("saveFilm").hidden = true;
  $("format").hidden = true;
  $("filmStatus").textContent = "入库作业回放 · 18 秒";
  const timeline = {
    duration: () => 18,
    totalDuration: () => 18,
    pause() {
      playing = false;
      return this;
    },
    play() {
      playing = true;
      return this;
    },
    time(s) {
      return s === undefined ? storyTime : this.seek(s);
    },
    seek(s) {
      document.body.classList.add("capture");
      seekFilm(Number(s));
      return this;
    },
    progress(p) {
      return p === undefined ? storyTime / 18 : this.seek(p * 18);
    },
  };
  window.__timelines = window.__timelines || {};
  window.__timelines.inbound = timeline;
  window.inboundFrames = createGSAPFrameAdapter({
    id: "inbound",
    fps: 24,
    timeline,
  });
}
function downloadFilm(blob, ext) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "PLT-" + story.id + "." + ext;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
function makeFrames(canvas, fps) {
  const adapter = createGSAPFrameAdapter({
    id: "inbound",
    fps,
    timeline: {
      duration: () => 18,
      pause: () => (playing = false),
      seek: (s) => drawStill(canvas, s),
    },
  });
  adapter.init();
  return adapter;
}
function drawStill(c, s) {
  storyTime = s;
  render();
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.save();
  ctx.scale(c.width / 1280, c.height / 720);
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, "#f5f9ff");
  bg.addColorStop(1, "#cddff2");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.drawImage(surface, 0, 0, 1280, 720);
  const f = storyFrame();
  ctx.fillStyle = "#122646ea";
  ctx.beginPath();
  ctx.roundRect(36, 524, 535, 154, 23);
  ctx.fill();
  ctx.fillStyle = "#a5caff";
  ctx.font = "600 18px Segoe UI";
  ctx.fillText(
    "PLT-" +
      story.id +
      "     /     D0" +
      (story.d + 1) +
      "     →     " +
      story.loc.code,
    64,
    563,
  );
  ctx.fillStyle = "white";
  ctx.font = "bold 32px Microsoft YaHei";
  ctx.fillText(f.text, 64, 611, 470);
  ctx.font = "18px Microsoft YaHei";
  ctx.fillText(stamp(f.t) + "    ·    " + f.qty + " / 12 箱", 64, 650);
  ctx.fillStyle = "#1275fa";
  ctx.fillRect(0, 712, (1280 * s) / 18, 8);
  ctx.restore();
}
const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));
async function filmBlob(type) {
  if (type === "HTML")
    return new Blob([composition()], { type: "text/html;charset=utf-8" });
  const c = document.createElement("canvas");
  const gif = type === "GIF";
  c.width = gif ? 480 : 1280;
  c.height = gif ? 270 : 720;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const show = (s) =>
    ($("filmStatus").textContent =
      "生成 " + type + " · " + Math.min(100, Math.round((100 * s) / 18)) + "%");
  if (gif) {
    const enc = GIF.GIFEncoder(),
      frames = makeFrames(c, 8);
    for (let n = 0; n < frames.getDurationFrames(); n++) {
      frames.seekFrame(n);
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data,
        palette = GIF.quantize(pixels, 128);
      enc.writeFrame(GIF.applyPalette(pixels, palette), c.width, c.height, {
        palette,
        delay: n % 2 ? 130 : 120,
      });
      if (n % 3 === 0) {
        show(n / 8);
        await nextFrame();
      }
    }
    enc.finish();
    return new Blob([enc.bytes()], { type: "image/gif" });
  }
  return encodeClip(c, show);
}
$("saveFilm").onclick = async () => {
  if (exporting || !story) return;
  const type = $("format").value,
    s = storyTime;
  playing = false;
  exporting = true;
  $("filmPanel").inert = true;
  try {
    const blob = await filmBlob(type);
    downloadFilm(blob, type.toLowerCase());
    $("filmStatus").textContent = type + " 已生成";
  } catch (error) {
    $("filmStatus").textContent = error.message;
  } finally {
    exporting = false;
    $("filmPanel").inert = false;
    seekFilm(s);
  }
};
