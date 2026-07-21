# Lowfi Hi-Fi — Music Player

A retro hi-fi-inspired music player built with plain HTML, CSS, and
JavaScript (no frameworks, no build step).

## Run it

Just open `index.html` in a browser. For the live VU meter to work in
some browsers, it's best served over a local server rather than opened
as a raw `file://` path:

```bash
# from inside this folder
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Features

- **Playback controls** — play, pause, next, previous
- **Now-playing display** — title, artist, track number, elapsed /
  total time, on a green LCD-style readout
- **Progress bar** — click or drag to seek anywhere in the track
- **Volume control** — slider + mute button, with a volume readout
- **Playlist** — 5 tracks, click any row to jump to it; the active
  track is highlighted with a small live equalizer icon
- **Shuffle** — randomizes which track plays next
- **Repeat** — cycles through off → repeat all → repeat one
- **Autoplay** — toggle whether the next track starts automatically
  when one finishes
- **Live VU meter** — real frequency-analysis bars driven by the Web
  Audio API `AnalyserNode`, not a fake animation
- **Spinning turntable** — the platter spins and the tonearm lowers
  while a track plays
- Keyboard shortcuts: `Space` play/pause, `←` previous, `→` next
- Fully responsive down to mobile width

## About the audio files

The five tracks in `audio/` are short original placeholder melodies,
synthesized locally (not recordings of real songs) so the player
works completely offline right out of the zip, with no licensing
concerns. Swap in your own MP3s by editing the `PLAYLIST` array at
the top of `script.js` — each entry just needs a `title`, `artist`,
`src` (path to the audio file), and an `accent` color used for that
track's generated cover art.

## Files

```
index.html      the markup / structure
style.css       all styling (retro hi-fi component look)
script.js       playback logic, playlist, VU meter, controls
audio/          five placeholder tracks (mp3)
```
