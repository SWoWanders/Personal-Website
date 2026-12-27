/* Gus & Wendell's records, for swow.ca: the music engines.
   The Christmas and jazz engines are the show's own (repo SWoWanders/Gus-and-Wendall: src/xmas.js, src/xmas2.js, src/p5.js),
   copied here so the website can play the records on its own; the rest is new (see below). Free, no services, no keys. */
(function () {
"use strict";
let AC = null, master = null, musicGain = null, sfxGain = null;
const store = { get: (k, d) => d }, diag = () => {}, MUSIC = {}, SHOW = {}, stopMusic = () => {};
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tone(freq, dur, type = 'sine', vol = .2, when = 0, dest = sfxGain, glide) {
  if (!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
}
function noise(dur, vol = .2, when = 0, filt = 2000, type = 'lowpass', dest = sfxGain) {
  if (!AC) return; const t = AC.currentTime + when, n = AC.createBufferSource(), b = AC.createBuffer(1, Math.ceil(AC.sampleRate * dur), AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = filt; const g = AC.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  n.connect(f); f.connect(g); g.connect(dest); n.start(t);
}

const CLASSICAL = [
  { title: 'Ode to Joy', composer: 'Beethoven', bpm: 104, notes: [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2], [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, .5], [60, 2]] },
  { title: 'Für Elise', composer: 'Beethoven', bpm: 150, notes: [[76, .5], [75, .5], [76, .5], [75, .5], [76, .5], [71, .5], [74, .5], [72, .5], [69, 1.5], [60, .5], [64, .5], [69, .5], [71, 1.5], [64, .5], [68, .5], [71, .5], [72, 1.5], [64, .5], [76, .5], [75, .5], [76, .5], [75, .5], [76, .5], [71, .5], [74, .5], [72, .5], [69, 1.5], [60, .5], [64, .5], [69, .5], [71, 1.5], [64, .5], [72, .5], [71, .5], [69, 2]] },
  { title: 'A Little Night Music', composer: 'Mozart', bpm: 128, notes: [[67, 1], [0, .5], [62, .5], [67, 1], [0, .5], [62, .5], [67, .5], [62, .5], [67, .5], [71, .5], [74, 2], [72, 1], [0, .5], [69, .5], [72, 1], [0, .5], [69, .5], [72, .5], [69, .5], [66, .5], [69, .5], [62, 2]] },
  { title: 'Minuet in G', composer: 'Petzold', bpm: 132, notes: [[74, 1], [67, .5], [69, .5], [71, .5], [72, .5], [74, 1], [67, 1], [67, 1], [76, 1], [72, .5], [74, .5], [76, .5], [78, .5], [79, 1], [67, 1], [67, 1], [72, 1], [74, .5], [72, .5], [71, .5], [69, .5], [71, 1], [72, .5], [71, .5], [69, .5], [67, .5], [66, 1], [67, .5], [69, .5], [71, .5], [67, .5], [69, 3]] },
  { title: 'Twelve Variations (theme)', composer: 'Mozart', bpm: 112, notes: [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]] }
];
// ============================================================================
// "A TEASPOON CHRISTMAS" by The Teaspoon Trio: Wendell's quiet jazz Christmas record. Eight tracks, four a side,
// taking turns between jazz versions of public-domain carols and tunes written for this record. Played live in the
// browser, like the trio's other record: electric piano, upright bass, brushes, with a vibraphone guest, and here and
// there sleigh bells, church bells, a celesta, and a soft choir of angels.
// Each track: an intro, the tune (the "head"), a chorus of made-up playing over the same chords, the tune again, and
// a little ending. Melodies are [midi note or null for a rest, beats]; chords are one or two per bar.
// The carols: Jingle Bells (J. L. Pierpont, 1857), Silent Night (F. X. Gruber, 1818), Deck the Hall (traditional
// Welsh), O Christmas Tree (traditional German). All public domain; these arrangements are original.
// ============================================================================
const XM_QUAL = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 69: [0, 4, 7, 9, 14],
  maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], sus: [0, 5, 7, 10] };
