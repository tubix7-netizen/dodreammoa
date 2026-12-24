// Recorded sound for the village: a marimba and glockenspiel scale, drums,
// harp and celesta flourishes, real knocks, digging, water and coins, and a
// few songs by real musicians for each scene that take turns (audio/CREDITS.txt).
// Files are decoded once after the first tap. Anything not decoded yet is
// skipped rather than delayed, so a sound never arrives late.
(() => {
  'use strict';
  const BASE = 'audio/';
  // Each scene plays its songs in turn: [file, seconds until the next one],
  // which is the song and a short rest (printed by sound-lab/somang_tunes.py).
  // The playground's games have a scene each, shared with their maps. While a
  // hymn is played on the drum the scene is 'quiet': the hymn is the music.
  const LISTS = {
    town: [['whistle', 121.45], ['strum', 134.4], ['yippee', 128.4], ['walk', 110.91], ['bunny', 161.5]],
    puzzle: [['icecream', 84.75], ['kitty', 103.75], ['shopping', 89.25]],
    snow: [['christmas', 99.2], ['puppy', 97.7]],
    road: [['convoy', 97.55], ['break', 100.55]],
    tower: [['glouglou', 74.25], ['poupi', 55.98]],
    fair: [['diner', 130.55], ['truck', 49.8], ['tarantella', 53.43]],
    sky: [['level1', 104.5], ['contest', 104.4]],
    stairs: [['mascot', 114.95], ['school', 55.26]],
    nest: [['mushrooms', 62.11], ['grand', 99.45]],
    jump: [['skate', 48.4], ['store', 95.55]],
    train: [['garden', 98.9], ['home', 66.4]],
    hymn: [['joyful', 49.50], ['beautiful', 51.80]]
  };
  const turn = Object.fromEntries(Object.keys(LISTS).map(k => [k, 0]));
  // The next song is fetched this long before it starts, and waited for at
  // most this long after, before the last one plays again.
  const AHEAD = 20, PATIENCE = 8;
  // Breeze, songbirds, a dove and a wind chime under the village. It follows
  // the sound effects switch, so the town is never silent with music off.
  const AIR = ['amb/air', 36], AIR_LEVEL = .55;
  const TONES = [55,60,62,64,67,69,71,72,74,76,79,81,83,84,86,88,91,93,96];
  const CLIPS = ['pop1','pop2','pop3','pop4','sparkle','paper','page','swish','cards','tap','swap','invalid','sale',
    'chirp','hello','stepl','stepr','jump','land','glide','settle','splash','ignite','beat1','beat2','beat3',
    'roll','curtain','duethit','duetbig','power','buddy','title','finish','win','lose','build',
    'gift','draw','twinkle','sprout','water','brush','mallet','clock','hammer','don','ka','donbig','kabig','dongdong',
    'knock1','knock2','knock3','stone1','stone2','dig1','dig2','sweep1','sweep2','snip1','snip2',
    'grass1','grass2','grass3','grass4',
    'roar','trumpet','croak','oink','neigh','meow','woof','squeak','snore','boing','whistle',
    ...TONES.map(n => 't' + n)];
  const MUSIC_LEVEL = .5;

  let ctx, effects, musicBus, sfxOn = true, musicOn = false, lastPop = -1, lastCollect = -1;
  // Sounds that repeat have several takes; the same one never plays twice running.
  const TAKES = {pop: 4, grass: 4, knock: 3, stone: 2, dig: 2, sweep: 2, snip: 2}, last = {};
  let want = 'town', view = 'town', song = null, air = null, warming = false;
  const sounds = new Map(), loading = new Map();
  const visible = () => !globalThis.document?.hidden;

  function decode(data) {
    return new Promise((resolve, reject) => {
      const p = ctx.decodeAudioData(data, resolve, reject);
      if (p?.then) p.then(resolve, reject);
    });
  }
  // Skip encoder padding or silence before the attack so taps feel immediate.
  function onset(buffer) {
    const data = buffer.getChannelData(0), end = Math.min(data.length, Math.floor(buffer.sampleRate * .06));
    for (let i = 0; i < end; i++) if (Math.abs(data[i]) > .0016) return Math.max(0, i - 24) / buffer.sampleRate;
    return 0;
  }
  function fetchSound(path, trim) {
    if (sounds.has(path)) return Promise.resolve(sounds.get(path));
    if (loading.has(path)) return loading.get(path);
    const job = fetch(BASE + path + '.mp3' + (path.startsWith('sfx/') ? '?r=2' : '')).then(r => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then(decode).then(buffer => {
      const entry = {buffer, lead: trim ? onset(buffer) : 0};
      sounds.set(path, entry);
      return entry;
    }).catch(() => null).finally(() => loading.delete(path));
    loading.set(path, job);
    return job;
  }
  // Effects first, a few at a time, so the first match already has its tone.
  function warm() {
    if (warming || !ctx) return;
    warming = true;
    const queue = ['tap','pop1','pop2','pop3','pop4','swap','invalid', ...TONES.map(n => 't' + n), ...CLIPS]
      .filter((n, i, all) => all.indexOf(n) === i);
    let active = 0;
    const pump = () => {
      while (active < 4 && queue.length) {
        active++;
        fetchSound('sfx/' + queue.shift(), true).finally(() => { active--; pump(); });
      }
    };
    pump();
  }

  function clip(name, delay = 0, gain = 1, rate = 1) {
    const entry = sounds.get('sfx/' + name);
    if (!entry) return;
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    source.buffer = entry.buffer;
    source.playbackRate.value = rate;
    amp.gain.value = gain;
    source.connect(amp);
    amp.connect(effects);
    source.onended = () => amp.disconnect();
    source.start(ctx.currentTime + .004 + delay, entry.lead);
  }
  function take(name) {
    const count = TAKES[name];
    let i = 1 + Math.floor(Math.random() * count);
    if (i === last[name]) i = i % count + 1;
    last[name] = i;
    return name + i;
  }
  // Nearest recorded pitch, nudged by at most a semitone and a half.
  function tone(pitch, delay = 0, gain = .5) {
    let best = TONES[0];
    for (const n of TONES) if (Math.abs(n - pitch) < Math.abs(best - pitch)) best = n;
    clip('t' + best, delay, gain, Math.pow(2, (pitch - best) / 12));
  }

  // ---------------------------------------------------------------- music
  const tune = (key, i) => 'music/' + LISTS[key][i % LISTS[key].length][0];
  // Passes start on a fixed grid: each one at the previous start plus its period.
  function pass(s, buffer, at) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(s.gain);
    const late = Math.max(0, ctx.currentTime + .03 - at);
    src.start(at + late, late);
    s.sources.add(src);
    src.onended = () => { s.sources.delete(src); src.disconnect(); };
  }
  function stopLoop(s, fade) {
    if (!s) return;
    clearInterval(s.timer);
    const t = ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setValueAtTime(s.gain.gain.value, t);
    s.gain.gain.linearRampToValueAtTime(0, t + fade);
    for (const src of s.sources) try { src.stop(t + fade + .05); } catch {}
    setTimeout(() => s.gain.disconnect(), (fade + .3) * 1000);
    for (const path of s.paths) sounds.delete(path);
  }
  function stopSong(s, fade) {
    if (!s) return;
    s.paths = LISTS[s.key].map((_, i) => tune(s.key, i));
    stopLoop(s, fade);
  }
  // One song stays decoded, two only around a change, which keeps a phone's
  // memory small however long the list.
  function schedule(s) {
    const horizon = ctx.currentTime + 1.2, list = LISTS[s.key];
    while (s.next < horizon) {
      let i = turn[s.key], entry = sounds.get(tune(s.key, i));
      if (!entry) {                      // still on its way, or offline
        fetchSound(tune(s.key, i), false);
        if (ctx.currentTime < s.next + PATIENCE) return;
        i = s.last;
        entry = sounds.get(tune(s.key, i));
        if (!entry) return;
      }
      s.next = Math.max(s.next, ctx.currentTime + .04);
      pass(s, entry.buffer, s.next);
      s.next += list[i][1];
      s.last = i;
      turn[s.key] = (i + 1) % list.length;
      list.forEach((_, k) => { if (k !== i) sounds.delete(tune(s.key, k)); });
    }
    if (s.next < ctx.currentTime + AHEAD) fetchSound(tune(s.key, turn[s.key]), false);
  }
  function startSong(key) {
    const t = ctx.currentTime + .05, old = song, gain = ctx.createGain();
    gain.connect(musicBus);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + (old ? .9 : 1.6));
    if (old) stopSong(old, 1.1);
    const s = {key, gain, sources: new Set(), timer: 0, next: t, last: turn[key], paths: []};
    song = s;
    schedule(s);
    s.timer = setInterval(() => schedule(s), 400);
  }
  function playMusic() {
    if (!ctx || !musicOn || !want || !visible() || ctx.state !== 'running') return;
    if (song?.key === want) return;
    const key = want;
    fetchSound(tune(key, turn[key]), false).then(entry => {
      if (!entry || key !== want || !musicOn || !visible() || song?.key === key) return;
      startSong(key);
    });
  }
  function startAir() {
    if (air) return;
    const t = ctx.currentTime + .05, gain = ctx.createGain();
    gain.connect(effects);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(AIR_LEVEL, t + 2.5);
    const s = air = {gain, sources: new Set(), timer: 0, next: t, paths: [AIR[0]]};
    const tick = () => {
      const entry = sounds.get(AIR[0]);
      if (!entry || s !== air) return;
      while (s.next < ctx.currentTime + 1.2) { pass(s, entry.buffer, s.next); s.next += AIR[1]; }
    };
    fetchSound(AIR[0], false).then(() => { if (s === air) { s.next = Math.max(s.next, ctx.currentTime + .05); tick(); } });
    s.timer = setInterval(tick, 400);
  }
  // A view without songs of its own keeps the town's.
  function scene(name) {
    view = name;
    want = piece.playing || name === 'quiet' ? '' : LISTS[name] ? name : 'town';
    sync();
  }

  // ------------------------------------------------------------- one piece
  // The drum game follows a whole hymn to the hair. It is decoded before it
  // starts and played once; time() is what is heard at this very moment, with
  // the delay of the speaker taken off. Browsers leave different amounts of
  // padding at the head of an mp3, so the first click of the count-in, whose
  // place is known, tells how far this one has slipped.
  const PIECE_LEVEL = .62;
  const piece = {path: '', buffer: null, skew: 0, playing: null, job: null};
  function firstClick(buffer) {
    const rate = buffer.sampleRate, n = Math.min(buffer.length, Math.floor(rate * 1.2));
    const rows = Array.from({length: buffer.numberOfChannels}, (_, i) => buffer.getChannelData(i));
    let top = 0;
    const at = i => { let v = 0; for (const r of rows) v = Math.max(v, Math.abs(r[i])); return v; };
    for (let i = 0, z = Math.min(n, Math.floor(rate * .5)); i < z; i++) top = Math.max(top, at(i));
    for (let i = 0; i < n; i++) if (at(i) > top * .5) return i / rate;
    return 0;
  }
  const track = {
    load(path, click) {
      if (!ctx || !(sfxOn || musicOn)) return Promise.resolve(false);
      if (piece.path === path) return piece.buffer ? Promise.resolve(true) : piece.job;
      track.stop(.1);
      piece.path = path; piece.buffer = null;
      const job = piece.job = fetch(BASE + path + '.mp3').then(r => {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      }).then(decode).then(buffer => {
        if (piece.job !== job) return false;
        const slip = firstClick(buffer) - click;
        piece.buffer = buffer; piece.skew = Math.abs(slip) < .12 ? slip : 0;
        return true;
      }).catch(() => { if (piece.job === job) piece.path = ''; return false; });
      return job;
    },
    start(from = 0, {soft = false, fade = 0, length = 0} = {}) {
      track.stop(.05);
      if (!ctx || !piece.buffer || !visible() || !(soft ? musicOn : sfxOn || musicOn)) return false;
      const src = ctx.createBufferSource(), gain = ctx.createGain(), at = ctx.currentTime + .06, level = PIECE_LEVEL * (soft ? .7 : 1);
      src.buffer = piece.buffer;
      gain.gain.setValueAtTime(fade ? 0 : level, at);
      if (fade) gain.gain.linearRampToValueAtTime(level, at + fade);
      if (length) { gain.gain.setValueAtTime(level, at + length - 1.5); gain.gain.linearRampToValueAtTime(0, at + length); }
      src.connect(gain); gain.connect(effects.next);
      const head = Math.max(0, from + piece.skew);
      src.start(at, head);
      if (length) src.stop(at + length + .05);
      const run = piece.playing = {src, gain, at: at - head + piece.skew};
      src.onended = () => { gain.disconnect(); if (piece.playing === run) { piece.playing = null; if (view !== 'quiet') scene(view); } };
      want = ''; sync();
      return true;
    },
    stop(fade = .15) {
      const run = piece.playing; if (!run) return;
      piece.playing = null;
      const t = ctx.currentTime;
      try { run.gain.gain.cancelScheduledValues(t); run.gain.gain.setValueAtTime(run.gain.gain.value, t); run.gain.gain.linearRampToValueAtTime(0, t + fade); run.src.stop(t + fade + .02); } catch {}
      if (view !== 'quiet') scene(view);
    },
    // Back in the village: a whole hymn takes some thirty megabytes.
    free() { track.stop(); piece.path = ''; piece.buffer = piece.job = null; },
    on: () => !!piece.playing,
    time() {
      const late = Math.min(.35, ctx.outputLatency || ctx.baseLatency || 0);
      return ctx.currentTime - piece.playing.at - late;
    }
  };

  function sync() {
    if (!ctx) return;
    const t = ctx.currentTime;
    effects.gain.setTargetAtTime(visible() && sfxOn ? 1 : 0, t, .012);
    if (piece.playing && (!visible() || !(sfxOn || musicOn))) track.stop(.05);
    const active = visible() && musicOn && !!want && ctx.state === 'running';
    if (!active && song) {
      stopSong(song, .4);
      song = null;
    } else if (active) playMusic();
    const breeze = visible() && sfxOn && want === 'town' && ctx.state === 'running';
    if (!breeze && air) { stopLoop(air, .8); air = null; }
    else if (breeze) startAir();
  }

  function unlock() {
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        try { ctx = new Audio({latencyHint: 'interactive'}); } catch { ctx = new Audio(); }
        effects = ctx.createGain();
        musicBus = ctx.createGain();
        musicBus.gain.value = MUSIC_LEVEL;
        // A gentle limiter keeps stacked cascades from clipping on phones.
        const glue = ctx.createDynamicsCompressor();
        glue.threshold.value = -9; glue.knee.value = 8; glue.ratio.value = 4;
        glue.attack.value = .003; glue.release.value = .2;
        effects.next = glue;
        effects.connect(glue);
        musicBus.connect(glue);
        glue.connect(ctx.destination);
        ctx.onstatechange = sync;
        warm();
        sync();
      }
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
    } catch { ctx = null; }
  }

  const POP_SCALE = [67,69,72,74,76,79,81,84,86,88,91,93,96];
  function play(name, depth = 1) {
    if (!sfxOn || !ctx || !visible() || ctx.state === 'closed') return;
    switch (name) {
      case 'pop':
      case 'power': {
        // A fast cascade can settle several waves in one frame. Keep one attack.
        const now = ctx.currentTime;
        if (now >= lastPop && now - lastPop < .055) break;
        lastPop = now;
        const level = Math.min(8, Math.max(0, Math.floor(depth) - 1)), n = POP_SCALE[level];
        if (name === 'power') {
          clip('power', 0, .82);
          tone(n, .01, .34);
          break;
        }
        clip(take('pop'), 0, .62, .94 + level * .045);
        tone(n, .012, .46);
        if (level >= 2) tone(POP_SCALE[level + 2], .074, .2);
        if (level >= 4) clip('sparkle', .03, .14 + level * .02);
        break;
      }
      case 'duet': {
        const rainbow = depth >= 2, impact = rainbow ? .45 : .25;
        const climb = rainbow ? [60,67,72,76,79,83] : [67,72,76];
        const delays = rainbow ? [0,.096,.181,.256,.324,.38] : [0,.097,.177];
        climb.forEach((p, i) => tone(p, delays[i], .3 + i * .03));
        clip('swish', impact - .14, .5);
        clip(rainbow ? 'duetbig' : 'duethit', impact, .8);
        break;
      }
      case 'curtain': {
        const scale = [60,64,67,72,76,79,84,88];
        clip('curtain', 0, .72);
        for (let i = 0; i < Math.min(8, depth); i++) tone(scale[i], .09 + i * .046, .3);
        break;
      }
      case 'beat': clip(depth >= 3 ? 'beat3' : depth === 2 ? 'beat2' : 'beat1', 0, depth >= 3 ? .8 : .85); break;
      // The hymn drum: skin, rim, a big stroke of each, and the festival bell.
      case 'don': clip('don', 0, .95); break;
      case 'ka': clip('ka', 0, .95); break;
      case 'donbig': case 'kabig': clip(name, 0, .8); break;
      case 'dongdong': clip('dongdong', 0, .75); clip('sparkle', .03, .4); break;
      case 'step': clip(depth === 2 ? 'stepr' : 'stepl', 0, .8); break;
      // Dream's footfalls in the village: soft, alternating, a little uneven.
      case 'stride': clip(take('grass'), 0, .5, .94 + Math.random() * .12); break;
      case 'mail': {
        const index = Math.max(0, Math.min(8, Math.floor(depth) - 1));
        const pitch = [64,67,69,72,74,76,79,81,84][index];
        clip('paper', 0, .55);
        tone(pitch, 0, .5);
        tone(pitch + 7, .063, .26);
        if (index % 3 === 2) tone(pitch + 12, .127, .18);
        break;
      }
      case 'chain': {
        const pitch = depth >= 2 ? 72 : 67;
        clip('paper', 0, .5);
        tone(pitch, 0, .5);
        tone(pitch + 7, .057, .28);
        if (depth >= 2) tone(84, .108, .2);
        break;
      }
      case 'shuffle':
        clip('cards', 0, .75);
        [64,69,72,76,72,79].forEach((p, i) => tone(p, .05 + i * .047, .2));
        break;
      case 'collect': {
        // Pieces land in the bar a few at a time: a soft plink that climbs.
        const now = ctx.currentTime;
        if (now - lastCollect < .045) break;
        lastCollect = now;
        tone([79,81,84,86,88,91][Math.floor(depth) % 6], 0, .13);
        break;
      }
      case 'make':
        clip('sparkle', 0, .42);
        [76,83,88].forEach((p, i) => tone(p, .02 + i * .06, .24 - i * .04));
        break;
      case 'cheer': {
        const level = Math.max(1, Math.min(5, Math.floor(depth)));
        [72,76,79,84,88,91,96].slice(0, 2 + level).forEach((p, i) => tone(p, i * .052, .3 - i * .015));
        if (level >= 2) clip('sparkle', .05, .3 + level * .05);
        if (level >= 4) clip('swish', 0, .35);
        break;
      }
      case 'bonus':
        clip('ignite', 0, .6);
        clip('swish', .08, .4);
        [67,72,76,79,84,88].forEach((p, i) => tone(p, .1 + i * .07, .3));
        break;
      case 'star': {
        const i = Math.max(1, Math.min(3, Math.floor(depth)));
        tone([76,81,88][i - 1], 0, .42);
        tone([83,88,96][i - 1], .06, .22);
        clip('sparkle', .02, .35);
        break;
      }
      // Chores around the village: one stroke each, a little uneven.
      case 'knock': case 'stone': case 'dig': case 'sweep': case 'snip':
        clip(take(name), 0, .8, .95 + Math.random() * .1); break;
      // A nail going in: a little higher with every stroke (depth 0 to 1).
      case 'hammer': clip('hammer', 0, .85, .92 + .26 * (depth || 0) + Math.random() * .04); clip('knock' + (1 + Math.floor(Math.random() * 3)), .01, .3, 1.1); break;
      case 'water': clip('water', 0, .7); break;
      case 'sprout': clip('sprout', 0, .8); break;
      // The puzzle's tools and presents.
      case 'gift': case 'draw': case 'brush': case 'mallet': clip(name, 0, .82); break;
      case 'clock': case 'twinkle': clip(name, 0, .75); break;
      case 'bolt': clip('swish', 0, .8, .8); clip('ignite', .02, .42, 1.12); break;
      // Each character's own voice (cast.js), never quite the same twice.
      case 'roar': case 'trumpet': case 'croak': case 'oink': case 'neigh': case 'meow': case 'woof': case 'squeak': case 'snore': case 'boing':
        clip(name, 0, .8, .96 + Math.random() * .09); break;
      case 'whistle': clip('whistle', .12, .6); break;
      case 'swish': clip('swish', 0, .7); break;
      case 'pull': clip('swish', 0, .7, .66); tone(67, .03, .2); tone(74, .1, .2); break;
      case 'title': clip('title', 0, .78); break;
      case 'win': clip('win', 0, .8); break;
      case 'lose': clip('lose', 0, .7); break;
      case 'finish': clip('finish', 0, .78); break;
      case 'build': clip('build', 0, .78); break;
      case 'buddy': clip('buddy', 0, .78); break;
      case 'roll': clip('roll', 0, .8); break;
      case 'ignite': clip('ignite', 0, .8); break;
      case 'fever':
        clip('ignite', 0, .85); clip('beat3', 0, .9); clip('beat2', .16, .8); clip('beat3', .32, .95);
        [67,71,74,79,83,86,91].forEach((p, i) => tone(p, .06 + i * .05, .3));
        break;
      case 'tap': clip('tap', 0, .7); break;
      case 'swap': clip('swap', 0, .6); break;
      case 'invalid': clip('invalid', 0, .6); break;
      case 'sale': clip('sale', 0, .6); break;
      case 'chirp': clip('chirp', 0, .62); break;
      case 'hello': clip('hello', 0, .62); break;
      case 'jump': clip('jump', 0, .62); break;
      case 'land': clip('land', 0, .62); break;
      case 'glide': clip('glide', 0, .5); break;
      case 'settle': clip('settle', 0, .6); break;
      case 'splash': clip('splash', 0, .72); break;
      case 'page': clip('page', 0, .6); break;
    }
  }

  globalThis.document?.addEventListener('visibilitychange', () => {
    if (visible() && ctx && (sfxOn || musicOn)) unlock();
    sync();
  });
  globalThis.Sounds = Object.freeze({
    unlock, play, scene, track: Object.freeze(track),
    settings(sfx, bgm) {
      sfxOn = Boolean(sfx);
      musicOn = Boolean(bgm);
      sync();
    }
  });
})();
