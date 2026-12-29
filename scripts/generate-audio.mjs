#!/usr/bin/env node
/**
 * Generates every sound in pixel-shorts from scratch (no samples, no external deps):
 *   - 3 original chiptune episode tracks (public/audio/music-ep01..03.wav)
 *   - a library of 8-bit sound effects (public/audio/sfx-*.wav)
 *
 * Run with: npm run audio
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "audio");
fs.mkdirSync(OUT_DIR, { recursive: true });

const SR = 44100;
const TAU = Math.PI * 2;

// Match these to the episode durations in src/episodes/*.ts, then run `npm run audio`.
const TRACK_LENGTHS = { ep01: 27, ep02: 26, ep03: 28 };

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NOTE = {
  C2: 36, D2: 38, E2: 40, F2: 41, G2: 43, A2: 45, B2: 47,
  C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71,
  C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83,
  C6: 84, D6: 86, E6: 88, F6: 89, G6: 91, A6: 93, B6: 95,
  C7: 96, E7: 100, G7: 103,
};

function makeBuf(seconds) {
  return new Float64Array(Math.ceil(seconds * SR));
}

function wave(type, phase, duty = 0.5, noiseState = { s: 12345 }) {
  const p = phase - Math.floor(phase);
  switch (type) {
    case "square":
      return p < duty ? 1 : -1;
    case "triangle":
      return 4 * Math.abs(p - 0.5) - 1;
    case "saw":
      return 2 * p - 1;
    case "sine":
      return Math.sin(TAU * p);
    case "noise": {
      // xorshift-ish white noise, deterministic
      let s = noiseState.s | 0;
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      noiseState.s = s;
      return ((s >>> 0) / 4294967296) * 2 - 1;
    }
    default:
      return 0;
  }
}

function addTone(buf, opts) {
  const {
    start = 0,
    dur = 0.2,
    freq = 440,
    toFreq = null,
    type = "square",
    vol = 0.15,
    duty = 0.5,
    attack = 0.004,
    release = 0.03,
    decay = 0,
    vibrato = 0,
    vibratoRate = 6,
    pan = 0,
  } = opts;
  const i0 = Math.max(0, Math.floor(start * SR));
  const n = Math.min(buf.length - i0, Math.floor(dur * SR));
  if (n <= 0) return;
  let phase = 0;
  const noiseState = { s: 99991 + Math.floor(start * 1000) };
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / dur;
    let f = freq;
    if (toFreq !== null) f = freq * Math.pow(toFreq / freq, p);
    if (vibrato) f *= 1 + Math.sin(TAU * vibratoRate * t) * vibrato;
    phase += f / SR;
    let env = 1;
    if (t < attack) env = t / attack;
    if (t > dur - release) env = Math.max(0, (dur - t) / release);
    if (decay) env *= Math.exp(-t * decay);
    const s = wave(type, phase, duty, noiseState) * env * vol;
    // gentle constant-power pan, mono-safe
    buf[i0 + i] += s * (1 - Math.abs(pan) * 0.5);
  }
}

function addNoise(buf, opts) {
  const {
    start = 0,
    dur = 0.3,
    vol = 0.15,
    attack = 0.005,
    release = 0.08,
    lowpass = 1,
    seed = 4242,
    toLowpass = null,
  } = opts;
  const i0 = Math.max(0, Math.floor(start * SR));
  const n = Math.min(buf.length - i0, Math.floor(dur * SR));
  if (n <= 0) return;
  const ns = { s: seed | 0 };
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / dur;
    const cut = toLowpass === null ? lowpass : lowpass + (toLowpass - lowpass) * p;
    const raw = wave("noise", 0, 0.5, ns);
    lp += (raw - lp) * Math.max(0.01, Math.min(1, cut));
    let env = 1;
    if (t < attack) env = t / attack;
    if (t > dur - release) env = Math.max(0, (dur - t) / release);
    buf[i0 + i] += lp * env * vol;
  }
}

function addKick(buf, start, vol = 0.22) {
  addTone(buf, { start, dur: 0.14, freq: 150, toFreq: 45, type: "sine", vol, release: 0.08, decay: 18 });
  addNoise(buf, { start, dur: 0.025, vol: vol * 0.35, lowpass: 0.3, release: 0.015 });
}

function addHat(buf, start, vol = 0.045, dur = 0.035) {
  addNoise(buf, { start, dur, vol, lowpass: 0.95, attack: 0.001, release: dur * 0.8, seed: 700 + Math.floor(start * 977) });
}

function addSnare(buf, start, vol = 0.09) {
  addNoise(buf, { start, dur: 0.11, vol, lowpass: 0.75, attack: 0.001, release: 0.08, seed: 300 + Math.floor(start * 733) });
  addTone(buf, { start, dur: 0.06, freq: 190, type: "triangle", vol: vol * 0.6, release: 0.04 });
}

function addPadChord(buf, start, dur, notes, vol = 0.05, type = "triangle") {
  notes.forEach((n, i) => {
    addTone(buf, {
      start,
      dur,
      freq: midi(n),
      type,
      vol: vol / Math.sqrt(notes.length),
      attack: 0.12,
      release: 0.35,
      vibrato: 0.0025,
      vibratoRate: 4.5 + i * 0.2,
    });
  });
}

function addPluck(buf, start, note, dur = 0.18, vol = 0.12, type = "square", duty = 0.25) {
  addTone(buf, {
    start,
    dur,
    freq: midi(note),
    type,
    vol,
    duty,
    attack: 0.004,
    release: 0.05,
    decay: 4.5,
  });
}

function normalize(buf, targetPeak = 0.86) {
  let peak = 0;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  if (peak === 0) return buf;
  const g = targetPeak / peak;
  for (let i = 0; i < buf.length; i++) buf[i] *= g;
  return buf;
}

function fadeEdges(buf, fadeIn = 0.01, fadeOut = 0.05) {
  const a = Math.floor(fadeIn * SR);
  const b = Math.floor(fadeOut * SR);
  for (let i = 0; i < a && i < buf.length; i++) buf[i] *= i / a;
  for (let i = 0; i < b && i < buf.length; i++) buf[buf.length - 1 - i] *= i / b;
}

function writeWav(name, buf, targetPeak = 0.86) {
  normalize(buf, targetPeak);
  fadeEdges(buf, 0.008, 0.04);
  const n = buf.length;
  const out = Buffer.alloc(44 + n * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + n * 2, 4);
  out.write("WAVE", 8);
  out.write("fmt ", 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, buf[i]));
    out.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, name), out);
  console.log(`  ${name.padEnd(24)} ${(n / SR).toFixed(2)}s  ${(out.length / 1024).toFixed(0)} KB`);
}

// ---------------------------------------------------------------------------
// MUSIC TRACKS
// ---------------------------------------------------------------------------

function buildEp01Music() {
  const dur = TRACK_LENGTHS.ep01;
  const buf = makeBuf(dur);
  const bpm = 132;
  const beat = 60 / bpm;
  const eighth = beat / 2;
  const bar = beat * 4;

  // Chord progression: C | Am | F | G (one bar each)
  const chords = [
    { root: NOTE.C3, notes: [NOTE.C4, NOTE.E4, NOTE.G4] },
    { root: NOTE.A2, notes: [NOTE.A3, NOTE.C4, NOTE.E4] },
    { root: NOTE.F2, notes: [NOTE.F3, NOTE.A3, NOTE.C4] },
    { root: NOTE.G2, notes: [NOTE.G3, NOTE.B3, NOTE.D4] },
  ];
  // Catchy 8th-note lead motifs (two bars each), with rests (null).
  const melodyA = [
    NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.E5, NOTE.D5, NOTE.E5, null,
    NOTE.A5, NOTE.G5, NOTE.E5, NOTE.C5, NOTE.D5, NOTE.E5, null, NOTE.G5,
    NOTE.F5, NOTE.A5, NOTE.C6, NOTE.A5, NOTE.G5, NOTE.F5, NOTE.E5, null,
    NOTE.D5, NOTE.G5, NOTE.B5, NOTE.G5, NOTE.A5, NOTE.B5, NOTE.C6, null,
  ];
  const melodyB = [
    NOTE.C6, null, NOTE.G5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.D6, NOTE.C6,
    NOTE.A5, NOTE.C6, NOTE.E6, NOTE.C6, NOTE.A5, NOTE.G5, NOTE.E5, null,
    NOTE.F5, NOTE.A5, NOTE.C6, NOTE.F6, NOTE.E6, NOTE.C6, NOTE.A5, NOTE.F5,
    NOTE.G5, NOTE.B5, NOTE.D6, NOTE.B5, NOTE.G5, NOTE.A5, NOTE.B5, NOTE.C6,
  ];

  const totalBars = Math.floor((dur - 1.2) / bar);
  for (let b = 0; b < totalBars; b++) {
    const t0 = b * bar;
    const ch = chords[b % 4];
    // bass: oom-pah quarter notes + pickup
    addTone(buf, { start: t0, dur: beat * 0.9, freq: midi(ch.root), type: "triangle", vol: 0.2, release: 0.05 });
    addTone(buf, { start: t0 + beat * 2, dur: beat * 0.9, freq: midi(ch.root), type: "triangle", vol: 0.17, release: 0.05 });
    addTone(buf, { start: t0 + beat * 3.5, dur: beat * 0.45, freq: midi(ch.root + 7), type: "triangle", vol: 0.12, release: 0.04 });
    // arpeggio chords on 8ths (quiet)
    for (let i = 0; i < 8; i++) {
      const n = ch.notes[i % 3] + (i >= 4 ? 12 : 0);
      addPluck(buf, t0 + i * eighth, n, eighth * 0.75, 0.045, "square", 0.125);
    }
    // drums
    addKick(buf, t0, 0.2);
    addKick(buf, t0 + beat * 2, 0.18);
    addSnare(buf, t0 + beat, 0.075);
    addSnare(buf, t0 + beat * 3, 0.075);
    for (let i = 0; i < 8; i++) addHat(buf, t0 + i * eighth, i % 2 === 1 ? 0.045 : 0.025);
    // lead (two-bar phrases)
    const phrase = Math.floor(b / 2) % 2 === 0 ? melodyA : melodyB;
    const idx = (b % 2) * 16;
    for (let i = 0; i < 16; i++) {
      const n = phrase[idx + i];
      if (n === null) continue;
      addTone(buf, {
        start: t0 + i * eighth,
        dur: eighth * 1.5,
        freq: midi(n),
        type: "square",
        duty: 0.25,
        vol: 0.12,
        attack: 0.004,
        release: 0.035,
        decay: 2.2,
        vibrato: 0.004,
        vibratoRate: 6,
      });
    }
  }
  // Final resolved cadence in the frozen bookend hold
  const end = dur - 1.2;
  addPadChord(buf, end, 1.1, [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5], 0.09, "triangle");
  [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((n, i) => addPluck(buf, end + i * 0.07, n, 0.5, 0.1, "square", 0.25));
  addKick(buf, end, 0.15);
  return buf;
}

function buildEp02Music() {
  const dur = TRACK_LENGTHS.ep02;
  const buf = makeBuf(dur);
  const switchAt = 15.0;

  // Section A: mellow rainy dusk, 84 BPM, A minor.
  const bpmA = 84;
  const beatA = 60 / bpmA;
  const barA = beatA * 4;
  const chordsA = [
    { root: NOTE.A2, notes: [NOTE.A3, NOTE.C4, NOTE.E4] },
    { root: NOTE.F2, notes: [NOTE.F3, NOTE.A3, NOTE.C4] },
    { root: NOTE.C3, notes: [NOTE.C4, NOTE.E4, NOTE.G4] },
    { root: NOTE.G2, notes: [NOTE.G3, NOTE.B3, NOTE.D4] },
  ];
  const melodyA = [
    NOTE.E5, null, NOTE.C5, NOTE.E5, NOTE.A5, null, NOTE.G5, NOTE.E5,
    NOTE.F5, null, NOTE.C5, NOTE.F5, NOTE.A5, null, NOTE.G5, null,
    NOTE.E5, null, NOTE.C5, NOTE.E5, NOTE.G5, null, NOTE.E5, NOTE.D5,
    NOTE.D5, null, NOTE.B4, NOTE.D5, NOTE.G5, null, null, null,
  ];
  const barsA = Math.floor((switchAt - 0.5) / barA);
  for (let b = 0; b < barsA; b++) {
    const t0 = b * barA;
    const ch = chordsA[b % 4];
    addPadChord(buf, t0, barA * 1.02, ch.notes, 0.085, "triangle");
    addTone(buf, { start: t0, dur: beatA * 1.8, freq: midi(ch.root), type: "sine", vol: 0.14, attack: 0.03, release: 0.2 });
    addTone(buf, { start: t0 + beatA * 2, dur: beatA * 1.5, freq: midi(ch.root + 7), type: "triangle", vol: 0.08, release: 0.2 });
    for (let i = 0; i < 8; i++) {
      const n = melodyA[(b % 4) * 8 + i];
      if (n === null) continue;
      addTone(buf, {
        start: t0 + i * (beatA / 2),
        dur: beatA * 0.9,
        freq: midi(n),
        type: "triangle",
        vol: 0.115,
        attack: 0.01,
        release: 0.12,
        decay: 1.6,
        vibrato: 0.005,
        vibratoRate: 5,
      });
    }
    // soft heartbeat kick + shaker
    addTone(buf, { start: t0, dur: 0.16, freq: 110, toFreq: 55, type: "sine", vol: 0.11, release: 0.1, decay: 14 });
    addTone(buf, { start: t0 + beatA * 2.5, dur: 0.14, freq: 100, toFreq: 52, type: "sine", vol: 0.08, release: 0.09, decay: 14 });
    for (let i = 0; i < 8; i++) addHat(buf, t0 + i * (beatA / 2) + 0.02, i % 2 ? 0.022 : 0.012, 0.03);
  }

  // Rain bed across the episode (quieter once the mood lifts).
  addNoise(buf, { start: 0.2, dur: switchAt - 0.2, vol: 0.07, lowpass: 0.35, attack: 0.4, release: 0.6, seed: 2024 });
  addNoise(buf, { start: switchAt, dur: dur - switchAt - 0.4, vol: 0.035, lowpass: 0.4, attack: 0.5, release: 1.0, seed: 2025 });

  // Riser into the mood flip at 15s.
  addTone(buf, { start: switchAt - 0.9, dur: 0.9, freq: 220, toFreq: 660, type: "triangle", vol: 0.08, attack: 0.2, release: 0.05 });
  addNoise(buf, { start: switchAt - 0.7, dur: 0.7, vol: 0.06, lowpass: 0.3, toLowpass: 0.9, attack: 0.2, release: 0.05, seed: 808 });
  [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((n, i) => addPluck(buf, switchAt - 0.32 + i * 0.08, n, 0.2, 0.1, "square", 0.25));

  // Section B: joyful puddle dance, 120 BPM, C major.
  const bpmB = 120;
  const beatB = 60 / bpmB;
  const barB = beatB * 4;
  const chordsB = [
    { root: NOTE.C3, notes: [NOTE.C4, NOTE.E4, NOTE.G4] },
    { root: NOTE.G2, notes: [NOTE.G3, NOTE.B3, NOTE.D4] },
    { root: NOTE.A2, notes: [NOTE.A3, NOTE.C4, NOTE.E4] },
    { root: NOTE.F2, notes: [NOTE.F3, NOTE.A3, NOTE.C4] },
  ];
  const melodyB = [
    NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.E5, NOTE.G5, null,
    NOTE.D5, NOTE.G5, NOTE.B5, NOTE.D6, NOTE.B5, NOTE.G5, NOTE.A5, NOTE.B5,
    NOTE.C6, NOTE.A5, NOTE.E5, NOTE.A5, NOTE.C6, NOTE.B5, NOTE.A5, NOTE.G5,
    NOTE.F5, NOTE.A5, NOTE.C6, NOTE.A5, NOTE.G5, NOTE.E5, NOTE.D5, NOTE.C5,
  ];
  const barsB = Math.ceil((dur - switchAt) / barB);
  for (let b = 0; b < barsB; b++) {
    const t0 = switchAt + b * barB;
    if (t0 >= dur - 1.2) break;
    const ch = chordsB[b % 4];
    addTone(buf, { start: t0, dur: beatB * 0.8, freq: midi(ch.root), type: "triangle", vol: 0.2, release: 0.04 });
    addTone(buf, { start: t0 + beatB * 1.5, dur: beatB * 0.45, freq: midi(ch.root), type: "triangle", vol: 0.14, release: 0.04 });
    addTone(buf, { start: t0 + beatB * 2, dur: beatB * 0.8, freq: midi(ch.root), type: "triangle", vol: 0.19, release: 0.04 });
    addTone(buf, { start: t0 + beatB * 3.5, dur: beatB * 0.45, freq: midi(ch.root + 7), type: "triangle", vol: 0.14, release: 0.04 });
    for (let i = 0; i < 8; i++) {
      addPluck(buf, t0 + i * (beatB / 2), ch.notes[i % 3] + (i >= 4 ? 12 : 0), beatB * 0.36, 0.05, "square", 0.125);
    }
    addKick(buf, t0, 0.2);
    addKick(buf, t0 + beatB * 2, 0.19);
    addSnare(buf, t0 + beatB, 0.085);
    addSnare(buf, t0 + beatB * 3, 0.085);
    for (let i = 0; i < 8; i++) addHat(buf, t0 + i * (beatB / 2), i % 2 ? 0.045 : 0.024);
    for (let i = 0; i < 8; i++) {
      const n = melodyB[(b % 4) * 8 + i];
      if (n === null) continue;
      addTone(buf, {
        start: t0 + i * (beatB / 2),
        dur: beatB * 0.7,
        freq: midi(n),
        type: "square",
        duty: 0.25,
        vol: 0.125,
        attack: 0.004,
        release: 0.04,
        decay: 2.5,
        vibrato: 0.004,
        vibratoRate: 6.5,
      });
    }
  }
  const end = dur - 1.2;
  addPadChord(buf, end, 1.1, [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5], 0.09, "triangle");
  [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((n, i) => addPluck(buf, end + i * 0.07, n, 0.5, 0.1, "square", 0.25));
  addKick(buf, end, 0.15);
  return buf;
}

function buildEp03Music() {
  const dur = TRACK_LENGTHS.ep03;
  const buf = makeBuf(dur);
  const switchAt = 14.4;

  // Section A: magical growth, 104 BPM, D major.
  const bpmA = 104;
  const beatA = 60 / bpmA;
  const barA = beatA * 4;
  const chordsA = [
    { root: NOTE.D3, notes: [NOTE.D4, NOTE.F4 + 1, NOTE.A4] }, // D major (F# = 66)
    { root: NOTE.B2, notes: [NOTE.B3, NOTE.D4, NOTE.F4 + 1] }, // B minor
    { root: NOTE.G2, notes: [NOTE.G3, NOTE.B3, NOTE.D4] },
    { root: NOTE.A2, notes: [NOTE.A3, NOTE.C4 + 1, NOTE.E4] },
  ];
  // fix F# midi values explicitly (F#4 = 66, F#5 = 78, C#5 = 73)
  chordsA[0].notes = [NOTE.D4, 66, NOTE.A4];
  chordsA[1].notes = [NOTE.B3, NOTE.D4, 66];
  chordsA[3].notes = [NOTE.A3, 73, NOTE.E4];
  const melodyA = [
    NOTE.D5, 66, NOTE.A5, 78, NOTE.A5, 66, NOTE.D5, null,
    NOTE.B4, NOTE.D5, 78, NOTE.B5, NOTE.A5, 78, NOTE.D5, null,
    NOTE.G5, NOTE.B5, NOTE.D6, NOTE.B5, NOTE.G5, NOTE.A5, NOTE.B5, null,
    NOTE.A5, 73, NOTE.E5, NOTE.A5, 73, NOTE.E5, NOTE.D5, null,
  ];
  const barsA = Math.floor((switchAt - 0.4) / barA);
  for (let b = 0; b < barsA; b++) {
    const t0 = b * barA;
    const ch = chordsA[b % 4];
    const big = t0 > 8.2; // growth burst section
    addTone(buf, { start: t0, dur: beatA * 1.6, freq: midi(ch.root), type: "triangle", vol: big ? 0.24 : 0.17, release: 0.06 });
    addTone(buf, { start: t0 + beatA * 2, dur: beatA * 1.6, freq: midi(ch.root + 7), type: "triangle", vol: big ? 0.16 : 0.11, release: 0.06 });
    for (let i = 0; i < 8; i++) {
      const n = ch.notes[i % 3] + (i >= 4 ? 12 : 0);
      addPluck(buf, t0 + i * (beatA / 2), n, beatA * 0.36, big ? 0.065 : 0.05, "square", 0.125);
    }
    if (big) {
      addKick(buf, t0, 0.22);
      addKick(buf, t0 + beatA * 2, 0.2);
      addSnare(buf, t0 + beatA, 0.08);
      addSnare(buf, t0 + beatA * 3, 0.08);
    } else {
      addKick(buf, t0, 0.12);
      addKick(buf, t0 + beatA * 2, 0.1);
    }
    for (let i = 0; i < 8; i++) addHat(buf, t0 + i * (beatA / 2), i % 2 ? 0.035 : 0.018);
    for (let i = 0; i < 8; i++) {
      const n = melodyA[(b % 4) * 8 + i];
      if (n === null) continue;
      addTone(buf, {
        start: t0 + i * (beatA / 2),
        dur: beatA * 0.72,
        freq: midi(n),
        type: "square",
        duty: 0.25,
        vol: big ? 0.14 : 0.115,
        attack: 0.004,
        release: 0.045,
        decay: 2.4,
        vibrato: 0.004,
        vibratoRate: 6,
      });
    }
    // twinkly high arpeggio
    if (b % 2 === 0) {
      [NOTE.D6, 90, NOTE.A6, NOTE.D7].forEach((n, i) =>
        addTone(buf, { start: t0 + i * (beatA / 4), dur: beatA * 0.35, freq: midi(n), type: "triangle", vol: 0.05, release: 0.08, decay: 4 }),
      );
    }
  }
  // Growth rumble + sparkle run into the treehouse reveal
  addNoise(buf, { start: 8.4, dur: 3.2, vol: 0.11, lowpass: 0.12, attack: 0.2, release: 0.8, seed: 303 });
  addTone(buf, { start: 10.2, dur: 2.0, freq: 73, toFreq: 147, type: "triangle", vol: 0.13, attack: 0.1, release: 0.4, vibrato: 0.01, vibratoRate: 5 });
  [NOTE.D6, 90, NOTE.A6, NOTE.D7, NOTE.A6, NOTE.D7].forEach((n, i) =>
    addPluck(buf, 12.4 + i * 0.11, n, 0.28, 0.08, "triangle", 0.5),
  );

  // Section B: cozy night lullaby, 80 BPM, D major -> G -> A -> D.
  const bpmB = 80;
  const beatB = 60 / bpmB;
  const barB = beatB * 4;
  const chordsB = [
    { root: NOTE.D3, notes: [NOTE.D4, 66, NOTE.A4] },
    { root: NOTE.G2, notes: [NOTE.G3, NOTE.B3, NOTE.D4] },
    { root: NOTE.A2, notes: [NOTE.A3, 73, NOTE.E4] },
    { root: NOTE.D3, notes: [NOTE.D4, 66, NOTE.A4] },
  ];
  const lullaby = [
    NOTE.A5, null, 78, NOTE.A5, NOTE.D6, null, NOTE.A5, null,
    NOTE.B5, null, NOTE.G5, NOTE.B5, NOTE.D6, null, NOTE.B5, null,
    NOTE.A5, null, NOTE.E5, NOTE.A5, 73, null, NOTE.E5, null,
    NOTE.D5, NOTE.F5 + 1, NOTE.A5, NOTE.D6, NOTE.A5, 78, NOTE.D5, null,
  ];
  const barsB = Math.ceil((dur - switchAt) / barB);
  for (let b = 0; b < barsB; b++) {
    const t0 = switchAt + b * barB;
    if (t0 >= dur - 1.2) break;
    const ch = chordsB[b % 4];
    addPadChord(buf, t0, barB * 1.02, ch.notes, 0.085, "triangle");
    addTone(buf, { start: t0, dur: beatB * 2, freq: midi(ch.root), type: "sine", vol: 0.14, attack: 0.04, release: 0.25 });
    addTone(buf, { start: t0 + beatB * 2, dur: beatB * 1.8, freq: midi(ch.root + 7), type: "triangle", vol: 0.075, release: 0.25 });
    for (let i = 0; i < 8; i++) {
      const n = lullaby[(b % 4) * 8 + i];
      if (n === null) continue;
      addTone(buf, {
        start: t0 + i * (beatB / 2),
        dur: beatB * 0.95,
        freq: midi(n),
        type: "triangle",
        vol: 0.115,
        attack: 0.012,
        release: 0.14,
        decay: 1.7,
        vibrato: 0.005,
        vibratoRate: 4.5,
      });
    }
    [NOTE.D6, 90, NOTE.A6].forEach((n, i) =>
      addTone(buf, { start: t0 + i * beatB * 1.2, dur: 0.35, freq: midi(n), type: "sine", vol: 0.035, release: 0.15, decay: 5 }),
    );
    for (let i = 0; i < 8; i++) addHat(buf, t0 + i * (beatB / 2) + 0.03, i % 2 ? 0.018 : 0.01, 0.035);
  }
  const end = dur - 1.2;
  addPadChord(buf, end, 1.1, [NOTE.D4, 66, NOTE.A4, NOTE.D5], 0.09, "triangle");
  [NOTE.D5, 78, NOTE.A5, NOTE.D6].forEach((n, i) => addPluck(buf, end + i * 0.08, n, 0.5, 0.09, "triangle", 0.5));
  addKick(buf, end, 0.13);
  return buf;
}

// ---------------------------------------------------------------------------
// 8-BIT SOUND EFFECTS
// ---------------------------------------------------------------------------

const sfxBuilders = {
  pop(buf) {
    addTone(buf, { start: 0, dur: 0.085, freq: 520, toFreq: 1040, type: "square", duty: 0.25, vol: 0.5, release: 0.03, decay: 5 });
  },
  jump(buf) {
    addTone(buf, { start: 0, dur: 0.19, freq: 300, toFreq: 760, type: "square", duty: 0.25, vol: 0.45, release: 0.04, decay: 2 });
  },
  boing(buf) {
    addTone(buf, { start: 0, dur: 0.42, freq: 170, toFreq: 460, type: "triangle", vol: 0.6, release: 0.12, vibrato: 0.08, vibratoRate: 18, decay: 2.5 });
    addTone(buf, { start: 0.06, dur: 0.36, freq: 85, toFreq: 230, type: "sine", vol: 0.35, release: 0.12, vibrato: 0.08, vibratoRate: 18, decay: 3 });
  },
  whoosh(buf) {
    addNoise(buf, { start: 0, dur: 0.3, vol: 0.7, lowpass: 0.15, toLowpass: 0.85, attack: 0.09, release: 0.14, seed: 71 });
  },
  impact(buf) {
    addTone(buf, { start: 0, dur: 0.24, freq: 150, toFreq: 42, type: "triangle", vol: 0.75, release: 0.1, decay: 9 });
    addNoise(buf, { start: 0, dur: 0.13, vol: 0.45, lowpass: 0.22, release: 0.09, seed: 12 });
  },
  crunch(buf) {
    [0, 0.08, 0.16].forEach((s, i) =>
      addNoise(buf, { start: s, dur: 0.09, vol: 0.55 - i * 0.08, lowpass: 0.5, attack: 0.002, release: 0.06, seed: 55 + i * 17 }),
    );
    addTone(buf, { start: 0.02, dur: 0.2, freq: 130, toFreq: 70, type: "square", duty: 0.25, vol: 0.2, release: 0.08 });
  },
  sparkle(buf) {
    [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7, NOTE.G6, NOTE.C7].forEach((n, i) =>
      addTone(buf, { start: i * 0.055, dur: 0.2, freq: midi(n), type: "triangle", vol: 0.5, release: 0.08, decay: 4 }),
    );
  },
  heart(buf) {
    [NOTE.E5, NOTE.A5, NOTE.C6 + 0].forEach((n, i) =>
      addTone(buf, { start: i * 0.13, dur: 0.32, freq: midi(n), type: "sine", vol: 0.45, attack: 0.02, release: 0.18, decay: 2 }),
    );
  },
  sad(buf) {
    [NOTE.A4, NOTE.F4, NOTE.D4, NOTE.C4].forEach((n, i) =>
      addTone(buf, { start: i * 0.14, dur: 0.26, freq: midi(n), type: "triangle", vol: 0.55, attack: 0.01, release: 0.1, decay: 2, vibrato: 0.01, vibratoRate: 5 }),
    );
  },
  snap(buf) {
    addNoise(buf, { start: 0, dur: 0.08, vol: 0.65, lowpass: 0.95, attack: 0.001, release: 0.06, seed: 91 });
    addTone(buf, { start: 0, dur: 0.22, freq: 900, toFreq: 160, type: "square", duty: 0.25, vol: 0.42, release: 0.08, decay: 5 });
  },
  splash(buf) {
    addNoise(buf, { start: 0, dur: 0.34, vol: 0.65, lowpass: 0.35, toLowpass: 0.9, attack: 0.01, release: 0.2, seed: 34 });
    [0.1, 0.17, 0.24].forEach((s, i) =>
      addTone(buf, { start: s, dur: 0.09, freq: 700 + i * 180, toFreq: 1200 + i * 220, type: "triangle", vol: 0.22, release: 0.04 }),
    );
  },
  grow(buf) {
    addTone(buf, { start: 0, dur: 0.95, freq: 140, toFreq: 700, type: "square", duty: 0.25, vol: 0.35, attack: 0.04, release: 0.15, vibrato: 0.03, vibratoRate: 9 });
    addTone(buf, { start: 0, dur: 0.95, freq: 70, toFreq: 350, type: "triangle", vol: 0.4, attack: 0.04, release: 0.15, vibrato: 0.03, vibratoRate: 9 });
  },
  rumble(buf) {
    addNoise(buf, { start: 0, dur: 1.0, vol: 0.7, lowpass: 0.08, attack: 0.12, release: 0.4, seed: 404 });
    addTone(buf, { start: 0, dur: 0.95, freq: 46, toFreq: 38, type: "triangle", vol: 0.6, attack: 0.08, release: 0.35, vibrato: 0.04, vibratoRate: 11 });
  },
  fanfare(buf) {
    const notes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6];
    notes.forEach((n, i) =>
      addTone(buf, { start: i * 0.11, dur: i === notes.length - 1 ? 0.6 : 0.16, freq: midi(n), type: "square", duty: 0.25, vol: 0.42, release: 0.06, decay: i === notes.length - 1 ? 2.5 : 1, vibrato: 0.005, vibratoRate: 6 }),
    );
    addPadChord(buf, 0.55, 0.7, [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5], 0.35, "triangle");
  },
  twinkle(buf) {
    [NOTE.G6, NOTE.C7, NOTE.E7].forEach((n, i) =>
      addTone(buf, { start: i * 0.06, dur: 0.26, freq: midi(n), type: "sine", vol: 0.5, release: 0.14, decay: 3 }),
    );
  },
};

// ---------------------------------------------------------------------------
// BUILD ALL
// ---------------------------------------------------------------------------

console.log("Generating original chiptune tracks + SFX into public/audio/ ...");
writeWav("music-ep01.wav", buildEp01Music(), 0.86);
writeWav("music-ep02.wav", buildEp02Music(), 0.86);
writeWav("music-ep03.wav", buildEp03Music(), 0.86);

const sfxLengths = {
  pop: 0.12,
  jump: 0.24,
  boing: 0.48,
  whoosh: 0.34,
  impact: 0.3,
  crunch: 0.32,
  sparkle: 0.5,
  heart: 0.62,
  sad: 0.72,
  snap: 0.28,
  splash: 0.42,
  grow: 1.05,
  rumble: 1.1,
  fanfare: 1.35,
  twinkle: 0.5,
};
for (const [name, build] of Object.entries(sfxBuilders)) {
  const buf = makeBuf(sfxLengths[name] ?? 0.5);
  build(buf);
  writeWav(`sfx-${name}.wav`, buf, 0.8);
}
console.log("Done.");