const XM_ROOT = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const xmChord = s => { const m = /^([A-G](?:#|b)?)(.*)$/.exec(s); return XM_QUAL[m[2]].map(x => 48 + XM_ROOT[m[1]] + x); };   // root in the octave below middle C
const XM_TRACKS = [
  // ---------------- SIDE A ----------------
  { title: 'Jingle Bells', bpm: 104, beats: 4, swing: .3, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'sleigh', rep: 'carol',
    prog: ['Fmaj7', 'F6', 'Fmaj7', 'F6', 'Bbmaj7', 'Fmaj7', 'G7', 'C7', 'Fmaj7', 'F6', 'Fmaj7', 'F6', 'Bbmaj7', 'Fmaj7 D7', 'Gm7 C7', 'F6'],
    mel: [[69, 1], [69, 1], [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [72, 1], [65, 1.5], [67, .5], [69, 4],
      [70, 1], [70, 1], [70, 1.5], [70, .5], [70, 1], [69, 1], [69, 1], [69, .5], [69, .5], [69, 1], [67, 1], [67, 1], [69, 1], [67, 2], [72, 2],
      [69, 1], [69, 1], [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [72, 1], [65, 1.5], [67, .5], [69, 4],
      [70, 1], [70, 1], [70, 1], [70, 1], [70, 1], [69, 1], [69, 1], [69, .5], [69, .5], [72, 1], [72, 1], [70, 1], [67, 1], [65, 4]] },
  { title: 'Frost on the Window', bpm: 66, beats: 4, swing: .15, lead: 'vib', solo: 'rhodes', bass: 'two', bells: 'church', ballad: true, rep: 'mine',   // written for this record
    prog: ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Em7', 'A7', 'Dm9', 'G13', 'Cmaj7', 'C7', 'Fmaj7', 'Fm6', 'Em7', 'A7', 'Dm7 G7', 'C69'],
    mel: [[76, 1.5], [74, .5], [72, 2], [72, 1], [69, 1], [67, 2], [65, 1.5], [69, .5], [72, 2], [71, 4],
      [71, 1.5], [69, .5], [67, 2], [73, 1], [72, 1], [69, 2], [74, 1.5], [72, .5], [69, 2], [67, 4],
      [76, 1.5], [74, .5], [72, 2], [70, 1], [72, 1], [76, 2], [77, 1.5], [76, .5], [72, 2], [80, 1], [77, 1], [74, 2],
      [74, 1.5], [72, .5], [71, 2], [73, 1], [76, 1], [79, 2], [77, 1], [76, 1], [74, 1], [71, 1], [72, 4]] },
  { title: 'Silent Night', bpm: 78, beats: 3, swing: 0, lead: 'vib', solo: 'rhodes', bass: 'waltz', bells: 'angels', ballad: true, rep: 'carol',
    prog: ['Cmaj7', 'C6', 'Cmaj7', 'C6', 'G7', 'G7', 'Cmaj7', 'C6', 'Fmaj7', 'F6', 'Cmaj7', 'Am7', 'Fmaj7', 'F6', 'Cmaj7', 'Am7', 'G7', 'G7', 'C6', 'Am7', 'Dm7', 'G7', 'C69', 'C69'],
    mel: [[67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
      [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3],
      [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1], [67, 1], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 3], [null, 3]] },
  { title: 'Byward Sleigh Ride', bpm: 138, beats: 4, swing: .34, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'sleigh', rep: 'mine',   // written for this record
    prog: ['G6', 'Em7', 'Am7', 'D7', 'G6', 'Em7', 'Am7 D7', 'G6', 'Cmaj7', 'Cm6', 'Bm7', 'E7', 'Am7', 'D7', 'Am7 D7', 'G6'],
    mel: [[74, 1], [71, .5], [74, .5], [76, 2], [74, 1], [71, .5], [74, .5], [76, 2], [72, 1], [76, 1], [79, 1], [76, 1], [74, 3], [null, 1],
      [74, 1], [71, .5], [74, .5], [76, 2], [79, 1], [78, .5], [76, .5], [74, 2], [72, 1], [69, 1], [74, 1], [72, 1], [71, 3], [null, 1],
      [76, 1], [79, .5], [76, .5], [72, 2], [75, 1], [72, .5], [69, .5], [75, 2], [74, 1], [71, .5], [74, .5], [78, 1], [76, 1], [80, 3], [null, 1],
      [76, 1], [72, 1], [69, 1], [72, 1], [74, 1], [78, 1], [81, 2], [79, .5], [78, .5], [76, .5], [74, .5], [72, 1], [69, 1], [67, 4]] },
  // ---------------- SIDE B ----------------
  { title: 'Deck the Hall', bpm: 120, beats: 4, swing: .3, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'sleigh', rep: 'carol',
    prog: ['Cmaj7', 'Dm7 G7', 'Dm7 G7', 'Cmaj7', 'Cmaj7', 'Dm7 G7', 'Dm7 G7', 'C6', 'Dm7 G7', 'Em7 A7', 'Dm7 D7', 'G7', 'Cmaj7', 'Dm7 G7', 'Fmaj7 G7', 'C69'],
    mel: [[67, 1.5], [65, .5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, .5], [64, .5], [65, .5], [62, .5], [64, 1.5], [62, .5], [60, 1], [59, 1], [60, 2],
      [67, 1.5], [65, .5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, .5], [64, .5], [65, .5], [62, .5], [64, 1.5], [62, .5], [60, 1], [59, 1], [60, 2],
      [62, 1.5], [64, .5], [65, 1], [62, 1], [64, 1.5], [65, .5], [67, 1], [62, 1], [64, .5], [66, .5], [67, 1], [69, .5], [71, .5], [72, 1], [71, 1], [69, 1], [67, 2],
      [67, 1.5], [65, .5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [69, .5], [69, .5], [69, .5], [69, .5], [67, 1.5], [65, .5], [64, 1], [62, 1], [60, 2]] },
  { title: 'Tinsel and Tea', bpm: 112, beats: 4, swing: 0, lead: 'celesta', solo: 'rhodes', bass: 'bossa', bells: 'celesta', bossa: true, rep: 'mine',   // written for this record
    prog: ['Fmaj9', 'Fmaj9', 'Gm9', 'C9', 'Am7', 'D7', 'Gm7', 'C7', 'Fmaj9', 'F7', 'Bbmaj7', 'Bbm6', 'Am7', 'D7', 'Gm7 C7', 'F69'],
    mel: [[72, 1.5], [69, .5], [72, 1], [74, 1], [76, 4], [74, 1.5], [70, .5], [74, 1], [76, 1], [77, 2], [74, 2], [76, 1.5], [72, .5], [69, 2], [null, 4], [74, 1.5], [70, .5], [74, 1], [72, 1], [70, 4],
      [72, 1.5], [69, .5], [72, 1], [74, 1], [76, 4], [75, 1.5], [72, .5], [75, 1], [76, 1], [77, 2], [74, 2], [73, 1.5], [70, .5], [73, 1], [74, 1], [76, 2], [72, 2], [74, 1], [72, 1], [70, 1], [67, 1], [65, 4]] },
  { title: 'O Christmas Tree', bpm: 92, beats: 3, swing: .25, lead: 'rhodes', solo: 'vib', bass: 'waltz', bells: 'none', rep: 'carol', pickup: [[60, 1]],
    prog: ['Fmaj7', 'F6', 'C7', 'F6', 'Fmaj7', 'F6', 'C7', 'F6', 'Fmaj7', 'C7', 'C7', 'Fmaj7', 'Fmaj7', 'F6', 'C7', 'F6'],
    mel: [[65, .75], [65, .25], [65, 1.5], [67, .5], [69, .75], [69, .25], [69, 1.5], [69, .5], [67, .5], [69, .5], [70, 1], [64, 1], [67, 1], [65, 1], [60, 1],
      [65, .75], [65, .25], [65, 1.5], [67, .5], [69, .75], [69, .25], [69, 1.5], [69, .5], [67, .5], [69, .5], [70, 1], [64, 1], [67, 1], [65, 2],
      [72, 1], [72, .5], [69, .5], [74, 1], [72, 1], [72, .5], [70, .5], [70, 1], [70, 1], [70, .5], [67, .5], [72, 1], [70, 1], [70, .5], [69, .5], [69, 1],
      [65, .75], [65, .25], [65, 1.5], [67, .5], [69, .75], [69, .25], [69, 1.5], [69, .5], [67, .5], [69, .5], [70, 1], [64, 1], [67, 1], [65, 2]] },
  { title: 'Candle in the Window', bpm: 60, beats: 4, swing: .12, lead: 'vib', solo: 'rhodes', bass: 'two', bells: 'midnight', ballad: true, rep: 'mine',   // written for this record; ends at midnight
    prog: ['Dmaj7', 'Bm7', 'Em7', 'A7', 'F#m7', 'B7', 'Em9', 'A13', 'Dmaj7', 'D7', 'Gmaj7', 'Gm6', 'F#m7', 'B7', 'Em7 A7', 'D69'],
    mel: [[78, 2], [76, 1], [74, 1], [73, 2], [71, 2], [74, 1.5], [71, .5], [67, 2], [69, 4], [null, 1], [73, 1], [76, 1], [78, 1], [80, 2], [78, 1], [75, 1], [78, 1.5], [76, .5], [74, 2], [73, 4],
      [78, 2], [76, 1], [74, 1], [72, 2], [78, 2], [79, 2], [76, 1], [74, 1], [79, 1.5], [77, .5], [74, 2], [78, 1.5], [76, .5], [74, 2], [75, 1], [78, 1], [81, 2], [79, 1], [78, 1], [76, 1], [73, 1], [74, 4]] }
];
XM_TRACKS.forEach((t, i) => t.side = i < 4 ? 'A' : 'B');

const xmLiveAC = () => AC;          // the show's own audio context (p5.js)
const XMAS = (() => {
  let AC = null, DEST = null;            // (the show's audio, or an offline one when a track is rendered to a file)
  const live = () => { AC = xmLiveAC(); DEST = musicGain; };
  const X = { on: false, out: null, bus: null, timer: null, ev: [], at: 0, t0: 0, track: 0, gap: null, album: null, tracks: XM_TRACKS, to: XM_TRACKS.length, onEnd: null, name: 'A Teaspoon Christmas', runout: false, sideT0: 0, sideLen: 1, click: 0 };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function bus() {
    if (X.out && X.outCtx === AC) return; if (!AC) return; X.outCtx = AC;
    X.out = AC.createGain(); X.out.gain.value = 0;
    const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;      // off a record, across the room
    X.bus = AC.createGain(); X.bus.connect(hp); hp.connect(lp); lp.connect(X.out); X.out.connect(DEST);
    // a little room around it all: a short echo, low in the mix
    const dl = AC.createDelay(1), fb = AC.createGain(), wet = AC.createGain(); dl.delayTime.value = .19; fb.gain.value = .28; wet.gain.value = .16;
    X.bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(lp);
    X.vib = AC.createGain(); X.vib.connect(X.bus); const lfo = AC.createOscillator(), dep = AC.createGain(); lfo.frequency.value = 4.8; dep.gain.value = .18; lfo.connect(dep); dep.connect(X.vib.gain); lfo.start();
    X.nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = X.nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (g, t, a, p, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setTargetAtTime(.0001, t + a, dec); };
  function osc(type, f, t, d, p, a = .01, dec = .3, dest = X.bus, det = 0) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; env(g, t, a, p, dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + dec * 5 + .1); }
  function noise(t, type, f, dec, p, q = 1, dest = X.bus) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = X.nbuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, p, dec); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dec * 6 + .05); }
  const I = {
    rhodes(t, m, d, v) { const f = mtof(m); osc('sine', f, t, d, .1 * v, .006, Math.min(1.2, d * .9 + .2)); osc('triangle', f * 2, t, d, .018 * v, .002, .22); osc('sine', f * 3.01, t, d, .006 * v, .001, .08); },
    vib(t, m, d, v) { const f = mtof(m), ring = Math.max(d, .5);
      for (const [r, p, tc] of [[1, .14, .9], [4, .04, .2]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p * v, t + .003); g.gain.setTargetAtTime(.0001, t + .003, tc); g.gain.setTargetAtTime(.0001, t + ring, .3); o.connect(g); g.connect(X.vib); o.start(t); o.stop(t + ring + 1.6); }
      noise(t, 'bandpass', Math.min(6000, f * 6), .012, .015 * v, 1.2); },
    celesta(t, m, d, v) { const f = mtof(m + 12); osc('sine', f, t, d, .07 * v, .002, .9); osc('sine', f * 4, t, d, .012 * v, .001, .15); osc('sine', f * 2.01, t, d, .015 * v, .001, .35); },
    bass(t, m, d, v) { osc('sine', mtof(m), t, d, .17 * v, .008, Math.min(.5, d * .7)); osc('triangle', mtof(m), t, d, .045 * v, .008, .14); },
    // a choir of angels: a few voices singing "aah", each a buzzy tone shaped by the mouth's resonances, with a slow swell and vibrato
    angels(t, ms, d, v) {
      const mix = AC.createGain(); mix.gain.value = 1; const fs = [[800, 8, 1], [1150, 9, .55], [2900, 12, .25]];
      for (const [f, q, gg] of fs) { const bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = gg; mix.connect(bp); bp.connect(g); g.connect(X.bus); }
      for (const m of ms) for (const det of [-7, 6]) {
        const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), dg = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
        lfo.frequency.value = 5 + Math.random(); dg.gain.value = 6; lfo.connect(dg); dg.connect(o.detune);
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * v, t + d * .4); g.gain.setTargetAtTime(.0001, t + d * .8, .5);
        o.connect(g); g.connect(mix); o.start(t); lfo.start(t); o.stop(t + d + 2.5); lfo.stop(t + d + 2.5); }
    },
    // a church bell far off: a bell's out-of-tune overtones (the hum a whole octave down, the minor third), ringing a long time
    church(t, m, v) { const f = mtof(m); for (const [r, p, dec] of [[.5, .05, 4], [1, .07, 3], [1.19, .04, 2.4], [1.5, .03, 2], [2, .03, 1.6], [2.74, .015, 1], [3.76, .008, .6]]) osc('sine', f * r, t, .1, p * v, .003, dec); },
    // sleigh bells: a cluster of tiny jingles, shaken in time
    sleigh(t, v) { for (let k = 0; k < 4; k++) { const dt = k * .011 + Math.random() * .008; noise(t + dt, 'bandpass', 5200 + Math.random() * 3800, .05 + Math.random() * .04, .05 * v, 14); } noise(t, 'highpass', 8000, .06, .02 * v); }
  };
  const D = { brush(t, v) { noise(t, 'bandpass', 3000, .16, .06 * v, .5); }, ride(t, v) { noise(t, 'highpass', 5800, .2, .03 * v); },
    swish(t, dur, v) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = X.nbuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(1800, t); fl.frequency.linearRampToValueAtTime(3200, t + dur); fl.Q.value = .6;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.02 * v, t + dur * .35); g.gain.linearRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(X.bus); s.start(t, Math.random()); s.stop(t + dur + .05); },
    rim(t, v) { noise(t, 'bandpass', 2400, .03, .06 * v, 2.5); } };

  // ---- one track, laid out as events in beats ----
  function build(T, seed) {
    let s = seed >>> 0 || 1; const R = () => ((s = (s ^ (s << 13)) >>> 0, s = (s ^ (s >>> 17)) >>> 0, s = (s ^ (s << 5)) >>> 0) / 4294967296);
    const ev = [], B = T.beats, bars = T.prog.length, add = (b, f) => ev.push([b, f]);
    const chordsAt = bar => { const parts = T.prog[bar % bars].split(' '); return parts.map((c, k) => ({ at: k * B / parts.length, len: B / parts.length, notes: xmChord(c) })); };
    // the rhythm section for one pass through the chords, starting at beat b0
    const section = (b0, nb, opt = {}) => { for (let bar = 0; bar < nb; bar++) for (const C of chordsAt(bar)) {
      const b = b0 + bar * B + C.at, cn = C.notes, root = cn[0] - 12, voic = cn.slice(1).map(m => m + 12);
      // comping on the electric piano
      if (T.ballad) add(b, t => voic.forEach((m, k) => I.rhodes(t + k * .02, m, C.len * T.spb * .9, .35)));
      else if (B === 3) { add(b + 1, t => voic.forEach(m => I.rhodes(t, m, T.spb * .8, .3))); add(b + 2, t => voic.forEach(m => I.rhodes(t, m, T.spb * .8, .25))); }
      else if (T.bossa) { for (const o of [0, 1.5, 3]) if (o < C.len) add(b + o, t => voic.forEach(m => I.rhodes(t, m, T.spb * .7, .26))); }
      else { add(b, t => voic.forEach(m => I.rhodes(t, m, T.spb * .9, .28))); if (C.len > 2) add(b + 1.5, t => voic.forEach(m => I.rhodes(t, m, T.spb * .5, .22))); }
      // the bass
      if (T.bass === 'walk') for (let k = 0; k < C.len; k++) { const nxt = chordsAt(bar + (C.at + C.len >= B ? 1 : 0))[C.at + C.len >= B ? 0 : 1] || chordsAt(bar + 1)[0], w = [root, root + (cn[1] - cn[0]), root + 7, nxt.notes[0] - 12 + (R() < .5 ? 1 : -1)];
        add(b + k, t => I.bass(t, w[(k + (C.at ? 2 : 0)) % 4], T.spb * .9, .85)); }
      if (T.bass === 'two') { add(b, t => I.bass(t, root, T.spb * 1.8, .8)); if (C.len > 2) add(b + 2, t => I.bass(t, root + 7, T.spb * 1.8, .7)); }
      if (T.bass === 'waltz') add(b, t => I.bass(t, root, T.spb * 2.6, .85));
      if (T.bass === 'bossa') { add(b, t => I.bass(t, root, T.spb * 1.3, .75)); if (C.len > 2) { add(b + 1.5, t => I.bass(t, root + 7, T.spb * .45, .6)); add(b + 2, t => I.bass(t, root + 7, T.spb * 1.3, .7)); add(b + 3.5, t => I.bass(t, root, T.spb * .45, .6)); } }
      // drums: brushes, very soft
      if (C.at === 0) {
        if (T.bossa) { for (const o of [0, 1.5, 3, 4 - .5]) add(b + o, t => D.rim(t, .8)); for (let o = 0; o < 4; o += .5) add(b + o, t => noise(t, 'highpass', 7500, .03, .025)); }
        else { add(b, t => D.swish(t, T.spb * (B === 3 ? 2.8 : 1.9), T.ballad ? .6 : 1)); if (B === 4) { add(b + 2, t => D.swish(t, T.spb * 1.9, T.ballad ? .6 : 1)); add(b + 1, t => D.brush(t, T.ballad ? .6 : 1)); add(b + 3, t => D.brush(t, T.ballad ? .6 : 1)); }
          for (let k = 0; k < B; k++) add(b + k, t => D.ride(t, (T.ballad ? .5 : .8) * (k ? .8 : 1))); if (!T.ballad && B === 4) { add(b + 1.5, t => D.ride(t, .45)); add(b + 3.5, t => D.ride(t, .45)); } }
        // the Christmas touches
        if (T.bells === 'sleigh' && !opt.quiet) for (let k = 0; k < B; k++) add(b + k, t => I.sleigh(t, k % 2 ? .6 : 1));
        if (T.bells === 'angels' && opt.angels) add(b, t => I.angels(t, cn.slice(1, 4).map(m => m + 12), T.spb * B * 1.1, .8));
        if (T.bells === 'celesta' && bar % 4 === 3) add(b + 2, t => I.celesta(t, cn[cn.length - 1] + 12, T.spb, .7));
      } } };
    const swingB = b => (Math.abs(b % 1 - .5) < .01 ? b + T.swing * .33 : b);
    const melody = (b0, lead, vol) => { let b = b0; for (const [m, d] of T.mel) { if (m != null) { const mm = m, dd = d; add(swingB(b), t => I[lead](t, mm, dd * T.spb, vol)); } b += d; } };
    // a chorus of made-up playing: chord tones and notes of the scale, mostly stepping, now and then a leap or a rest
    const solo = (b0, lead) => { let deg = 0, last = 72; for (let bar = 0; bar < bars; bar++) for (const C of chordsAt(bar)) {
      const tones = []; for (let o = 0; o < 3; o++) C.notes.forEach(n => tones.push(n + 12 * (o + 1))); const pool = tones.filter(n => n >= 64 && n <= 84).sort((a, b) => a - b);
      const step = T.ballad || B === 3 ? 1 : .5; for (let k = 0; k < C.len; k += step) { if (R() < (k ? (T.ballad ? .45 : .35) : .1)) continue;
        let i = pool.findIndex(n => n >= last); if (i < 0) i = pool.length - 1; i = Math.max(0, Math.min(pool.length - 1, i + Math.round((R() - .5) * 3))); last = pool[i];
        const nn = last, len = step * (R() < .3 ? 2 : 1); add(swingB(b0 + bar * B + C.at + k), t => I[lead](t, nn, len * T.spb, .8)); } } };
    // the form: 2-bar intro, the tune, a chorus of solo, the tune again, a little ending
    const pick = (T.pickup || []).reduce((a, [, d]) => a + d, 0), intro = 2 * B, head1 = intro + pick, len = bars * B;
    section(0, 2, { quiet: true });
    if (T.bells === 'church' || T.bells === 'midnight') { add(0, t => I.church(t, 55, .9)); add(B, t => I.church(t, 50, .8)); }
    if (T.bells === 'sleigh') for (let k = 0; k < 2 * B; k += .5) add(k, t => I.sleigh(t, k % 1 ? .4 : .8));
    let b = intro; for (const [m, d] of T.pickup || []) { add(b, t => I[T.lead](t, m, d * T.spb, .9)); b += d; }
    section(head1, bars); melody(head1, T.lead, 1);
    // one chorus of solo on a slow one; on a quicker one, the vibraphone takes a chorus and then the piano does
    const nSolo = T.ballad || T.bpm < 100 ? 1 : 2; for (let k = 0; k < nSolo; k++) { section(head1 + (1 + k) * len, bars, { angels: true }); solo(head1 + (1 + k) * len, k ? T.lead : T.solo); }
    section(head1 + (1 + nSolo) * len, bars, { angels: true }); melody(head1 + (1 + nSolo) * len, T.lead, 1);
    const end = head1 + (2 + nSolo) * len, last = xmChord(T.prog[bars - 1].split(' ').pop());
    add(end, t => { last.slice(1).forEach((m, k) => I.rhodes(t + k * .06, m + 12, T.spb * B * 2, .35)); I.bass(t, last[0] - 12, T.spb * B * 2, .8); D.swish(t, T.spb * B, .5); });
    add(end + .5, t => I[T.lead](t, last[last.length - 1] + 24, T.spb * B * 2, .7));
    if (T.bells === 'sleigh') for (let k = 0; k < 4; k++) add(end + k * .5, t => I.sleigh(t, 1 - k * .2));
    if (T.bells === 'angels' || T.bells === 'midnight') add(end, t => I.angels(t, last.slice(1, 4).map(m => m + 12), T.spb * B * 2.2, 1));
    if (T.bells === 'church') add(end + 1, t => I.church(t, 48, .9));
    if (T.bells === 'midnight') for (let k = 0; k < 12; k++) add(end + B * 2 + k * 2.2, t => I.church(t, 45, .9 - k * .03));   // the clock strikes twelve
    if (T.bells === 'celesta') add(end + 1, t => [last[0] + 24, last[1] + 24, last[2] + 24, last[0] + 36].forEach((m, k) => I.celesta(t + k * .14, m, T.spb, .7)));
    ev.sort((a, b) => a[0] - b[0]);
    return { ev, beats: end + B * 2 + (T.bells === 'midnight' ? 28 : 0) };
  }
  function crackle(t, n = 3) { for (let k = 0; k < n; k++) noise(t + Math.random() * .3, 'highpass', 2500 + Math.random() * 3000, .006, .02 + Math.random() * .03); }
  function startTrack(i) {
    const T = X.tracks[i];
    if (!T || i >= X.to) {
      // the end of what was asked for: a side played on its own keeps turning, the needle ticking round the run-out groove,
      // until someone lifts the arm (onEnd says so); otherwise the record simply stops
      if (X.onEnd) { const f = X.onEnd; X.onEnd = null; X.runout = true; X.click = 0; diag(`${X.name}: the end of side ${(X.tracks[i - 1] || {}).side}`); try { f(); } catch (e) {} return; }
      stop(); MUSIC.playing = null; diag(`${X.name}: the record is finished`); return;
    }
    T.spb = 60 / T.bpm; const L = build(T, 12345 + i); X.track = i; X.ev = L.ev; X.at = 0; X.t0 = AC.currentTime + .2; X.endT = X.t0 + L.beats * T.spb; X.T = T;
    diag(`${X.name}, side ${T.side}, track ${X.tracks.filter((t, k) => k <= i && t.side === T.side).length}: "${T.title}"`);
  }
  // how long a run of tracks lasts (for the tone arm's slow creep across the record)
  function runLength(from, to) { let s = 0; for (let i = from; i < to; i++) { const T = X.tracks[i]; s += build(T, 1).beats * 60 / T.bpm + 3.4; } return s; }
  function tick() {
    if (!X.on || !AC) return;
    const now = AC.currentTime, T = X.T;
    if (X.runout) { if (now >= X.click) { X.click = now + 1.8; noise(now + .02, 'highpass', 1800, .02, .05); crackle(now + .05, 2); } return; }      // tick... tick... round the run-out groove
    if (X.gap) { if (now >= X.gap) { X.gap = null; startTrack(X.track + 1); } else if (Math.random() < .3) crackle(now + .1, 1); return; }
    while (X.at < X.ev.length && X.t0 + X.ev[X.at][0] * T.spb < now + 1.6) { const [b, f] = X.ev[X.at++]; const t = Math.max(now + .02, X.t0 + b * T.spb); try { f(t); } catch (e) {} }
    if (Math.random() < .12) crackle(now + .2, 1);
    if (X.at >= X.ev.length && now > X.endT) { const nx = X.tracks[X.track + 1]; X.gap = now + (X.track + 1 >= X.to ? 2.2 : nx && nx.side !== T.side ? 7 : 3.2); }      // a short pause between tracks (longer while the record is turned over)
  }
  function start(fromTrack = 0, opts = {}) {
    live(); if (!AC) return; bus(); stop(true); X.on = true; X.runout = false;
    X.tracks = opts.tracks || XM_TRACKS; X.to = Math.min(opts.to ?? X.tracks.length, X.tracks.length); X.onEnd = opts.onEnd || null; X.name = opts.name || 'A Teaspoon Christmas';
    X.sideT0 = AC.currentTime; X.sideLen = runLength(fromTrack, X.to);
    X.out.gain.cancelScheduledValues(AC.currentTime); X.out.gain.setTargetAtTime(+store.get('volJ', .5) * .9, AC.currentTime, .6);
    crackle(AC.currentTime, 6); startTrack(fromTrack); X.timer = setInterval(tick, 100);
  }
  function stop(quick) { if (!AC) live(); X.on = false; X.gap = null; X.runout = false; X.onEnd = null; clearInterval(X.timer); X.timer = null; if (X.out && AC) { X.out.gain.cancelScheduledValues(AC.currentTime); X.out.gain.setTargetAtTime(0, AC.currentTime, quick ? .05 : .3); } }
  function level(v) { if (X.out && AC && X.on) X.out.gain.setTargetAtTime(v * .9, AC.currentTime, .3); }
  // render one track to an AudioBuffer, faster than real time (for making a preview file)
  // (website) a few seconds at a time, adding each stretch's notes just before it, so long tracks render quickly
  async function render(i, sr = 44100, tracks = XM_TRACKS, onProg, channels = 2) {
    const T = tracks[i]; T.spb = 60 / T.bpm; const L = build(T, 12345 + i), secs = L.beats * T.spb + 6;
    const off = new OfflineAudioContext(channels, Math.ceil(secs * sr), sr), keys = ['out', 'outCtx', 'bus', 'vib', 'nbuf'];
    const mine = { AC: off, DEST: off.destination, out: null }, swap = () => { const a = [AC, DEST], b = {}; for (const k of keys) b[k] = X[k]; AC = mine.AC; DEST = mine.DEST; for (const k of keys) X[k] = mine[k];
      return () => { for (const k of keys) mine[k] = X[k]; [AC, DEST] = a; for (const k of keys) X[k] = b[k]; }; };
    let back = swap(); bus(); X.out.gain.value = .9; back();
    let at = 0, ct = .2; const upTo = lim => { const back = swap(); try {
      while (at < L.ev.length && .3 + L.ev[at][0] * T.spb < lim) { const [b, f] = L.ev[at++]; try { f(.3 + b * T.spb); } catch (e) {} }
      for (; ct < Math.min(lim, secs); ct += .3) if (Math.random() < .12) crackle(ct, 1); } finally { back(); } };
    upTo(4); for (let t = 2; t < secs; t += 2) off.suspend(t).then(() => { upTo(t + 4); onProg && onProg(t / secs); off.resume(); });
    return await off.startRendering();
  }
  // how far through the side the needle is (0 to 1; 1 once it's in the run-out groove)
  function progress() { if (X.runout) return 1; if (!AC || !X.on) return 0; return Math.min(.97, (AC.currentTime - X.sideT0) / Math.max(1, X.sideLen)); }
  return { start, stop, level, render, progress, get on() { return X.on; }, get runout() { return X.runout; }, get track() { return X.tracks[X.track]; }, build };
})();
const XMAS_ALBUM = { title: 'A Teaspoon Christmas', band: 'The Teaspoon Trio' };
function playXmas(from = 0) { stopMusic(); SHOW.lastJazz = Date.now(); MUSIC.playing = { kind: 'jazz', piece: XMAS_ALBUM, prog: () => XMAS.progress() }; XMAS.start(from); return XMAS_ALBUM; }
// the Teaspoon Trio's Christmas records, by album: the tracks the engine plays for each
const XM_SETS = { j7: XM_TRACKS };
function xmSide(tracks, side) { const a = tracks.findIndex(t => t.side === side); let b = a; while (b < tracks.length && tracks[b].side === side) b++; return [a, b]; }
// play one of them: the whole record (both sides, a pause between to turn it over), or just one side (opts.side), which
// ends in the run-out groove and calls opts.onEnd
function playXmasAlbum(al, opts = {}) {
  const tracks = XM_SETS[al.key] || XM_TRACKS, [a, b] = opts.side ? xmSide(tracks, opts.side) : [0, tracks.length], piece = { title: al.title, band: al.artist };
  stopMusic(); SHOW.lastJazz = Date.now(); MUSIC.playing = { kind: 'jazz', piece, prog: () => XMAS.progress() };
  XMAS.start(a, { tracks, to: b, onEnd: opts.onEnd, name: al.title }); return piece;
}

