/* =========================================================
   LOWFI HI-FI — a small music player
   Playback, playlist, progress/seek, volume, shuffle,
   repeat, autoplay, and a live VU meter driven by the
   Web Audio API.
   ========================================================= */

const PLAYLIST = [
  // {
  //   title: "Morning Drift",
  //   artist: "Field Notes",
  //   src: "audio/01-morning-drift.mp3",
  //   accent: "#e8a54d",
  // },
  // {
  //   title: "Neon Avenue",
  //   artist: "Nightbus Radio",
  //   src: "audio/02-neon-avenue.mp3",
  //   accent: "#e2523f",
  // },
  // {
  //   title: "Slow Tide",
  //   artist: "Field Notes",
  //   src: "audio/03-slow-tide.mp3",
  //   accent: "#7fae6a",
  // },
  // {
  //   title: "City Lights",
  //   artist: "Nightbus Radio",
  //   src: "audio/04-city-lights.mp3",
  //   accent: "#c9784b",
  // },
  // {
  //   title: "Quiet Orbit",
  //   artist: "Halflight",
  //   src: "audio/05-quiet-orbit.mp3",
  //   accent: "#8f7fd1",
  // },
  {
    title: "Classical Royal English",
    artist: "Alex Morgan",
    src: "audio/alex-morgan-classical-royal-english-music-545533.mp3",
    accent: "#6d8fbe",
  },
  {
    title: "The Adventures of Mr. Hardy",
    artist: "Grand Project",
    src: "audio/grand_project-the-adventures-of-mr-hardy_30sec-175535.mp3",
    accent: "#b7754d",
  },
  {
    title: "English EDM",
    artist: "Sigma Music Art",
    src: "audio/sigmamusicart-song-english-edm-296526.mp3",
    accent: "#a55dc9",
  },
  {
    title: "Noctilucent Circuit",
    artist: "Suryanatta",
    src: "audio/suryanatta-noctilucent-circuit-406493.mp3",
    accent: "#3f8f82",
  },
  {
    title: "The Song of Alone",
    artist: "Suryanatta",
    src: "audio/suryanatta-the-song-of-alone-410791.mp3",
    accent: "#8b4d6a",
  },
];

// ---- state ----
let currentIndex = 0;
let isPlaying = false;
let isShuffled = false;
let repeatMode = 0; // 0 = off, 1 = repeat all, 2 = repeat one
let shuffleOrder = [];
let seeking = false;
let playRequested = false;

// ---- elements ----
const $ = (id) => document.getElementById(id);

const unit = $("unit");
const audio = $("audio");
const platter = $("platter");
const tonearm = $("tonearm");
let artSvg = $("artSvg");

const lcdStatus = $("lcdStatus");
const lcdTrackNo = $("lcdTrackNo");
const lcdTitle = $("lcdTitle");
const lcdArtist = $("lcdArtist");

const progressFill = $("progressFill");
const progressHandle = $("progressHandle");
const seekInput = $("seek");
const timeCurrent = $("timeCurrent");
const timeTotal = $("timeTotal");

const btnPlay = $("btnPlay");
const iconPlay = $("iconPlay");
const iconPause = $("iconPause");
const btnPrev = $("btnPrev");
const btnNext = $("btnNext");
const btnShuffle = $("btnShuffle");
const btnRepeat = $("btnRepeat");
const repeatBadge = $("repeatBadge");

const volumeInput = $("volume");
const volumeValue = $("volumeValue");
const btnMute = $("btnMute");
const iconVolOn = $("iconVolOn");
const iconVolOff = $("iconVolOff");

const autoplayToggle = $("autoplayToggle");
const playlistEl = $("playlist");
const sleeveCount = $("sleeveCount");

const ledPlay = $("ledPlay");
const ledRepeat = $("ledRepeat");
const vuBars = $("vuBars");

let lastVolume = 70;
let hasUserGesture = false;