// ============================================================================
// "EVERGREEN & EARL GREY" by The Teaspoon Trio: their second Christmas record, the one Wendell puts on while they put up
// the tree. Ten tracks, five a side, taking turns between jazz versions of public-domain carols and tunes written for
// this record (played by the same live engine as "A Teaspoon Christmas", xmas.js).
// The carols: God Rest Ye Merry, Gentlemen (traditional English), Lo, How a Rose E'er Blooming (Es ist ein Ros
// entsprungen, 1599; Praetorius 1609), Good King Wenceslas (the 1582 tune Tempus adest floridum), We Wish You a Merry
// Christmas (traditional English), Joy to the World (Lowell Mason, 1839). All public domain; these arrangements are original.
// ============================================================================
const XM2_TRACKS = [
  // ---------------- SIDE A ----------------
  { title: 'God Rest Ye Merry, Gentlemen', bpm: 126, beats: 4, swing: .3, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'church', rep: 'carol', pickup: [[64, 1]],
    prog: ['Em7', 'Em7 Bm7', 'Cmaj7 D7', 'Em7 B7', 'Em7', 'Em7 Bm7', 'Cmaj7 D7', 'Em7 B7', 'Am7', 'G6 Bm7', 'Am7 B7', 'Cmaj7 D7', 'G6 D7', 'Em7 B7', 'Em7 Am7', 'G6 Cmaj7', 'Am7 B7', 'Em9'],
    mel: [[64, 1], [71, 1], [71, 1], [69, 1], [67, 1], [66, 1], [64, 1], [62, 1], [64, 1], [66, 1], [67, 1], [69, 1], [71, 3], [64, 1],
      [64, 1], [71, 1], [71, 1], [69, 1], [67, 1], [66, 1], [64, 1], [62, 1], [64, 1], [66, 1], [67, 1], [69, 1], [71, 3], [71, 1],
      [72, 1], [69, 1], [71, 1], [72, 1], [74, .5], [76, .5], [71, 1], [69, 2], [69, 1], [67, 1], [64, 1], [66, 1], [67, 1], [69, 3],
      [67, .5], [69, .5], [71, .5], [72, .5], [71, 1], [71, .5], [69, .5], [67, 1], [66, 1], [64, 2], [67, 1], [66, 1], [64, 1], [69, 1],
      [67, .5], [69, .5], [71, .5], [72, .5], [74, 1], [76, 1], [71, .5], [69, .5], [67, 1], [66, 1], [64, 1], [64, 4]] },
  { title: 'The Knock-Down Tree', bpm: 132, beats: 4, swing: .32, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'sleigh', rep: 'mine',   // written for this record
    prog: ['Bb6', 'Gm7', 'Cm7', 'F7', 'Bb6', 'Gm7', 'Cm7 F7', 'Bb6', 'Ebmaj7', 'Edim7', 'Bb6', 'G7', 'Cm7', 'F7', 'Cm7 F7', 'Bb6'],
    mel: [[70, 1], [74, 1], [77, 1.5], [74, .5], [79, 2], [77, 1], [74, 1], [75, 1], [72, .5], [75, .5], [79, 1], [77, 1], [74, 3], [null, 1],
      [70, 1], [74, 1], [77, 1.5], [74, .5], [79, 2], [82, 1], [79, 1], [77, 1], [75, 1], [74, 1], [72, 1], [70, 3], [null, 1],
      [79, 1.5], [77, .5], [75, 1], [74, 1], [76, 2], [73, 2], [74, 1], [77, 1], [74, 1], [70, 1], [71, 2], [74, 1], [77, 1],
      [79, 1.5], [75, .5], [72, 2], [77, 1], [75, 1], [72, 1], [69, 1], [72, 1], [75, 1], [74, 1], [72, 1], [70, 4]] },
  { title: "Lo, How a Rose E'er Blooming", bpm: 64, beats: 4, swing: .1, lead: 'vib', solo: 'rhodes', bass: 'two', bells: 'angels', ballad: true, rep: 'carol',
    prog: ['Fmaj7', 'Bbmaj7', 'Dm7 Gm7', 'Gm7 C7', 'F69', 'Fmaj7', 'Bbmaj7', 'Dm7 Gm7', 'Gm7 C7', 'F69', 'Bbmaj7', 'Gm7 C7', 'Gm7 C7', 'Fmaj7', 'Bbmaj7', 'Dm7 Gm7', 'Gm7 C7', 'F69'],
    mel: [[72, 2], [72, 1], [72, 1], [74, 1], [72, 1], [72, 2], [69, 1], [70, 1], [69, 1], [67, 1], [65, 2], [64, 1], [64, 1], [65, 3], [null, 1],
      [72, 2], [72, 1], [72, 1], [74, 1], [72, 1], [72, 2], [69, 1], [70, 1], [69, 1], [67, 1], [65, 2], [64, 1], [64, 1], [65, 3], [null, 1],
      [69, 1], [70, 1], [72, 2], [74, 1.5], [72, .5], [70, 1], [69, 1], [67, 3], [null, 1],
      [72, 2], [72, 1], [72, 1], [74, 1], [72, 1], [72, 2], [69, 1], [70, 1], [69, 1], [67, 1], [65, 2], [64, 1], [64, 1], [65, 4]] },
  { title: "Rideau Skaters' Waltz", bpm: 150, beats: 3, swing: .2, lead: 'vib', solo: 'rhodes', bass: 'waltz', bells: 'celesta', rep: 'mine',   // written for this record
    prog: ['Dmaj7', 'Bm7', 'Em7', 'A7', 'Dmaj7', 'F#m7', 'Bm7', 'E7', 'Gmaj7', 'Gm6', 'F#m7', 'B7', 'Em7', 'A7', 'D6', 'D6'],
    mel: [[78, 2], [76, 1], [74, 2], [71, 1], [79, 2], [78, 1], [76, 3], [81, 2], [78, 1], [76, 2], [73, 1], [74, 1], [73, 1], [71, 1], [80, 3],
      [83, 2], [81, 1], [82, 2], [79, 1], [81, 1], [78, 1], [76, 1], [75, 3], [79, 1], [78, 1], [76, 1], [73, 2], [76, 1], [74, 3], [null, 3]] },
  { title: 'Good King Wenceslas', bpm: 112, beats: 4, swing: .28, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'sleigh', rep: 'carol',
    prog: ['Gmaj7', 'Gmaj7 Bm7', 'C6 D7', 'G6 Em7', 'Gmaj7', 'Gmaj7 Bm7', 'C6 D7', 'G6', 'Am7 D7', 'Gmaj7 Em7', 'Am7 D7', 'G6', 'Bm7 D7', 'Em7 A7', 'Am7 D7', 'G6 Cmaj7', 'Gmaj7', 'G69'],
    mel: [[67, 1], [67, 1], [67, 1], [69, 1], [67, 1], [67, 1], [62, 2], [64, 1], [62, 1], [64, 1], [66, 1], [67, 2], [67, 2],
      [67, 1], [67, 1], [67, 1], [69, 1], [67, 1], [67, 1], [62, 2], [64, 1], [62, 1], [64, 1], [66, 1], [67, 2], [67, 2],
      [74, 1], [72, 1], [71, 1], [69, 1], [71, 1], [69, 1], [67, 2], [64, 1], [62, 1], [64, 1], [66, 1], [67, 2], [67, 2],
      [62, 1], [62, 1], [64, 1], [66, 1], [67, 1], [67, 1], [69, 2], [74, 1], [72, 1], [71, 1], [69, 1], [67, 2], [72, 2], [67, 4], [null, 4]] },
  // ---------------- SIDE B ----------------
  { title: 'Snowfall on Sparks Street', bpm: 116, beats: 4, swing: 0, lead: 'vib', solo: 'rhodes', bass: 'bossa', bells: 'celesta', bossa: true, rep: 'mine',   // written for this record
    prog: ['Gmaj9', 'Gmaj9', 'Am9', 'D9', 'Bm7', 'E7', 'Am7', 'D7', 'Gmaj9', 'G7', 'Cmaj7', 'Cm6', 'Bm7', 'E7', 'Am7 D7', 'G69'],
    mel: [[74, 1.5], [71, .5], [74, 2], [76, 1], [78, 1], [79, 2], [76, 1.5], [72, .5], [71, 2], [72, 1], [74, 1], [76, 2],
      [78, 1.5], [74, .5], [73, 2], [74, 1], [71, 1], [68, 2], [72, 1.5], [69, .5], [67, 2], [66, 4],
      [74, 1.5], [71, .5], [74, 2], [77, 1], [76, 1], [74, 2], [76, 1.5], [71, .5], [79, 2], [75, 1], [74, 1], [72, 2],
      [74, 1.5], [73, .5], [71, 2], [71, 1], [68, 1], [74, 2], [72, 1], [69, 1], [72, 1], [66, 1], [67, 4]] },
  { title: 'We Wish You a Merry Christmas', bpm: 138, beats: 3, swing: .25, lead: 'rhodes', solo: 'vib', bass: 'waltz', bells: 'sleigh', rep: 'carol', pickup: [[62, 1]],
    prog: ['Gmaj7', 'Cmaj7', 'A7', 'D7', 'Em7', 'Cmaj7', 'D7', 'G6', 'Gmaj7', 'Bm7', 'Em7', 'D7', 'G6', 'Bm7', 'D7', 'G69'],
    mel: [[67, 1], [67, .5], [69, .5], [67, .5], [66, .5], [64, 1], [60, 1], [64, 1], [69, 1], [69, .5], [71, .5], [69, .5], [67, .5], [66, 1], [62, 1], [62, 1],
      [71, 1], [71, .5], [72, .5], [71, .5], [69, .5], [67, 1], [64, 1], [62, .5], [62, .5], [64, 1], [69, 1], [66, 1], [67, 2], [62, 1],
      [67, 1], [67, 1], [67, 1], [66, 2], [66, 1], [67, 1], [66, 1], [64, 1], [62, 2], [69, 1], [71, 1], [69, 1], [67, 1], [74, 1], [62, 1], [62, .5], [62, .5], [64, 1], [69, 1], [66, 1], [67, 3]] },
  { title: 'Hot Chocolate Hop', bpm: 168, beats: 4, swing: .36, lead: 'rhodes', solo: 'vib', bass: 'walk', bells: 'none', rep: 'mine',   // written for this record (a twelve-bar blues)
    prog: ['F7', 'Bb7', 'F7', 'Cm7 F7', 'Bb7', 'Bdim7', 'F7', 'D7', 'Gm7', 'C7', 'F7 D7', 'Gm7 C7'],
    mel: [[69, .5], [72, .5], [74, .5], [72, .5], [69, 1], [65, 1], [68, .5], [70, .5], [74, .5], [70, .5], [68, 2], [69, .5], [72, .5], [74, .5], [72, .5], [69, 1], [null, 1], [72, 1], [70, 1], [69, 1], [67, 1],
      [74, .5], [77, .5], [80, .5], [77, .5], [74, 2], [74, 1], [71, 1], [68, 2], [72, .5], [69, .5], [65, .5], [69, .5], [72, 2], [72, 1], [74, 1], [78, 2],
      [79, 1], [77, 1], [74, 1], [70, 1], [76, 1], [72, 1], [70, 1], [67, 1], [65, 1], [69, 1], [72, .5], [74, .5], [78, 1], [79, 1], [74, 1], [76, 1], [72, 1]] },
  { title: 'Joy to the World', bpm: 120, beats: 4, swing: .3, lead: 'vib', solo: 'rhodes', bass: 'walk', bells: 'church', rep: 'carol',
    prog: ['Cmaj7', 'Fmaj7 G7', 'C6', 'C6 Am7', 'Dm7 G7', 'Cmaj7 C7', 'Fmaj7', 'Dm7 G7', 'Dm7 G7', 'Dm7 G7', 'Am7 D7', 'Dm7 G7', 'C69', 'C69'],
    mel: [[72, 1.5], [71, .5], [69, 1.5], [67, .5], [65, 1.5], [64, 1], [62, 1.5], [60, 4], [67, 1], [69, 2], [69, 1], [71, 1], [71, 1], [72, 2],
      [72, .5], [72, .5], [71, .5], [69, .5], [67, 1], [67, .5], [65, .5], [64, 2], [64, .5], [64, .5], [64, .5], [64, .5], [64, .5], [65, .5], [67, 3],
      [65, .5], [64, .5], [62, .5], [62, .5], [62, .5], [62, .5], [64, .5], [65, .5], [65, 2], [64, .5], [62, .5], [60, 1], [72, 2], [69, 1], [67, 1],
      [65, .5], [64, .5], [65, .5], [64, .5], [62, 2], [60, 4], [null, 4]] },
  { title: 'Lamplight on Christmas Eve', bpm: 62, beats: 4, swing: .12, lead: 'vib', solo: 'rhodes', bass: 'two', bells: 'angels', ballad: true, rep: 'mine',   // written for this record; the last track
    prog: ['Ebmaj7', 'Cm7', 'Fm7', 'Bb7', 'Gm7', 'C7', 'Fm9', 'Bb13', 'Ebmaj7', 'Eb7', 'Abmaj7', 'Abm6', 'Gm7', 'C7', 'Fm7 Bb7', 'Eb69'],
    mel: [[79, 1.5], [77, .5], [75, 2], [75, 1], [72, 1], [70, 2], [72, 1.5], [75, .5], [80, 2], [79, 4],
      [77, 1.5], [74, .5], [70, 2], [76, 1], [79, 1], [82, 2], [80, 1.5], [79, .5], [77, 2], [74, 4],
      [79, 1.5], [77, .5], [75, 2], [73, 1], [75, 1], [79, 2], [79, 1.5], [77, .5], [75, 2], [77, 1], [75, 1], [71, 2],
      [74, 1.5], [72, .5], [70, 2], [76, 1], [72, 1], [70, 1], [67, 1], [68, 1], [72, 1], [74, 1], [70, 1], [75, 4]] }
];
XM2_TRACKS.forEach((t, i) => t.side = i < 5 ? 'A' : 'B');
XM_SETS.j8 = XM2_TRACKS;

const JAZZ = (() => {
  const QUAL = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], d7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14] };
  const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10] };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const J = { on: false, S: null, out: null, bus: null, timer: null, t: 0, step: 0, seed: 1, deg: null, ends: 0, nbuf: null };
  const rng = n => { let s = (n * 2654435761) >>> 0 || 1; return () => ((s = (s ^ (s << 13)) >>> 0, s = (s ^ (s >>> 17)) >>> 0, s = (s ^ (s << 5)) >>> 0) / 4294967296); };
  function bus() {
    if (J.out || !AC) return;
    J.out = AC.createGain(); J.out.gain.value = 0;
    const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
    const pk = AC.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1400; pk.gain.value = 3; pk.Q.value = .7;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; J.lp = lp;   // a little duller: it's coming off a record across the room
    J.bus = AC.createGain(); J.bus.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(J.out); J.out.connect(musicGain);
    // one shared vibraphone motor for every note (far fewer sound nodes than one per note, so it runs smoothly on a phone)
    J.vibBus = AC.createGain(); J.vibBus.gain.value = 1; J.vibBus.connect(J.bus);
    const lfo = AC.createOscillator(), depth = AC.createGain(); lfo.frequency.value = 5.2; depth.gain.value = .2; lfo.connect(depth); depth.connect(J.vibBus.gain); lfo.start();
  }
  const env = (g, t, atk, peak, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + atk); g.gain.setTargetAtTime(.0001, t + atk, dec); };
  function osc(type, f, t, d, peak, atk = .01, dec = .3, dest = J.bus) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, atk, peak, dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + dec * 5); }
  function nsrc() { if (!J.nbuf) { J.nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = J.nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = J.nbuf; return s; }
  function hit(t, type, f, dec, peak, q = 1) { const s = nsrc(), fl = AC.createBiquadFilter(), g = AC.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, peak, dec); s.connect(fl); fl.connect(g); g.connect(J.bus); s.start(t, Math.random() * 1.5); s.stop(t + dec * 6); }
  const I = {
    // a vibraphone: struck aluminium bars. A clean sine with the bar's tuned overtones (2 octaves up, and a faint 10th
    // partial) that die away much faster than the note itself, a soft mallet tick at the start, a long ringing decay,
    // and the motor's gentle tremolo riding on top of that decay (it never sustains on its own, so no organ drone).
    vib(t, m, d, v) {
      const f = mtof(m), ring = Math.max(d, .45), end = t + ring + 1.4, soft = v < .5;   // soft = quiet chord notes under the tune: lighter to play
      for (const [r, peak, tc] of soft ? [[1, .15, .8], [4, .035, .2]] : [[1, .15, .9], [4, .045, .22], [10, .01, .05]]) {
        const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f * r;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak * v, t + .003); g.gain.setTargetAtTime(.0001, t + .003, tc);
        g.gain.setTargetAtTime(.0001, t + ring, Math.min(tc, .35));                           // the player damps the bar at the end of the note
        o.connect(g); g.connect(J.vibBus); o.start(t); o.stop(end);
      }
      if (!soft) hit(t, 'bandpass', Math.min(6000, f * 6), .012, .018 * v, 1.2);              // the mallet touching the bar
    },
    bell(t, m, d, v) { osc('sine', mtof(m), t, d, .09 * v, .004, 1.4); osc('sine', mtof(m) * 2.76, t, d, .025 * v, .002, .5); },
    rhodes(t, m, d, v) { osc('sine', mtof(m), t, d, .1 * v, .006, .9); osc('triangle', mtof(m) * 2, t, d, .02 * v, .002, .25); },
    pad(t, ms, d, v) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(J.bus);
      for (const m of ms) for (const dt of [-8, 8]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = dt;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.012 * v, t + d * .3); g.gain.setTargetAtTime(.0001, t + d * .85, .4); o.connect(g); g.connect(fl); o.start(t); o.stop(t + d + 2); } },
    bass(t, m, d, v, soft) { osc('sine', mtof(m), t, d, (soft ? .12 : .17) * v, .008, soft ? d * .8 : .28); osc('triangle', mtof(m), t, d, .05 * v, .008, .15); }
  };
  const D = {
    kick(t, v) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); env(g, t, .002, .3 * v, .12); o.connect(g); g.connect(J.bus); o.start(t); o.stop(t + .6); },
    snare(t, v) { hit(t, 'bandpass', 1800, .09, .12 * v, .8); },
    brush(t, v) { hit(t, 'bandpass', 3000, .16, .06 * v, .5); },
    hat(t, v) { hit(t, 'highpass', 7000, .03, .05 * v); },
    ride(t, v) { hit(t, 'highpass', 5500, .18, .035 * v); }
  };
  const chord = (S, bar) => { const [r, q] = S.prog[bar % S.prog.length]; return QUAL[q].map(x => S.key + r + x); };
  const sn = (S, deg) => { const sc = SCALE[S.scale], o = Math.floor(deg / 7), k = ((deg % 7) + 7) % 7; return S.key + 12 + sc[k] + 12 * o; };
  const near = (S, deg, cn) => { for (let d = 0; d < 4; d++) for (const s of [deg + d, deg - d]) { const m = sn(S, s); if (cn.some(c => (m - c) % 12 === 0)) return s; } return deg; };
  // a written tune (vibraphone theme over walking bass and brushes), with an improvised chorus now and then
  function tuneEvents(S) { if (S._ev) return S._ev; const ev = {}; let at = 0; for (const [d, n] of S.tune) { if (d != null) ev[at] = [d, n]; at += n; } S._len = at; return (S._ev = ev); }
  function swish(t, dur, v) { const s = nsrc(), fl = AC.createBiquadFilter(), g = AC.createGain(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(1800, t); fl.frequency.linearRampToValueAtTime(3200, t + dur); fl.Q.value = .6;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.022 * v, t + dur * .35); g.gain.linearRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(J.bus); s.start(t, Math.random()); s.stop(t + dur + .05); }
  function tuneStep(S, t, i, bar, pos, cn, spb) {
    const sw = pos % 4 === 2 ? S.swing * spb * .5 : 0, T = t + sw, root = cn[0] - 12, Rn = rng(J.seed * 77 + i);
    // upright bass: four to the bar, walking toward the next chord
    if (pos % 4 === 0) { const k = pos / 4, q = QUAL[S.prog[bar % S.prog.length][1]], nxt = chord(S, bar + 1)[0] - 12, w = [root, root + q[1], root + 7, nxt + (Rn() < .5 ? 1 : -1)]; I.bass(T, w[k], spb * .9, .85); }
    // brushes: a sweep through each half bar, a tap on 2 and 4, the ride's ding, ding-a ding
    const sv = S.soft ? .55 : 1, lead = I[S.inst || 'vib'];
    if (pos === 0 || pos === 8) swish(T, spb * 1.9, sv);
    if (pos === 4 || pos === 12) { D.brush(T, 1.1 * sv); if (!S.soft) hit(T, 'highpass', 6500, .02, .03); }
    if (pos % 4 === 0) D.ride(T, (pos % 8 ? .8 : 1) * sv); if (!S.soft && (pos === 6 || pos === 14)) D.ride(T, .55);
    // comping chords under the tune (Charleston rhythm; a slow ballad just holds them)
    if (S.soft ? pos === 0 : (pos === 0 || pos === 6)) cn.slice(1, 4).forEach((m, k) => lead(T + k * .015, m, spb * (S.soft ? 3.6 : .9), S.soft ? .3 : .22));
    const chorus = Math.floor(bar / 8), ev = tuneEvents(S), at = (bar % 8) * 16 + pos;
    if (chorus % 3 !== 1) { const e = ev[at % S._len]; if (e) lead(T, sn(S, e[0]), e[1] * spb / 4, S.soft ? .8 : 1.05); }
    else if (pos % 2 === 0) { const Rm = rng(J.seed * 31 + at); if (Rm() < (S.soft ? .3 : .55) || pos === 0) { J.deg = J.deg == null ? 4 : Math.max(0, Math.min(10, J.deg + Math.round((Rm() - .5) * 4))); if (pos % 4 === 0) J.deg = near(S, J.deg, cn); lead(T, sn(S, J.deg), spb * (.5 + Math.floor(Rm() * 2) * .5) * (S.soft ? 2 : 1), (S.soft ? .65 : .9) + Rm() * .25); } }
  }
  function step(t) {
    if (J.S.tune) { const S = J.S, spb = 60 / S.bpm, per = S.beats * 4, i = J.step, bar = Math.floor(i / per), pos = i % per; tuneStep(S, t, i, bar, pos, chord(S, bar), spb); J.step++; return; }
    const S = J.S, spb = 60 / S.bpm, per = S.beats * 4, i = J.step, bar = Math.floor(i / per), pos = i % per;
    const loop = Math.floor(bar / S.prog.length), R = rng(J.seed * 1000 + loop * 17 + (bar % 2)), Rn = rng(J.seed * 77 + i);
    const cn = chord(S, bar), T = t + ((pos % 2 === 1) ? S.swing * spb / 2 : 0), six = spb / 4;
    if (pos === 0) { if (S.pad) I.pad(T, cn.slice(0, 4), spb * S.beats, S.pad); if (S.comp === 'rhodes') cn.forEach(m => I.rhodes(T, m, spb, .45)); }
    if (S.comp === 'rhodes' && pos === 6) cn.slice(1).forEach(m => I.rhodes(T, m, spb, .3));
    const root = cn[0] - 12;
    if (S.bass === 'drone' && pos === 0 && bar % 2 === 0) I.bass(T, root, spb * S.beats * 2, .7, true);
    if (S.bass === 'walk' && pos % 4 === 0) { const k = pos / 4, nxt = chord(S, bar + 1)[0] - 12, w = [root, root + QUAL[S.prog[bar % S.prog.length][1]][1], root + 7, nxt + (Rn() < .5 ? 1 : -1)]; I.bass(T, w[k], spb, .8); }
    if (S.bass === 'lofi' && (pos === 0 || pos === 10)) I.bass(T, pos ? root + 7 : root, spb * 1.5, .8, true);
    if (S.bass === 'bossa' && (pos === 0 || pos === 6 || pos === 8 || pos === 14)) I.bass(T, pos === 6 || pos === 14 ? root + 7 : root, spb * .9, .75);
    if (S.drums === 'bossa') { if ([0, 6, 12].includes(pos) || (bar % 2 && [4, 10].includes(pos)) || (!(bar % 2) && [3, 10].includes(pos))) hit(T, 'bandpass', 2400, .03, .07, 2.5); if (pos % 2 === 0) D.hat(T, pos % 4 ? .35 : .55); }
    if (S.drums === 'shuffle') { if (pos === 0 || pos === 8) D.kick(T, .55); if (pos === 4 || pos === 12) D.brush(T, 1.1); if (pos % 2 === 0) D.ride(T, pos % 4 ? .55 : .9); }
    if (S.drums === 'brush') { if (pos === 4 || pos === 12) D.brush(T, 1); if (pos % 2 === 0) D.ride(T, pos % 4 ? .6 : 1); }
    if (S.drums === 'lofi') { if (pos === 0 || pos === 7 || pos === 10) D.kick(T, .8); if (pos === 4 || pos === 12) D.snare(T, .8); if (pos % 2 === 0) D.hat(T, pos % 4 ? .5 : .9); }
    const lead = I[S.lead], dens = { vib: .45, bell: .3, rhodes: .28 }[S.lead], grid = S.lead === 'bell' ? 4 : 2;
    if (pos % grid === 0) {
      const Rm = rng(J.seed * 31 + (bar % 4) * 7 + pos + (bar >= 4 && Rn() < .25 ? loop * 5 : 0));
      if (Rm() < dens || pos === 0) {
        J.deg = J.deg == null ? 2 : Math.max(-2, Math.min(9, J.deg + Math.round((Rm() - .5) * 4)));
        if (pos % 4 === 0) J.deg = near(S, J.deg, cn);
        lead(T, sn(S, J.deg), six * grid * (1 + Math.floor(Rm() * 2)), .8 + Rm() * .3);
      }
    }
    if (Math.random() < .05) hit(T, 'highpass', 2500 + Math.random() * 3000, .006, .02 + Math.random() * .03);   // vinyl crackle
    J.step++;
  }
  function tick() {
    if (!J.on || !AC) return;
    if (J.endT ? AC.currentTime > J.endT : performance.now() > J.ends) { const f = J.onEnd; J.onEnd = null; stop(); if (f) f(); return; }
    const six = 60 / J.S.bpm / 4;
    if (J.t < AC.currentTime - .1) J.t = AC.currentTime + .05;
    while (J.t < AC.currentTime + 1.6 && (!J.endT || J.t < J.endT - .3)) { step(J.t); J.t += six; }
  }
  function start(S) {
    if (!AC) return; bus(); stop(true);
    J.S = S; J.on = true; J.step = 0; J.deg = null; J.seed = (Math.random() * 1e6) | 0; J.t = AC.currentTime + .15; J.ends = performance.now() + S.minutes * 60e3;
    if (J.lp) J.lp.frequency.value = S.bright ? 9000 : 4200;
    J.out.gain.cancelScheduledValues(AC.currentTime); J.out.gain.setTargetAtTime(+store.get('volJ', .5) * (S.level || 1), AC.currentTime, .8);
    J.timer = setInterval(tick, 100);
  }
  function stop(quick) {
    J.on = false; J.endT = 0; clearInterval(J.timer); J.timer = null;
    if (J.out && AC) { J.out.gain.cancelScheduledValues(AC.currentTime); J.out.gain.setTargetAtTime(0, AC.currentTime, quick ? .05 : .3); }
  }
  function level(v) { if (J.out && AC && J.on) J.out.gain.setTargetAtTime(v, AC.currentTime, .3); }
  // (website) play a track of a set length from any point in it, the same way every time (a fixed seed)
  function startAt(S, o) {
    if (!AC) return; bus(); stop(true); J.endT = 0;
    const six = 60 / S.bpm / 4, from = o.from || 0;
    J.S = S; J.on = true; J.step = Math.floor(from / six); J.deg = null; J.seed = o.seed; J.t = AC.currentTime + .15; J.endT = J.t + (o.dur - from); J.onEnd = o.onEnd || null; J.ends = Infinity;
    if (J.lp) J.lp.frequency.value = S.bright ? 9000 : 5200;
    const g = J.out.gain; g.cancelScheduledValues(AC.currentTime); g.setTargetAtTime(.55 * (S.level || 1), AC.currentTime, .4); g.setTargetAtTime(0, J.endT - 3, .9);
    J.timer = setInterval(tick, 100);
  }
  // (website) render a whole track ahead of time, into an offline context, for a download
  // returns upTo(t): adds the notes up to time t (a few seconds at a time, so the render stays light)
  function renderAt(S, o, off, dest) {
    const keys = ['out', 'bus', 'vibBus', 'lp', 'S', 'step', 'deg', 'seed', 't'], mine = {}, swap = () => { const a = [AC, musicGain], b = {}; for (const k of keys) b[k] = J[k]; AC = mine.AC; musicGain = mine.mg; for (const k of keys) J[k] = mine[k]; return () => { for (const k of keys) mine[k] = J[k]; mine.AC = AC; mine.mg = musicGain; [AC, musicGain] = a; for (const k of keys) J[k] = b[k]; }; };
    Object.assign(mine, { AC: off, mg: dest, out: null, S, step: 0, deg: null, seed: o.seed, t: .15 });
    const end = .15 + o.dur, six = 60 / S.bpm / 4;
    let back = swap(); bus(); const g = J.out.gain; g.setValueAtTime(.55 * (S.level || 1), 0); g.setTargetAtTime(0, end - 3, .9); back();
    return lim => { const back = swap(); try { while (J.t < Math.min(lim, end - .3)) { step(J.t); J.t += six; } } finally { back(); } };
  }
  return { start, startAt, renderAt, stop, level, get on() { return J.on; }, get piece() { return J.on ? J.S : null; } };
})();
/* ============================================================================
   NEW FOR THE WEBSITE: every track on Gus and Wendell's records, playable.
   A few are real recordings (files). The Teaspoon Trio's Christmas records use the show's own Christmas engine, and
   the jazz records the show's own jazz engine, with each track given its own key, tempo, chords and players.
   Everything else is composed right here, in the browser, by the little engines below:
   a parlour (piano, strings, harpsichord, band) for the classical records, a garage band for Gus's rock records,
   and a quiet "space" ensemble for the two Planets that have no recording. Each track has its own fixed seed,
   so it plays the same way every time, like a record should.
   ============================================================================ */