// =========================================================
// Abstract cover art (small inline SVG, no external images)
// =========================================================
function artSVG(accent, seed) {
  const shapes = [
    `<circle cx="50" cy="50" r="34" fill="none" stroke="${accent}" stroke-width="6"/>`,
    `<rect x="20" y="20" width="60" height="60" rx="10" fill="none" stroke="${accent}" stroke-width="6"/>`,
    `<path d="M20 70 L50 20 L80 70 Z" fill="none" stroke="${accent}" stroke-width="6" stroke-linejoin="round"/>`,
    `<path d="M20 50 Q35 20 50 50 T80 50" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>`,
    `<circle cx="35" cy="50" r="18" fill="none" stroke="${accent}" stroke-width="5"/><circle cx="65" cy="50" r="18" fill="none" stroke="${accent}" stroke-width="5"/>`,
  ];
  const shape = shapes[seed % shapes.length];
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="#171310"/>
    ${shape}
  </svg>`;
}

function miniArtSVG(accent, seed) {
  return artSVG(accent, seed);
}

// =========================================================
// Build playlist UI
// =========================================================
function buildPlaylist() {
  playlistEl.innerHTML = "";
  PLAYLIST.forEach((track, i) => {
    const li = document.createElement("li");
    li.className = "track";
    li.dataset.index = i;
    li.innerHTML = `
      <span class="track__idx">${String(i + 1).padStart(2, "0")}</span>
      <span class="track__art">${miniArtSVG(track.accent, i)}</span>
      <span class="track__meta">
        <div class="track__title">${escapeHtml(track.title)}</div>
        <div class="track__artist">${escapeHtml(track.artist)}</div>
      </span>
      <span class="track__dur" data-dur>--:--</span>
      <span class="track__playing" aria-hidden="true"><span></span><span></span><span></span></span>
    `;
    li.addEventListener("click", () => {
      loadTrack(i, { autoplay: true });
    });
    playlistEl.appendChild(li);

    // probe duration for the listing without affecting the main player
    const probe = new Audio();
    probe.preload = "metadata";
    probe.src = track.src;
    probe.addEventListener("loadedmetadata", () => {
      const el = li.querySelector("[data-dur]");
      if (el) el.textContent = formatTime(probe.duration);
    });
  });
  sleeveCount.textContent = `${PLAYLIST.length} TRACKS`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function refreshActiveRow() {
  document.querySelectorAll(".track").forEach((row) => {
    row.classList.toggle("is-active", Number(row.dataset.index) === currentIndex);
  });
}

// =========================================================
// Time formatting
// =========================================================
function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

// =========================================================
// Track loading / playback
// =========================================================
function resolveTrackUrl(src) {
  return new URL(src, window.location.href).toString();
}

function loadTrack(index, { autoplay = false } = {}) {
  currentIndex = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
  const track = PLAYLIST[currentIndex];

  audio.pause();
  audio.currentTime = 0;
  audio.src = resolveTrackUrl(track.src);
  audio.load();

  lcdTitle.textContent = track.title;
  lcdArtist.textContent = track.artist;
  lcdTrackNo.textContent = `TRK ${String(currentIndex + 1).padStart(2, "0")}/${String(
    PLAYLIST.length
  ).padStart(2, "0")}`;
  artSvg.outerHTML = artSVG(track.accent, currentIndex).replace(
    "<svg",
    '<svg id="artSvg" width="58" height="58"'
  );
  artSvg = document.getElementById("artSvg");

  progressFill.style.width = "0%";
  progressHandle.style.left = "0%";
  seekInput.value = 0;
  timeCurrent.textContent = "0:00";
  timeTotal.textContent = "0:00";

  refreshActiveRow();

  if (autoplay) {
    play();
  } else {
    updatePlayState(false);
  }
}

function waitForAudioReady() {
  return new Promise((resolve, reject) => {
    if (audio.readyState >= 2) {
      resolve();
      return;
    }

    const cleanup = () => {
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("error", onError);
    };

    const onCanPlay = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Audio file could not be loaded"));
    };

    audio.addEventListener("canplay", onCanPlay, { once: true });
    audio.addEventListener("error", onError, { once: true });
  });
}

async function play() {
  if (!audio.src) {
    loadTrack(currentIndex, { autoplay: true });
    return;
  }

  playRequested = true;

  try {
    audio.muted = false;
    await ensureAudioGraph();
    await waitForAudioReady();
    await audio.play();
    updatePlayState(true);
  } catch (err) {
    console.warn("Playback blocked by browser policy:", err);
    updatePlayState(false);
  }
}

function pause() {
  audio.pause();
  updatePlayState(false);
}

function togglePlay() {
  if (isPlaying) {
    pause();
  } else {
    play();
  }
}

function updatePlayState(playing) {
  isPlaying = playing;
  unit.classList.toggle("is-playing", playing);
  iconPlay.style.display = playing ? "none" : "";
  iconPause.style.display = playing ? "" : "none";
  btnPlay.title = playing ? "Pause" : "Play";
  platter.classList.toggle("is-spinning", playing);
  tonearm.classList.toggle("is-down", playing);
  lcdStatus.textContent = playing ? "PLAYING" : "PAUSED";
  ledPlay.classList.toggle("is-on", playing);
  if (!playing) resetVU();
}

function nextTrack({ userInitiated = true } = {}) {
  let nextIndex;
  if (isShuffled) {
    nextIndex = randomShuffleIndex();
  } else {
    nextIndex = currentIndex + 1;
    if (nextIndex >= PLAYLIST.length) {
      if (repeatMode === 1) {
        nextIndex = 0;
      } else if (!userInitiated) {
        // reached end, no repeat, not user-initiated (natural end): stop
        stopAtEnd();
        return;
      } else {
        nextIndex = 0; // manual "next" wraps around regardless
      }
    }
  }
  loadTrack(nextIndex, { autoplay: isPlaying || userInitiated });
}

function prevTrack() {
  // if more than 3s into the song, restart it; else go to previous
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  let prevIndex = currentIndex - 1;
  if (prevIndex < 0) prevIndex = PLAYLIST.length - 1;
  loadTrack(prevIndex, { autoplay: isPlaying });
}

function randomShuffleIndex() {
  if (PLAYLIST.length <= 1) return 0;
  let idx;
  do {
    idx = Math.floor(Math.random() * PLAYLIST.length);
  } while (idx === currentIndex);
  return idx;
}

function stopAtEnd() {
  updatePlayState(false);
  lcdStatus.textContent = "STANDBY";
}

// =========================================================
// Progress / seek
// =========================================================
audio.addEventListener("loadedmetadata", () => {
  timeTotal.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (seeking || !audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  progressFill.style.width = pct + "%";
  progressHandle.style.left = pct + "%";
  seekInput.value = Math.round((audio.currentTime / audio.duration) * 1000);
  timeCurrent.textContent = formatTime(audio.currentTime);
});

audio.addEventListener("ended", () => {
  if (repeatMode === 2) {
    audio.currentTime = 0;
    play();
    return;
  }
  if (autoplayToggle.checked || isShuffled || repeatMode === 1) {
    nextTrack({ userInitiated: false });
  } else {
    stopAtEnd();
  }
});

seekInput.addEventListener("input", () => {
  seeking = true;
  const pct = seekInput.value / 1000;
  progressFill.style.width = pct * 100 + "%";
  progressHandle.style.left = pct * 100 + "%";
  if (audio.duration) {
    timeCurrent.textContent = formatTime(pct * audio.duration);
  }
});
seekInput.addEventListener("change", () => {
  if (audio.duration) {
    audio.currentTime = (seekInput.value / 1000) * audio.duration;
  }
  seeking = false;
});

// =========================================================
// Volume
// =========================================================
function setVolume(value) {
  const v = Math.max(0, Math.min(100, value));
  audio.volume = v / 100;
  volumeInput.value = v;
  volumeValue.textContent = v;
  volumeInput.style.background = `linear-gradient(90deg, var(--amber) ${v}%, var(--line) ${v}%)`;
  const muted = v === 0;
  iconVolOn.style.display = muted ? "none" : "";
  iconVolOff.style.display = muted ? "" : "none";
  if (v > 0) lastVolume = v;
}

volumeInput.addEventListener("input", () => setVolume(Number(volumeInput.value)));

btnMute.addEventListener("click", () => {
  if (Number(volumeInput.value) === 0) {
    setVolume(lastVolume || 70);
  } else {
    lastVolume = Number(volumeInput.value);
    setVolume(0);
  }
});

// =========================================================
// Shuffle / repeat
// =========================================================
btnShuffle.addEventListener("click", () => {
  isShuffled = !isShuffled;
  btnShuffle.classList.toggle("is-active", isShuffled);
  btnShuffle.setAttribute("aria-pressed", String(isShuffled));
});

btnRepeat.addEventListener("click", () => {
  repeatMode = (repeatMode + 1) % 3; // 0 off, 1 all, 2 one
  const active = repeatMode !== 0;
  btnRepeat.classList.toggle("is-active", active);
  btnRepeat.setAttribute("aria-pressed", String(active));
  ledRepeat.classList.toggle("is-on", active);
  repeatBadge.style.display = active ? "flex" : "none";
  repeatBadge.textContent = repeatMode === 2 ? "1" : "∞";
});

// =========================================================
// Buttons
// =========================================================
function markUserGesture() {
  hasUserGesture = true;
}

btnPlay.addEventListener("click", (event) => {
  markUserGesture();
  togglePlay();
  event.stopPropagation();
});
btnNext.addEventListener("click", (event) => {
  markUserGesture();
  nextTrack({ userInitiated: true });
  event.stopPropagation();
});
btnPrev.addEventListener("click", (event) => {
  markUserGesture();
  prevTrack();
  event.stopPropagation();
});

["pointerdown", "touchstart", "keydown"].forEach((evtName) => {
  document.addEventListener(evtName, markUserGesture, { once: true });
});

// Keyboard shortcuts (space = play/pause, arrows = seek/track)
document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "Space") {
    e.preventDefault();
    togglePlay();
  } else if (e.code === "ArrowRight") {
    nextTrack({ userInitiated: true });
  } else if (e.code === "ArrowLeft") {
    prevTrack();
  }
});

// =========================================================
// Live VU meter (Web Audio API AnalyserNode)
// =========================================================
let audioCtx, analyser, sourceNode, dataArray, rafId;
const BAR_COUNT = 20;

function buildBars() {
  vuBars.innerHTML = "";
  for (let i = 0; i < BAR_COUNT; i++) {
    const span = document.createElement("span");
    vuBars.appendChild(span);
  }
}
buildBars();

async function ensureAudioGraph() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      sourceNode = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      tickVU();
    } catch (err) {
      console.warn("VU meter unavailable:", err);
      return;
    }
  }

  if (audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch (err) {
      console.warn("Audio context resume failed:", err);
    }
  }
}

function tickVU() {
  rafId = requestAnimationFrame(tickVU);
  if (!analyser) return;
  analyser.getByteFrequencyData(dataArray);
  const bars = vuBars.children;
  const step = Math.floor(dataArray.length / BAR_COUNT) || 1;
  for (let i = 0; i < bars.length; i++) {
    const v = dataArray[i * step] || 0;
    const pct = isPlaying ? Math.max(6, (v / 255) * 100) : 6;
    bars[i].style.height = pct + "%";
  }
}

function resetVU() {
  const bars = vuBars.children;
  for (let i = 0; i < bars.length; i++) bars[i].style.height = "6%";
}

// =========================================================
// Init
// =========================================================
buildPlaylist();
setVolume(70);
loadTrack(0, { autoplay: false });
updatePlayState(false);