const GR_mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function grSeed(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- the parlour: instruments for the classical records ----------
const PAR = (() => {
  let ctx = null, out = null, bus = null, rev = null, nbuf = null, vib = null;
  function setup(c, dest) {
    if (!c) { ctx = null; out = null; return; }
    if (ctx === c && out) return; ctx = c; FILT.clear();
    out = c.createGain(); out.gain.value = 0; out.connect(dest);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45;
    bus = c.createGain(); bus.connect(hp); hp.connect(lp); lp.connect(out);
    // a warm hall: a short, soft reverb made from decaying noise
    const L = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, L, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
    rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = .28; bus.connect(rev); rev.connect(wet); wet.connect(lp);
    nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    vib = c.createOscillator(); vib.frequency.value = 5.3; const vd = c.createGain(); vd.gain.value = 7; vib.connect(vd); vib.start(); PAR.vibDepth = vd;
  }
  const env = (g, t, a, p, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setTargetAtTime(.0001, t + a, dec); };
  function o(type, f, t, d, p, a, dec, dest = bus) { const x = ctx.createOscillator(), g = ctx.createGain(), life = a + Math.min(dec * 4, 4); x.type = type; x.frequency.value = f; env(g, t, a, p, dec); g.gain.setTargetAtTime(0, t + life - .06, .02); x.connect(g); g.connect(dest); x.start(t); x.stop(t + life + .06); return x; }
  function held(type, f, t, d, p, a, r, dest = bus, wobble) {           // a sustained note: swell in, hold, let go
    const x = ctx.createOscillator(), g = ctx.createGain(); x.type = type; x.frequency.value = f; if (wobble) PAR.vibDepth.connect(x.detune);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setValueAtTime(p, t + Math.max(a, d)); g.gain.setTargetAtTime(.0001, t + Math.max(a, d), r);
    x.connect(g); g.connect(dest); x.start(t); x.stop(t + Math.max(a, d) + r * 4.5); return x;
  }
  const FILT = new Map(); function filt(type, f, q = .7) { const k = type + f + '/' + q; let b = FILT.get(k); if (!b) { b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(bus); FILT.set(k, b); } return b; }
  function tick(t, f, dec, p, type = 'bandpass', q = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, .002, p, dec); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dec * 6 + .05); }
  const I = {
    // a parlour piano: a struck string, its overtones fading faster than the note, a soft hammer at the start
    piano(t, m, d, v) { const f = GR_mtof(m), dec = Math.min(1.5, .3 + d * .6) * (m > 84 ? .6 : 1);
      o('sine', f, t, d, .16 * v, .004, dec); o('sine', f * 2, t, d, .05 * v, .003, dec * .45); o('triangle', f * 3, t, d, .018 * v, .002, dec * .22); tick(t, Math.min(5000, f * 4), .01, .02 * v); },
    harpsi(t, m, d, v) { const f = GR_mtof(m), lp = filt('lowpass', 4200); o('sawtooth', f, t, d, .045 * v, .002, .55, lp); o('square', f * 2, t, d, .018 * v, .001, .25, lp); },
    strings(t, m, d, v) { const f = GR_mtof(m), lp = filt('lowpass', m > 72 ? 3200 : 1800); for (const det of [-6, 6]) { const x = held('sawtooth', f, t, d, .028 * v, .12, .35, lp, true); x.detune.value = det; } },
    violin(t, m, d, v) { const f = GR_mtof(m), lp = filt('lowpass', 3800), bp = filt('peaking', 2600, 1); held('sawtooth', f, t, d * .95, .045 * v, .06, .22, lp, true); held('sawtooth', f, t, d * .95, .012 * v, .06, .22, bp, true); },
    cello(t, m, d, v) { const lp = filt('lowpass', 1100); held('sawtooth', GR_mtof(m), t, d * .95, .05 * v, .07, .3, lp, true); },
    flute(t, m, d, v) { const f = GR_mtof(m); held('sine', f, t, d * .95, .07 * v, .05, .15, bus, true); held('triangle', f * 2, t, d * .9, .008 * v, .05, .1); tick(t, f * 2, .05, .01 * v, 'bandpass', 3); },
    horn(t, m, d, v) { const f = GR_mtof(m), lp = filt('lowpass', 900); held('sawtooth', f, t, d * .95, .05 * v, .08, .25, lp, true); },
    brass(t, m, d, v) { const f = GR_mtof(m), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2400, t + .08); lp.frequency.setTargetAtTime(1300, t + .1, .3); lp.connect(bus);
      held('sawtooth', f, t, d * .92, .05 * v, .04, .18, lp, true); held('sawtooth', f * 1.003, t, d * .92, .03 * v, .05, .18, lp); },
    harp(t, m, d, v) { const f = GR_mtof(m); o('triangle', f, t, d, .07 * v, .002, 1.4); o('sine', f * 2, t, d, .02 * v, .001, .5); },
    celesta(t, m, d, v) { const f = GR_mtof(m); o('sine', f, t, d, .07 * v, .002, 1.1); o('sine', f * 4, t, d, .012 * v, .001, .15); o('sine', f * 2.01, t, d, .015 * v, .001, .4); },
    organ(t, m, d, v) { const f = GR_mtof(m); for (const [r, p] of [[1, .04], [2, .02], [4, .008], [.5, .025]]) held('sine', f * r, t, d, p * v, .08, .4); },
    choir(t, m, d, v) { const f = GR_mtof(m); if (!PAR.choirIn || PAR.choirCtx !== ctx) { const mix = ctx.createGain(); for (const [ff, q, gg] of [[750, 7, 1], [1150, 9, .5], [2800, 11, .2]]) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; g.gain.value = gg; mix.connect(b); b.connect(g); g.connect(bus); } PAR.choirIn = mix; PAR.choirCtx = ctx; }
      for (const det of [-7, 7]) { const x = held('sawtooth', f, t, d, .07 * v, d * .35, .8, PAR.choirIn, true); x.detune.value = det; } },
    bell(t, m, d, v) { const f = GR_mtof(m); for (const [r, p, dec] of [[.5, .04, 4], [1, .06, 3], [1.19, .03, 2.2], [2, .025, 1.5], [2.74, .012, .9]]) o('sine', f * r, t, 0, p * v, .003, dec); },
    timp(t, m, d, v) { const x = ctx.createOscillator(), g = ctx.createGain(), f = GR_mtof(m); x.frequency.setValueAtTime(f * 1.4, t); x.frequency.exponentialRampToValueAtTime(f, t + .06); env(g, t, .004, .22 * v, .9); x.connect(g); g.connect(bus); x.start(t); x.stop(t + 5); tick(t, 300, .08, .05 * v, 'lowpass'); }
  };
  return { setup, I, get out() { return out; }, vibDepth: null };
})();

// ---------- an event sequencer: a whole piece built ahead as [beat, play] pairs, then played on time ----------
function grSeq(build, ens) {
  // build: { bpm, ev: [[beat, fn(t, dur)]], beats } ; ens: the ensemble with setup()/out
  const S = { on: false, i: 0, t0: 0, timer: null, piece: null };
  function start(ctx, dest, piece, from, onEnd) {
    ens.setup(ctx, dest); stop(); S.piece = piece; S.on = true; const spb = 60 / piece.bpm;
    S.i = piece.ev.findIndex(e => e[0] * spb >= from); if (S.i < 0) S.i = piece.ev.length;
    S.t0 = ctx.currentTime + .12 - from; const end = S.t0 + piece.beats * spb;
    const og = ens.out.gain; og.cancelScheduledValues(ctx.currentTime); og.setTargetAtTime(piece.level || .9, ctx.currentTime, .15);
    og.setTargetAtTime(0, end - 2.2, .9);      // a gentle fade on the last chord
    S.timer = setInterval(() => {
      if (!S.on) return; const now = ctx.currentTime;
      while (S.i < piece.ev.length && S.t0 + piece.ev[S.i][0] * spb < now + 1.6) { const [b, f] = piece.ev[S.i++]; try { f(Math.max(now, S.t0 + b * spb), spb); } catch (e) {} }
      if (now > end + 1.5) { stop(); onEnd && onEnd(); }
    }, 100);
  }
  function stop() { S.on = false; clearInterval(S.timer); S.timer = null; if (ens.out) { const g = ens.out.gain, c = g.context || null; } }
  function hush(ctx) { stop(); if (ens.out) { ens.out.gain.cancelScheduledValues(ctx.currentTime); ens.out.gain.setTargetAtTime(0, ctx.currentTime, .05); } }
  function render(off, dest, piece) {          // for a download: returns upTo(t), which adds the notes up to time t
    ens.setup(off, dest); const spb = 60 / piece.bpm, t0 = .12, end = t0 + piece.beats * spb, g = ens.out.gain;
    g.setValueAtTime(piece.level || .9, 0); g.setTargetAtTime(0, end - 2.2, .9);
    let i = 0; return lim => { while (i < piece.ev.length && t0 + piece.ev[i][0] * spb < lim) { const [b, f] = piece.ev[i++]; try { f(t0 + b * spb, spb); } catch (e) {} } };
  }
  return { start, stop, hush, render };
}

// ---------- the classical composer ----------
const CL = (() => {
  const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 11] };
  // chord progressions by scale degree (0 = I), one chord per bar
  const PROGS = { maj: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 1, 4, 0], [0, 3, 0, 4], [5, 3, 0, 4], [0, 4, 5, 3], [3, 4, 0, 5], [0, 2, 3, 4]],
                  min: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 6, 2], [0, 4, 0, 3], [5, 3, 4, 0], [0, 6, 5, 4]] };
  function triad(key, mode, deg, inv = 0) { const sc = SC[mode]; const notes = [0, 2, 4].map(k => { const d = deg + k; return key + sc[d % 7] + 12 * Math.floor(d / 7); }); return notes; }
  // a melody, made up: a two-bar idea, answered, repeated a step higher, then home
  function makeTheme(R, mode, meter, bars = 8) {
    const rhythms = meter === 3 ? [[1, 1, 1], [2, 1], [1.5, .5, 1], [1, .5, .5, 1], [3]] : meter === 5 ? [[2, 1, 2], [1, 1, 1, 2], [3, 2]] : [[1, 1, 1, 1], [2, 1, 1], [1.5, .5, 2], [1, .5, .5, 2], [.5, .5, .5, .5, 2], [2, 2], [4]];
    const pick = a => a[Math.floor(R() * a.length)];
    const motif = [pick(rhythms.slice(0, -1)), pick(rhythms)], line = [];
    let deg = [0, 2, 4][Math.floor(R() * 3)];
    const shape = Array.from({ length: 8 }, () => Math.round((R() - .5) * 3));
    for (let b = 0; b < bars; b++) {
      const rh = b === bars - 1 ? [meter] : b === bars - 5 ? [meter] : motif[b % 2];
      const lift = b >= 4 && b < 6 ? 1 : 0;
      rh.forEach((d, k) => {
        if (b === bars - 1) deg = 0; else if (b === bars - 2 && k === rh.length - 1) deg = R() < .5 ? 1 : -1;
        else deg = Math.max(-3, Math.min(9, deg + shape[(b % 2) * 4 + k % 4] + (k === 0 ? lift : 0)));
        line.push([b * meter + rh.slice(0, k).reduce((a, x) => a + x, 0), deg, d]);
      });
    }
    return line;
  }
  function degToMidi(key, mode, deg) { const sc = SC[mode]; const o = Math.floor(deg / 7), k = ((deg % 7) + 7) % 7; return key + 12 + sc[k] + 12 * o; }
  // harmonise a written melody (midi notes): for each bar, the chord that holds the most of its notes
  function harmonise(mel, key, mode, barLen) {
    const bars = []; let at = 0; for (const [m, d] of mel) { const b = Math.floor(at / barLen + 1e-6); (bars[b] = bars[b] || []).push([m, d, at - b * barLen]); at += d; }
    const cands = mode === 'maj' ? [0, 3, 4, 5, 1] : [0, 3, 4, 5, 6];
    return { len: at, chords: bars.map(ns => { let best = 0, sc = -1; for (const c of cands) { const pcs = triad(key, mode, c).map(x => x % 12); let s = 0; for (const [m, d, p] of ns || []) if (m && pcs.includes(m % 12)) s += d * (p < .01 ? 2 : 1); if (c === 0) s += .3; if (s > sc) { sc = s; best = c; } } return best; }) };
  }
  // the accompaniment, one bar at a time
  function accomp(ev, I, key, mode, deg, b0, meter, tex, v = 1) {
    const [r, th, fi] = triad(key, mode, deg), low = r - 24, add = (b, fn) => ev.push([b0 + b, fn]);
    const L = I.lo || I.mel, H = I.mid || I.mel;
    if (tex === 'alberti') { const pat = [r - 12, fi - 12, th - 12, fi - 12]; for (let k = 0; k < meter * 2; k++) add(k / 2, (t, s) => L(t, pat[k % 4], s * .5, .55 * v)); }
    else if (tex === 'waltz' || tex === 'minuet') { add(0, (t, s) => L(t, low, s * 1.4, .8 * v)); for (let k = 1; k < meter; k++) add(k, (t, s) => { H(t, th - 12, s * .7, .4 * v); H(t, fi - 12, s * .7, .35 * v); }); }
    else if (tex === 'march' || tex === 'gallop') { for (let k = 0; k < meter; k++) { add(k, (t, s) => L(t, k % 2 ? r - 12 : low, s * .5, .75 * v)); add(k + .5, (t, s) => { H(t, th - 12, s * .4, .38 * v); H(t, fi - 12, s * .4, .33 * v); }); }
      if (I.timp && tex === 'march') add(0, (t, s) => I.timp(t, low, s, .6 * v)); }
    else if (tex === 'triplet') { const pat = [r - 12, th - 12, fi - 12]; add(0, (t, s) => L(t, low, s * meter, .65 * v)); for (let k = 0; k < meter * 3; k++) add(k / 3, (t, s) => H(t, pat[k % 3], s * .6, .35 * v)); }
    else if (tex === 'chorale') { for (let k = 0; k < meter; k += (meter === 3 ? 3 : 2)) add(k, (t, s) => { L(t, low, s * (meter === 3 ? 3 : 2), .7 * v); for (const m of [r - 12, th - 12, fi - 12]) H(t, m, s * (meter === 3 ? 3 : 2), .35 * v); }); }
    else if (tex === 'baroque') { const sc = SC[mode]; for (let k = 0; k < meter * 2; k++) { const d = deg + [0, 2, 4, 2, 0, 4, 1, 3][k % 8]; add(k / 2, (t, s) => L(t, key - 12 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), s * .45, .5 * v)); } }
    else if (tex === 'musette') { add(0, (t, s) => { L(t, key - 24, s * meter, .5 * v); L(t, key - 17, s * meter, .4 * v); }); add(meter / 2, (t, s) => H(t, th - 12, s * .5, .3 * v)); }
    else if (tex === 'toll') { add(0, (t, s) => { for (const m of [r - 12, th - 12, fi - 12]) H(t, m, s * meter * .98, .5 * v); L(t, low, s * meter, .6 * v); }); for (let k = 0; k < meter; k += 2) add(k, (t, s) => I.bell && I.bell(t, low + 12, s, .4 * v)); }
    else if (tex === 'mystic') { add(0, (t, s) => { for (const m of [r, th + 12, fi]) H(t, m - 12, s * meter, .35 * v); }); for (let k = 0; k < meter * 2; k++) { const pat = [r, th, fi, r + 12, fi, th]; add(k / 2, (t, s) => I.mel(t, pat[(k + b0) % 6] + 12, s * .5, .3 * v)); } }
  }
  // build a whole piece to fill the track's time
  function compose(spec, secs) {
    const R = mulberry32(spec.seed), I = spec.inst, mode = spec.mode || 'maj', key = spec.key || 60, meter = spec.meter || 4, bpm = spec.bpm || 96, spb = 60 / bpm;
    const ev = [], totalBeats = Math.max(meter * 8, Math.floor(secs / spb) - meter * 2);
    const texes = spec.tex ? [].concat(spec.tex) : ['alberti']; let b0 = 0, pass = 0;
    // the theme: written (a real melody, in midi) or made up here
    let theme = null, chords = null, barLen = spec.barLen || meter;
    if (spec.theme) { const h = harmonise(spec.theme, key, mode, barLen); theme = spec.theme; chords = h.chords; }
    const made = makeTheme(R, mode, meter, 8), prog = [], P = PROGS[mode];
    for (let k = 0; k < 2; k++) prog.push(...P[Math.floor(R() * P.length)]);
    const B = { prog: [...P[Math.floor(R() * P.length)], ...P[Math.floor(R() * P.length)]], line: makeTheme(R, mode, meter, 8) };
    const playMelody = (b0, line, tr = 0, style) => { for (const [b, deg, d] of line) { const m = degToMidi(key, mode, deg) + tr, mel = I.mel; ev.push([b0 + b, (t, s) => mel(t, m, d * s * .97, .9)]);
        if (style === 'ornament' && d >= 1) { const m2 = degToMidi(key, mode, deg + 1) + tr; ev.push([b0 + b + d / 2, (t, s) => mel(t, m2, d * s * .45, .6)]); }
        if (style === 'octave') ev.push([b0 + b, (t, s) => (I.mid || mel)(t, m - 12, d * s * .95, .45)]); } };
    const playWritten = (b0, style) => { let at = 0; for (const [m, d] of theme) { if (m) { const mm = m + (spec.shift || 0), mel = I.mel; ev.push([b0 + at, (t, s) => mel(t, mm, d * s * .95, .9)]);
        if (style === 'octave') ev.push([b0 + at, (t, s) => (I.mid || mel)(t, mm - 12, d * s * .9, .4)]); if (style === 'ornament' && d >= 1) ev.push([b0 + at + d / 2, (t, s) => mel(t, mm + 2, d * s * .4, .55)]); } at += d; } return at; };
    const styles = ['plain', 'octave', 'ornament', 'plain'];
    while (b0 < totalBeats) {
      const tex = texes[pass % texes.length], st = styles[pass % styles.length], v = pass % 4 === 2 ? .8 : 1;
      if (theme && pass % 3 !== 2) {
        const len = Math.ceil(playWritten(b0, st) / barLen) * barLen;
        chords.forEach((c, k) => accomp(ev, I, key, mode, c, b0 + k * barLen, barLen, tex, v)); b0 += len;
      } else {
        const A = pass % 3 === 2 && !theme ? B : { prog, line: made }, sect = pass % 3 === 1 && !theme ? 'B' : 'A', L = sect === 'B' ? B : A;
        playMelody(b0, L.line, 0, st);
        L.prog.forEach((c, k) => accomp(ev, I, key, mode, k === L.prog.length - 1 ? 0 : c, b0 + k * meter, meter, tex, v)); b0 += L.prog.length * meter;
      }
      pass++;
    }
    // the ending: a held tonic chord
    const [r, th, fi] = triad(key, mode, 0); ev.push([b0, (t, s) => { (I.lo || I.mel)(t, r - 24, s * meter * 1.5, .8); for (const m of [r - 12, th - 12, fi - 12, r]) (I.mid || I.mel)(t, m, s * meter * 1.5, .45); if (I.timp) I.timp(t, r - 24, s, .5); }]);
    ev.sort((a, b) => a[0] - b[0]);
    return { bpm, beats: b0 + meter * 2, ev, level: spec.level || .85 };
  }
  return { compose };
})();
const CLS = grSeq(null, PAR);

// ---------- Gus's garage band ----------
const ROCKB = (() => {
  let ctx = null, out = null, bus = null, gtr = null, nbuf = null;
  function curve(k) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }
  function setup(c, dest) {
    if (!c) { ctx = null; out = null; return; }
    if (ctx === c && out) return; ctx = c;
    out = c.createGain(); out.gain.value = 0; out.connect(dest);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(out);
    bus = c.createGain(); bus.connect(comp);
    const sh = c.createWaveShaper(); sh.curve = curve(22); sh.oversample = '2x';
    const pre = c.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 90;
    const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3200; const mid = c.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 900; mid.gain.value = 4;
    gtr = c.createGain(); gtr.gain.value = .5; gtr.connect(pre); pre.connect(sh); sh.connect(mid); mid.connect(cab); const gg = c.createGain(); gg.gain.value = .16; cab.connect(gg); gg.connect(bus);
    // a garage: one short slap of echo
    const dl = c.createDelay(.5), wet = c.createGain(); dl.delayTime.value = .11; wet.gain.value = .12; gg.connect(dl); dl.connect(wet); wet.connect(bus);
    nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (g, t, a, p, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setTargetAtTime(.0001, t + a, dec); };
  function nz(t, type, f, dec, p, q = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, .001, p, dec); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dec * 7 + .05); }
  const I = {
    kick(t, v = 1) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .1); env(g, t, .002, .55 * v, .14); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .7); nz(t, 'lowpass', 1500, .01, .08 * v); },
    snare(t, v = 1) { nz(t, 'bandpass', 1900, .12, .28 * v, .7); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 190; env(g, t, .001, .12 * v, .06); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .4); },
    hat(t, v = 1, open) { nz(t, 'highpass', 7500, open ? .12 : .025, .09 * v); },
    crash(t, v = 1) { nz(t, 'highpass', 5000, .9, .14 * v, .5); },
    bass(t, m, d, v = 1) { const f = GR_mtof(m), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(bus);
      for (const [type, p] of [['sawtooth', .14]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p * v, t + .005); g.gain.setTargetAtTime(.0001, t + d * .85, .05); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + .4); } },
    // a power chord through a little amp turned up: root, fifth and octave, two strings each, slightly out of tune
    power(t, m, d, v = 1, mute) { for (const [x, p, det] of [[0, 1.3, -9], [0, 1.3, 8], [7, 1.1, 5], [12, .7, -4]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = GR_mtof(m + x); o.detune.value = det;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12 * p * v, t + .004); g.gain.setTargetAtTime(.0001, t + (mute ? .03 : d * .9), mute ? .05 : .12); o.connect(g); g.connect(gtr); o.start(t); o.stop(t + (mute ? .35 : d + .6)); } },
    lead(t, m, d, v = 1) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'square'; o.frequency.value = GR_mtof(m); l.frequency.value = 5.5; lg.gain.value = 18; l.connect(lg); lg.connect(o.detune);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09 * v, t + .01); g.gain.setTargetAtTime(.0001, t + d * .9, .08); o.connect(g); g.connect(gtr); o.start(t); l.start(t); o.stop(t + d + .5); l.stop(t + d + .5); }
  };
  const PROGS = [[0, 0, 5, 5], [0, 10, 5, 0], [0, 5, 7, 5], [0, 3, 5, 3], [0, 10, 3, 5], [0, 5, 0, 7], [0, 8, 10, 0], [0, 3, 10, 5]];
  const PENT = [0, 3, 5, 7, 10, 12, 15];
  function compose(spec, secs) {
    const R = mulberry32(spec.seed), bpm = spec.bpm, spb = 60 / bpm, root = spec.root, sh = spec.shuffle ? .16 : 0, ev = [];
    const pick = a => a[Math.floor(R() * a.length)], verse = pick(PROGS), chorus = pick(PROGS.filter(p => p !== verse)), riff = Array.from({ length: 8 }, () => pick(PENT.slice(0, 5)));
    const bars = Math.max(16, Math.floor(secs / (spb * 4)) - 2), form = ['I'];
    while (form.length < bars) { const n = form.length; form.push(n < 2 ? 'I' : n % 16 < 8 ? 'V' : n % 32 >= 24 && n > 24 ? 'S' : 'C'); }
    form.splice(-2, 2, 'O', 'O');
    form.forEach((sec, bar) => {
      const b0 = bar * 4, prog = sec === 'C' || sec === 'S' ? chorus : verse, ch = root + prog[bar % 4], sw = k => (k % 2 ? sh : 0);
      // drums
      for (let k = 0; k < 8; k++) { const at = b0 + k / 2 + sw(k);
        if (sec !== 'I' || bar > 0) { if (k === 0 || k === 5 || (spec.half ? false : k === 4 && sec === 'C')) ev.push([at, t => I.kick(t)]); if (k === 2 || k === 6) ev.push([at, t => I.snare(t)]); ev.push([at, t => I.hat(t, k % 2 ? .6 : 1, sec === 'C' && k === 7)]); } }
      if ((sec === 'C' && bar % 8 === 0) || (bar === 2) || (sec === 'S' && bar % 8 === 0)) ev.push([b0, t => I.crash(t)]);
      if (bar % 8 === 7) for (let k = 0; k < 4; k++) ev.push([b0 + 3 + k / 4, t => I.snare(t, .6 + k * .12)]);       // a fill into the next part
      // bass: eighths on the root, a walk up on the last beat
      for (let k = 0; k < 8; k++) ev.push([b0 + k / 2 + sw(k), (t, s) => I.bass(t, ch - 12 + (k === 7 ? 7 : k === 6 && R() < .3 ? 5 : 0), s * .48)]);
      // guitar
      if (sec === 'I' || sec === 'V') for (let k = 0; k < 8; k++) { const n = root + riff[k] + (sec === 'V' ? prog[bar % 4] : 0); ev.push([b0 + k / 2 + sw(k), (t, s) => I.power(t, sec === 'V' ? ch : n, s * .48, .8, sec === 'V' && k % 4 !== 0)]); }
      else if (sec === 'C' || sec === 'O') { ev.push([b0, (t, s) => I.power(t, ch, s * (sec === 'O' && bar === form.length - 1 ? 6 : 1.9), 1)]); if (!(sec === 'O' && bar === form.length - 1)) { ev.push([b0 + 2, (t, s) => I.power(t, ch, s * 1.4, .9)]); ev.push([b0 + 3.5, (t, s) => I.power(t, ch, s * .45, .8)]); } }
      else if (sec === 'S') { ev.push([b0, (t, s) => I.power(t, ch, s * 3.8, .6)]); let at = 0; while (at < 4) { const d = pick([.5, .5, 1, .25, .25, 1.5]); const n = root + 12 + pick(PENT) + prog[bar % 4]; ev.push([b0 + at, (t, s) => I.lead(t, n, d * s * .95)]); at += d; } }
    });
    ev.sort((a, b) => a[0] - b[0]);
    return { bpm, beats: form.length * 4 + 4, ev, level: .42 };
  }
  return { setup, compose, get out() { return out; } };
})();
const RKS = grSeq(null, ROCKB);

// ---------- the jazz records: each track its own tune, built from the record's own style ----------
const GR_JAZZ = {
  j0: { title: 'Rainy Typewriter', bpm: 76, beats: 4, key: 51, scale: 'maj', swing: .22, prog: [[2, 'm9'], [7, 'd7'], [0, 'M9'], [9, 'm7'], [2, 'm9'], [7, 'd7'], [0, 'M9'], [0, 'M9']], lead: 'rhodes', pad: 0, comp: 'rhodes', bass: 'lofi', drums: 'lofi' },
  j1: { title: 'Cardigan Swing', bpm: 120, beats: 4, key: 58, scale: 'maj', swing: .33, prog: [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, 'd7'], [4, 'm7'], [9, 'd7'], [2, 'm7'], [7, 'd7']], lead: 'vib', pad: .25, bass: 'walk', drums: 'brush' },
  j2: { title: 'Moonlit Window', bpm: 58, beats: 4, key: 50, scale: 'dor', swing: 0, prog: [[0, 'm9'], [0, 'm9'], [10, 'M7'], [10, 'M7'], [8, 'M7'], [8, 'M7'], [10, 'M'], [7, 'm7']], lead: 'bell', pad: 1, bass: 'drone', drums: null },
  j4: { title: 'Canal Skates', bpm: 132, beats: 4, key: 55, scale: 'maj', swing: 0, prog: [[0, 'M9'], [0, 'M9'], [2, 'm9'], [7, 'd7'], [4, 'm7'], [9, 'd7'], [2, 'm9'], [7, 'd7']], lead: 'rhodes', comp: 'rhodes', pad: .2, bass: 'bossa', drums: 'bossa' },
  j5: { title: 'Quiet, Please', bpm: 66, beats: 4, key: 48, scale: 'dor', swing: .2, prog: [[0, 'm9'], [5, 'd7'], [0, 'm9'], [5, 'd7'], [10, 'M7'], [3, 'M7'], [8, 'M7'], [7, 'd7']], lead: 'vib', pad: .45, bass: 'walk', drums: 'brush' },
  j6: { title: 'Sugar Shack Shuffle', bpm: 112, beats: 4, key: 53, scale: 'maj', swing: .38, prog: [[0, 'M7'], [5, 'd7'], [0, 'M7'], [0, 'd7'], [5, 'M7'], [5, 'd7'], [0, 'M7'], [7, 'd7']], lead: 'vib', comp: 'rhodes', pad: 0, bass: 'walk', drums: 'shuffle' }
};
const JZ_PROGS = { maj: [[[2, 'm7'], [7, 'd7'], [0, 'M7'], [0, 'M7'], [2, 'm7'], [7, 'd7'], [4, 'm7'], [9, 'd7']], [[0, 'M9'], [9, 'm7'], [2, 'm9'], [7, 'd7'], [0, 'M9'], [5, 'M7'], [2, 'm7'], [7, 'd7']],
  [[5, 'M7'], [5, 'm7'], [4, 'm7'], [9, 'd7'], [2, 'm9'], [7, 'd7'], [0, 'M9'], [0, 'M9']], [[0, 'M7'], [4, 'm7'], [5, 'M7'], [7, 'd7'], [9, 'm7'], [2, 'd7'], [2, 'm7'], [7, 'd7']]],
  dor: [[[0, 'm9'], [5, 'd7'], [0, 'm9'], [0, 'm9'], [10, 'M7'], [8, 'M7'], [2, 'm7'], [7, 'd7']], [[0, 'm7'], [0, 'm7'], [3, 'M7'], [3, 'M7'], [8, 'M7'], [7, 'd7'], [0, 'm9'], [0, 'm9']]],
  blues: [[0, 'd7'], [5, 'd7'], [0, 'd7'], [0, 'd7'], [5, 'd7'], [5, 'd7'], [0, 'd7'], [0, 'd7'], [7, 'd7'], [5, 'd7'], [0, 'd7'], [7, 'd7']] };
function jazzTrack(key, i, title) {
  const base = GR_JAZZ[key]; if (!base) return null; if (i === 0) return Object.assign({}, base);
  const R = mulberry32(grSeed(key + title)), S = Object.assign({}, base), pick = a => a[Math.floor(R() * a.length)];
  S.key = base.key + [0, 5, -3, 2, -5, 4, 7][i % 7]; while (S.key > 60) S.key -= 12; while (S.key < 45) S.key += 12;
  S.bpm = Math.round(base.bpm * [1, .9, 1.1, .85, 1.12, .95, 1.05][i % 7]);
  S.prog = pick(JZ_PROGS[base.scale === 'dor' ? 'dor' : 'maj']);
  S.lead = pick([base.lead, base.lead, 'vib', 'rhodes', 'bell']);
  const T = title.toLowerCase();
  if (/ballad|lullaby|lamp|whisper|night|moon|snow|sill|goodnight|bookmark|reading|quiet|margin|hills/.test(T)) { S.bpm = Math.min(S.bpm, Math.round(base.bpm * .8)); S.swing = Math.min(.2, S.swing); S.drums = base.drums ? 'brush' : null; S.pad = Math.max(S.pad || 0, .35); if (S.bass === 'lofi') S.bass = 'walk'; }
  if (/samba|bossa/.test(T)) { S.drums = 'bossa'; S.bass = 'bossa'; S.swing = 0; S.comp = 'rhodes'; }
  if (/blues/.test(T)) { S.prog = JZ_PROGS.blues; S.scale = 'maj'; S.swing = Math.max(.28, S.swing); S.drums = S.drums || 'brush'; S.bass = 'walk'; }
  if (/waltz/.test(T)) { S.beats = 3; S.drums = 'brush'; }
  if (/shuffle|strut|stack|swing|hop|run/.test(T)) { S.drums = 'shuffle'; S.swing = Math.max(.32, S.swing); S.bass = 'walk'; }
  if (/ding|return|carriage|ink/.test(T)) S.bpm = Math.max(S.bpm, 96);
  if (S.bass === 'drone' && S.drums) S.bass = 'walk';
  return S;
}

// ---------- the classical and Planets tracks: what each one is like ----------
const T_ODE = [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2], [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, .5], [60, 2]];
function classicalTrack(key, i, title) {
  const T = title.toLowerCase(), seed = grSeed(key + title), P = PAR.I;
  const piano = { mel: P.piano, lo: P.piano, mid: P.piano }, strings = { mel: P.violin, lo: P.cello, mid: P.strings }, orch = { mel: P.violin, lo: P.cello, mid: P.strings, timp: P.timp },
    winds = { mel: P.flute, lo: P.cello, mid: P.horn }, harpsi = { mel: P.harpsi, lo: P.harpsi, mid: P.harpsi }, parlour = { mel: P.violin, lo: P.harpsi, mid: P.harpsi };
  const ens = { c0: i % 2 ? winds : orch, c1: piano, c2: strings, c3: i % 2 ? parlour : harpsi, c4: piano }[key] || piano;
  const sp = { seed, inst: ens, key: 60, mode: 'maj', meter: 4, bpm: 100, tex: ['alberti', 'chorale', 'alberti'] };
  const W = typeof CLASSICAL !== 'undefined' ? CLASSICAL : [];
  const written = n => (W.find(p => p.title.startsWith(n)) || {}).notes;
  // the title tracks: the real melody, in the record's own key
  if (key === 'c0' && i === 0) Object.assign(sp, { theme: T_ODE, key: 48, bpm: 104, tex: ['march', 'chorale', 'alberti'] });
  else if (key === 'c1' && i === 0) Object.assign(sp, { theme: written('Für Elise'), key: 45, mode: 'min', meter: 3, barLen: 1.5, bpm: 150, tex: ['triplet', 'waltz'] });
  else if (key === 'c2' && i === 0) Object.assign(sp, { theme: written('A Little Night Music'), key: 43, bpm: 128, tex: ['march', 'alberti', 'chorale'] });
  else if (key === 'c3' && i === 0) Object.assign(sp, { theme: written('Minuet in G'), key: 43, meter: 3, bpm: 132, tex: ['baroque', 'minuet'] });
  else if (key === 'c4' && i <= 3) Object.assign(sp, { theme: written('Twelve Variations'), key: 48, bpm: [112, 120, 104, 96][i], barLen: 2, tex: [['chorale'], ['alberti', 'triplet'], ['gallop', 'alberti'], ['chorale', 'triplet', 'alberti']][i], mode: i === 3 ? 'min' : 'maj' });
  // the other tracks: made up here, in the manner of their titles
  else if (/moonlight/.test(T)) Object.assign(sp, { key: 49, mode: 'min', meter: 4, bpm: 54, tex: ['triplet'] });
  else if (/pathétique|pathetique|adagio|romanze|aria/.test(T)) Object.assign(sp, { key: /pathé|pathe/.test(T) ? 56 : 48, mode: 'maj', meter: 4, bpm: 60, tex: ['chorale', 'triplet'] });
  else if (/turkish/.test(T)) Object.assign(sp, { key: 57, mode: 'min', meter: 4, bpm: 138, tex: ['march', 'gallop'] });
  else if (/march/.test(T)) Object.assign(sp, { key: 50, meter: 4, bpm: 112, tex: ['march'] });
  else if (/minuet|menuetto/.test(T)) Object.assign(sp, { key: /minor/.test(T) ? 43 : /f$/.test(T) ? 53 : 43, mode: /minor/.test(T) ? 'min' : 'maj', meter: 3, bpm: 120, tex: [key === 'c3' ? 'baroque' : 'minuet', 'waltz'] });
  else if (/polonaise/.test(T)) Object.assign(sp, { key: 43, mode: 'min', meter: 3, bpm: 96, tex: ['waltz', 'baroque'] });
  else if (/musette/.test(T)) Object.assign(sp, { key: 50, meter: 4, bpm: 116, tex: ['musette'] });
  else if (/écossaise|ecossaise/.test(T)) Object.assign(sp, { key: 51, meter: 4, bpm: 140, tex: ['gallop', 'alberti'] });
  else if (/rage|penny/.test(T)) Object.assign(sp, { key: 43, meter: 4, bpm: 152, tex: ['gallop', 'alberti', 'gallop'] });
  else if (/rondo|allegro/.test(T)) Object.assign(sp, { key: /in d/.test(T) ? 50 : 43, meter: 4, bpm: 136, tex: ['alberti', 'gallop'] });
  else if (/divertimento|serenade/.test(T)) Object.assign(sp, { key: 50, meter: 4, bpm: 108, tex: ['alberti', 'chorale', 'march'] });
  else if (/sonatina/.test(T)) Object.assign(sp, { key: 43, meter: 4, bpm: 116, tex: ['alberti'] });
  else if (/bagatelle/.test(T)) Object.assign(sp, { key: /4/.test(T) ? 57 : 51, mode: 'maj', meter: /4/.test(T) ? 3 : 4, bpm: 96, tex: /4/.test(T) ? ['waltz'] : ['alberti', 'chorale'] });
  else if (/theme/.test(T)) Object.assign(sp, { key: 48 });
  sp.level = ens === piano ? .75 : (ens === harpsi || ens === parlour) ? 2.1 : 1.5;
  return sp;
}
function planetTrack(title) {
  const P = PAR.I;
  if (/saturn/i.test(title)) return { seed: grSeed(title), inst: { mel: P.flute, lo: P.organ, mid: P.organ, bell: P.bell }, key: 45, mode: 'min', meter: 4, bpm: 52, tex: ['toll'], level: 1.3 };
  return { seed: grSeed(title), inst: { mel: P.celesta, lo: P.harp, mid: P.choir }, key: 52, mode: 'min', meter: 5, bpm: 66, tex: ['mystic'], level: 1.4 };
}
function rockTrack(key, i, title) {
  const base = { r0: { bpm: 138, root: 40 }, r1: { bpm: 152, root: 45 }, r2: { bpm: 126, root: 43 } }[key], T = title.toLowerCase();
  const sp = { seed: grSeed(key + title), bpm: Math.round(base.bpm * [1, .92, 1.06, .88, 1.1, .96][i % 6]), root: base.root + [0, 5, -2, 3, 7, -5][i % 6] };
  if (/twist|boogie|stomp|shuffle/.test(T)) sp.shuffle = true;
  if (/lullaby|away|heart/.test(T)) { sp.bpm = Math.round(base.bpm * .72); sp.half = true; }
  while (sp.root > 47) sp.root -= 12; while (sp.root < 38) sp.root += 12;
  return sp;
}

// ---------- the record player: one album at a time, track by track ----------
window.GusRecords = (() => {
  let ctx = null, out = null;
  const st = { album: null, i: -1, kind: null, t0: 0, from: 0, dur: 0, playing: false, listeners: new Set(), el: null };
  function audio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AX = window.AudioContext || window.webkitAudioContext; try { ctx = new AX({ latencyHint: 'playback' }); } catch (e) { ctx = new AX(); }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .2; lim.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = .9; out.connect(lim); GusRecords.__out = out;
    AC = ctx; master = out; musicGain = out; sfxGain = out;        // the show's engines play into this
    return ctx;
  }
  const secs = s => { const [m, x] = String(s).split(':').map(Number); return m * 60 + (x || 0); };
  function emit() { for (const f of st.listeners) try { f(state()); } catch (e) {} }
  function hushAll() {
    if (st.el) { st.el.pause(); }
    try { JAZZ.stop(true); } catch (e) {} try { XMAS.stop(true); } catch (e) {}
    if (ctx) { CLS.hush(ctx); RKS.hush(ctx); }
  }
  function srcFor(al, i) {
    const t = al.tracks[i][0];
    if (al.key === 'j3' && i === 0) return 'gus-records/audio/bop-bop-bop.m4a';
    if (al.key === 'r2' && i === 0) return 'gus-records/audio/crumbs-of-thunder.m4a';
    if (al.key === 'c5') { const k = t.toLowerCase().split(/[ ,]/)[0]; if (['mars', 'venus', 'mercury', 'jupiter', 'uranus'].includes(k)) return `gus-records/audio/holst-${k}.m4a`; }
    return null;
  }
  function kindOf(al, i) {
    if (srcFor(al, i)) return 'file';
    if (al.key === 'j7' || al.key === 'j8') return 'xmas';
    if (al.kind === 'jazz') return 'jazz'; if (al.kind === 'rock') return 'rock'; if (al.key === 'c5') return 'space'; return 'classical';
  }
  function play(al, i = 0, from = 0) {
    const c = audio(); hushAll();
    Object.assign(st, { album: al, i, kind: kindOf(al, i), from, playing: true, dur: secs(al.tracks[i][1]) });
    const done = () => { if (st.album === al && st.i === i && st.playing) next(true); };
    const T = al.tracks[i][0];
    if (st.kind === 'file') {
      if (!st.el) { st.el = new Audio(); st.el.preload = 'auto'; st.el.addEventListener('timeupdate', emit); st.el.addEventListener('loadedmetadata', () => { if (isFinite(st.el.duration)) st.dur = st.el.duration; emit(); }); }
      const el = st.el; el.onended = done; el.onerror = () => { st.error = 'This recording could not load.'; emit(); };
      if (!el.src.endsWith(srcFor(al, i))) el.src = srcFor(al, i);
      const go = () => { try { el.currentTime = from; } catch (e) {} el.play().catch(() => {}); };
      if (el.readyState >= 1) go(); else el.addEventListener('loadedmetadata', go, { once: true });
    } else if (st.kind === 'xmas') {
      const tracks = XM_SETS[al.key] || XM_TRACKS; st.from = 0;
      XMAS.start(i, { tracks, to: i + 1, name: al.title, onEnd: () => { XMAS.stop(true); done(); } });
    } else if (st.kind === 'jazz') {
      const S = jazzTrack(al.key, i, T); S.minutes = (st.dur - from) / 60 + .05;
      JAZZ.startAt(S, { seed: grSeed(al.key + T), from, dur: st.dur, onEnd: done });
    } else if (st.kind === 'rock') {
      const sp = rockTrack(al.key, i, T); const piece = cache(al.key + i, () => ROCKB.compose(sp, st.dur)); RKS.start(c, out, piece, from, done);
    } else {
      const sp = st.kind === 'space' ? planetTrack(T) : classicalTrack(al.key, i, T); const piece = cache(al.key + i, () => CL.compose(sp, st.dur)); CLS.start(c, out, piece, from, done);
    }
    st.t0 = c.currentTime; st.error = null; media(); emit();
  }
  const CACHE = new Map(); function cache(k, f) { if (!CACHE.has(k)) CACHE.set(k, f()); return CACHE.get(k); }
  function pos() { if (!st.album) return 0; if (st.kind === 'file') return st.el ? st.el.currentTime : 0; if (!st.playing) return st.from; return Math.min(st.dur, st.from + (ctx.currentTime - st.t0)); }
  function pause() { if (!st.playing) return; st.from = pos(); st.playing = false; hushAll(); emit(); media(); }
  function resume() { if (!st.album || st.playing) return; play(st.album, st.i, st.kind === 'xmas' ? 0 : st.from); }
  function toggle() { st.playing ? pause() : resume(); }
  function next(auto) { if (!st.album) return; if (st.i + 1 < st.album.tracks.length) play(st.album, st.i + 1); else { st.playing = false; hushAll(); st.from = 0; emit(); media(); } }
  function prev() { if (!st.album) return; if (pos() > 4 || st.i === 0) play(st.album, st.i); else play(st.album, st.i - 1); }
  function seek(sec) { if (!st.album || st.kind === 'xmas') return; sec = Math.max(0, Math.min(st.dur - 1, sec)); if (st.playing) play(st.album, st.i, sec); else { st.from = sec; if (st.kind === 'file' && st.el) st.el.currentTime = sec; emit(); } }
  function stop() { st.playing = false; hushAll(); emit(); media(); }
  function state() { return { album: st.album, i: st.i, kind: st.kind, playing: st.playing, pos: pos(), dur: st.dur, seekable: st.kind !== 'xmas', error: st.error }; }
  function media() {
    if (!('mediaSession' in navigator) || !st.album) return;
    const al = st.album; try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: al.tracks[st.i][0], artist: al.artist, album: al.title, artwork: [{ src: `gus-records/${al.key}.jpg`, sizes: '640x640', type: 'image/jpeg' }] });
      navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', resume); navigator.mediaSession.setActionHandler('pause', pause);
      navigator.mediaSession.setActionHandler('nexttrack', () => next()); navigator.mediaSession.setActionHandler('previoustrack', prev);
    } catch (e) {}
  }
  setInterval(() => { if (st.playing && st.kind !== 'file') emit(); }, 500);
  // ---- downloads: a track is made on the visitor's own device (faster than real time) and saved as an MP3 ----
  const lame = () => window.lamejs ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'gus-records/lame.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function renderTrack(al, i, onProg) {
    const kind = kindOf(al, i), T = al.tracks[i][0], dur = secs(al.tracks[i][1]), SR = 44100;
    let buf;
    if (kind === 'xmas') buf = await XMAS.render(i, SR, XM_SETS[al.key] || XM_TRACKS, x => onProg && onProg(x * .7), 1);
    else {
      const len = kind === 'jazz' ? dur + 1 : (kind === 'rock' ? cache(al.key + i, () => ROCKB.compose(rockTrack(al.key, i, T), dur)) : cache(al.key + i, () => CL.compose(kind === 'space' ? planetTrack(T) : classicalTrack(al.key, i, T), dur)));
      const total = typeof len === 'number' ? len : (.12 + len.beats * 60 / len.bpm + 1.5);
      const off = new OfflineAudioContext(1, Math.ceil(total * SR), SR);
      const lim = off.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .2; lim.connect(off.destination);
      const o = off.createGain(); o.gain.value = .9; o.connect(lim);
      let upTo;
      if (kind === 'jazz') upTo = JAZZ.renderAt(jazzTrack(al.key, i, T), { seed: grSeed(al.key + T), dur }, off, o);
      else upTo = (kind === 'rock' ? RKS : CLS).render(off, o, len);
      // render two seconds at a time, adding each stretch's notes just before it plays
      const W = 2; upTo(W * 2);
      for (let t = W; t < total; t += W) off.suspend(t).then(() => { upTo(t + W * 2); onProg && onProg(t / total * .7); off.resume(); });
      try { buf = await off.startRendering(); }
      finally { if (kind === 'rock') ROCKB.setup(null); else if (kind !== 'jazz') PAR.setup(null); }   // the live player rebuilds its own next time
    }
    onProg && onProg(.7);
    await lame();
    const ch = [buf.getChannelData(0)], mono = buf.numberOfChannels === 1 || true, enc = new lamejs.Mp3Encoder(1, buf.sampleRate, 160), out = [], N = 1152 * 40;
    let src = buf.getChannelData(0); if (buf.numberOfChannels > 1) { const r = buf.getChannelData(1); src = new Float32Array(src.length); const l = buf.getChannelData(0); for (let k = 0; k < src.length; k++) src[k] = (l[k] + r[k]) * .5; }
    let pk = 0; for (let k = 0; k < src.length; k++) { const v = src[k] < 0 ? -src[k] : src[k]; if (v > pk) pk = v; }
    const gain = pk > 0 ? Math.min(2.5, .9 / pk) : 1;     // bring each file up to full volume
    const pcm = new Int16Array(N);
    for (let p = 0; p < src.length; p += N) {
      const n = Math.min(N, src.length - p); for (let k = 0; k < n; k++) { const v = Math.max(-1, Math.min(1, src[p + k] * gain)); pcm[k] = v < 0 ? v * 32768 : v * 32767; }
      const mp = enc.encodeBuffer(n === N ? pcm : pcm.subarray(0, n)); if (mp.length) out.push(new Uint8Array(mp));
      if ((p / N) % 8 === 0) { onProg && onProg(.7 + .3 * p / src.length); await new Promise(r => setTimeout(r, 0)); }
    }
    const end = enc.flush(); if (end.length) out.push(new Uint8Array(end));
    onProg && onProg(1);
    return new Blob(out, { type: 'audio/mpeg' });
  }
  async function download(al, i, onProg) {
    if (st.playing && /classical|space|rock/.test(st.kind)) pause();
    const blob = await renderTrack(al, i, onProg), name = `${al.artist} - ${al.tracks[i][0]}`.replace(/[\\/:*?"<>|]+/g, '').trim() + '.mp3';
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); return name;
  }
  return { play, pause, resume, toggle, next, prev, seek, stop, state, kindOf, download, renderTrack, on: f => st.listeners.add(f) };
})();

})();
