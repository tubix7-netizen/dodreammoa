// A little chamber waltz follows Dream between the meadow and the board.
(() => {
  'use strict';
  let ctx, effects, music, strings, rustle, crunch, skin, shimmer, timer, next, step = 0;
  let sfxOn = true, musicOn = false, lastPop = -1;
  let flute, mallet, nylon, sceneId = 0, eighth = .308;
  const visible = () => !globalThis.document?.hidden;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function note(bus, t, pitch, duration, volume, wave = 'sine', slide = 0, attack = .008) {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    if (typeof wave === 'string') osc.type = wave;
    else osc.setPeriodicWave(wave);
    osc.frequency.setValueAtTime(hz(pitch), t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz(pitch + slide), t + duration * .58);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + attack);
    amp.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(amp);
    amp.connect(bus);
    osc.start(t);
    osc.stop(t + duration + .01);
  }

  // Bass, two inner voices and six melody slots. The first call also appears
  // in the title chime. The bridge answers it in a lower register.
  const score = [
    [48,55,64, 76,0,79,81,0,79], [47,55,62, 74,0,0,0,0,71],
    [45,52,60, 72,0,76,79,0,76], [41,53,60, 69,0,0,0,0,0],
    [48,55,64, 67,0,72,76,0,74], [40,52,59, 71,0,0,67,0,0],
    [38,53,57, 69,0,72,76,0,72], [43,55,62, 74,0,0,0,0,0],
    [45,52,60, 76,0,79,84,0,81], [40,52,59, 79,0,0,0,0,76],
    [41,53,60, 77,0,76,72,0,69], [48,55,64, 67,0,0,0,0,0],
    [38,50,57, 65,0,69,74,0,76], [43,55,62, 79,0,0,74,0,71],
    [48,55,64, 72,0,0,0,0,0],   [48,55,64, 0,0,0,67,0,72],

    [41,57,64, 0,69,72,76,0,72], [43,55,62, 71,0,0,74,0,0],
    [40,55,62, 0,67,71,74,0,71], [45,52,60, 69,0,0,0,0,64],
    [38,53,60, 65,0,69,72,74,0], [40,55,59, 71,0,0,67,0,0],
    [41,57,60, 72,0,0,69,0,72],  [43,55,62, 74,0,0,0,71,74],

    [48,55,64, 76,0,79,81,0,79], [47,55,62, 74,0,0,71,0,74],
    [45,55,60, 76,0,79,84,0,81], [43,55,62, 79,0,0,0,0,0],
    [41,53,60, 77,0,76,72,0,69], [43,55,59, 74,0,0,71,0,67],
    [48,55,64, 72,0,0,0,0,0],   [48,55,64, 0,0,0,0,0,0]
  ];

  // Keep the phrase continuous through sky changes. Only new notes change
  // instrumentation, and a short tempo glide leaves sounding notes intact.
  const tempos = [.308,.351,.411,.269];
  function scene(view, sky = 0) {
    sceneId = view === 'puzzle' ? 3 : sky === 2 ? 2 : sky === 1 ? 1 : 0;
    if (!timer) eighth = tempos[sceneId];
  }

  function breath(t, pitch, length, volume) {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.setPeriodicWave(flute);
    osc.frequency.setValueAtTime(hz(pitch - .12), t);
    osc.frequency.exponentialRampToValueAtTime(hz(pitch), t + .064);
    amp.gain.setValueAtTime(0,t);
    amp.gain.linearRampToValueAtTime(volume,t + .055);
    amp.gain.linearRampToValueAtTime(volume*.58,t + length*.68);
    amp.gain.exponentialRampToValueAtTime(.0001,t + length + .15);
    osc.connect(amp);
    amp.connect(music);
    osc.start(t);
    osc.stop(t + length + .16);
  }

  function playBar(t, bar, beat, reprise) {
    const row = score[bar], melody = row[3+beat];
    const dusk = sceneId === 1, night = sceneId === 2, puzzle = sceneId === 3;
    const reply = (bar + reprise) % 2 === 1;
    const soft = night ? .72 : puzzle ? .76 : .94;
    if (!beat) {
      note(music,t,row[0],eighth*6.8,.043*soft,nylon,0,.022);
      // A quiet sustained harmony under each second phrase at sunset.
      if ((dusk || night) && bar%4 === 2)
        breath(t+.042,row[1],eighth*5.4,night ? .010 : .013);
    }
    const offbeat = night ? (beat===2 || beat===4) :
      puzzle ? (beat===2 || beat===4 || beat===5 && bar%4===2) :
      (beat===1 || beat===4 || beat===3 && !reply);
    if (offbeat) {
      const high = beat===3 || beat===4 && (reply || night || puzzle);
      note(music,t+.013,row[high ? 2 : 1],puzzle ? .81 : 1.34,.019*soft,nylon,0,.012);
    }
    // Leave room for match sounds and give the music box longer rests.
    if (!melody || (night || puzzle) && beat===5 && bar%4!==3) return;
    const volume = soft * (beat%3 ? .031 : .041);
    if (night) {
      note(music,t,melody,2.24,volume,'sine',0,.013);
      note(music,t,melody+16,.43,volume*.18,'sine',0,.005);
      if (!beat && reply) note(music,t+eighth,melody-12,1.86,.009,strings,0,.03);
    } else if (!puzzle && (dusk ? !reply : reply)) {
      let span = 1;
      while (span < 3 && beat+span < 6 && !row[3+beat+span]) span++;
      breath(t,melody,eighth*span,volume*.68);
    } else {
      const voice = dusk ? nylon : puzzle && reply ? strings : mallet;
      note(music,t,melody,puzzle ? .74 : 1.24,volume,voice,0,.009);
      if (!beat && !puzzle) note(music,t+eighth*.72,melody,1.18,.006,'sine');
    }
  }

  function schedule() {
    if (!musicOn || !visible() || ctx.state !== 'running') return;
    next = Math.max(next, ctx.currentTime + .01);
    while (next < ctx.currentTime + .18) {
      eighth += (tempos[sceneId]-eighth)*.38;
      const bars = Math.floor(step/6);
      playBar(next,bars%score.length,step%6,Math.floor(bars/score.length));
      next += eighth;
      step = (step + 1) % (score.length * 12);
    }
  }

  function sync() {
    if (!ctx) return;
    const active = visible() && musicOn && ctx.state === 'running';
    effects.gain.setTargetAtTime(visible() && sfxOn ? 1 : 0, ctx.currentTime, .012);
    music.gain.setTargetAtTime(active ? 1 : 0, ctx.currentTime, .06);
    if (!active && timer) {
      clearInterval(timer);
      timer = null;
    } else if (active && !timer) {
      next = ctx.currentTime + .04;
      schedule();
      timer = setInterval(schedule, 100);
    }
  }
  function unlock() {
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        skin = shimmer = null;
        effects = ctx.createGain();
        music = ctx.createGain();
        music.gain.value = 0;
        music.connect(ctx.destination);
        effects.connect(ctx.destination);
        const timbre = partials => ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials));
        strings = timbre([0,1,.21,.09,.055,.019]);
        flute = timbre([0,1,.045,.128,.01,.025]);
        mallet = timbre([0,1,.027,0,.147,0,.014]);
        nylon = timbre([0,1,.34,.116,.037,.052,.024,.008]);
        rustle = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .19), ctx.sampleRate);
        const samples = rustle.getChannelData(0);
        let low = 0;
        for (let i = 0; i < samples.length; i++) {
          low += .19 * (Math.random() * 2 - 1 - low);
          samples[i] = .072 * low * Math.pow(Math.sin(i / samples.length * Math.PI), 2);
        }
        // A short rounded thump and a scattering of tiny candy-shell cracks.
        // Reuse one sample so even a long cascade needs only one source per hit.
        crunch = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .12), ctx.sampleRate);
        const pcm = crunch.getChannelData(0);
        let phase = 0, noise = 0, burst = 0;
        for (let i = 0; i < pcm.length; i++) {
          const u = i / ctx.sampleRate;
          phase += 2 * Math.PI * (133 + 247 * Math.exp(-u * 104)) / ctx.sampleRate;
          if (i===0 || Math.random() < 134/ctx.sampleRate) burst = .58 + Math.random()*.42;
          burst *= Math.exp(-568 / ctx.sampleRate);
          noise += .49 * (Math.random()*2 - 1 - noise);
          pcm[i] = Math.min(1, u*710) * (.18*Math.sin(phase)*Math.exp(-u*50)
            + .265 * noise * burst * Math.exp(-u*23)) * Math.min(1, (.12-u)*200);
        }
        // Warm the kit between frames before its first roll on mobile.
        globalThis.requestIdleCallback?.(() => {
          if (ctx && !skin && sfxOn && visible()) makeKit();
        });
        ctx.onstatechange = sync;
        sync();
      }
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
    } catch { ctx = null; }
  }

  // Reuse the filtered paper noise for wing beats, water and fluttering mail.
  function flutter(t, speed, strength) {
    const air = ctx.createBufferSource(), amp = ctx.createGain();
    air.buffer = rustle;
    air.playbackRate.value = speed;
    amp.gain.value = strength;
    air.connect(amp);
    amp.connect(effects);
    air.start(t);
  }

  // Bake a tuned drum head and brushed cymbal once. The higher membrane
  // modes keep each hit audible on a small speaker with little bass.
  function makeKit() {
    const {min, sin, exp, imul} = Math;
    const rate = min(32000, ctx.sampleRate), tau = 2 * Math.PI;
    const sample = seconds => ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    skin = sample(.51);
    shimmer = sample(.69);
    const head = skin.getChannelData(0), wire = shimmer.getChannelData(0);
    let phase = 0, prev = 0, seed = 24680;
    for (let i = 0; i < wire.length; i++) {
      const u = i / rate, attack = min(1, 720 * u);
      seed = imul(1664525, seed) + 1013904223 | 0;
      const white = seed / 2147483648, high = white - prev;
      prev = white;
      if (i < head.length) {
        phase += tau * 130.813 * (1 + 1.48 * exp(-155*u) + .20 * exp(-31*u)) / rate;
        head[i] = attack * min(1, (head.length - 1 - i) * 180 / rate) * (
          .156 * sin(phase) * exp(-12*u) +
          .079 * sin(phase*1.594) * exp(-18*u) +
          .046 * sin(phase*2.138) * exp(-27*u) +
          (.047 * white + .035 * sin(phase*5.14)) * exp(-159*u));
      }
      const brass = sin(tau*2103*u) + sin(tau*3227*u) + sin(tau*4638*u);
      wire[i] = attack * min(1, (wire.length - 1 - i) * 150 / rate) * (
        .113 * white * exp(-29*u) +
        (.033 * high + .006 * brass) * exp(-7.4*u));
    }
  }

  function drum(t, speed, volume, metallic = false) {
    if (!skin) makeKit();
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    source.buffer = metallic ? shimmer : skin;
    source.playbackRate.value = speed;
    amp.gain.value = volume;
    source.connect(amp);
    amp.connect(effects);
    source.start(t);
  }

  function play(name, depth = 1) {
    if (!sfxOn || !ctx || !visible() || ctx.state === 'closed') return;
    const t = ctx.currentTime + .004;
    const hit = (n, len, vol, delay = 0, slide = 0, wave = strings) =>
      note(effects, t + delay, n, len, vol, wave, slide, .004);
    const run = (notes, spacing, length, vol) => notes.forEach((n,i) => hit(n,length,vol,i * spacing));
    switch (name) {
      case 'duet': {
        // Accelerate into the collision, leaving the bright attack to 'power'.
        const rainbow = depth >= 2, impact = rainbow ? .45 : .25;
        const climb = rainbow ? [60,67,72,76,79,83] : [67,72,76];
        const delays = rainbow ? [0,.096,.181,.256,.324,.38] : [0,.097,.177];
        climb.forEach((pitch,i) => hit(pitch,.141,.046+i*.004,delays[i],0,i%2 ? nylon : mallet));
        flutter(t+impact-.127,1.68,.87);
        drum(t+impact,rainbow ? .75 : 1,rainbow ? .48 : .39);
        note(effects,t+impact,rainbow ? 84 : 79,.54,.032,'sine',0,.026);
        break;
      }
      case 'curtain': {
        const scale=[60,64,67,72,76,79,84,88];
        drum(t,1.22,.45);
        for(let i=0;i<depth;i++)hit(scale[i],.28,.042,.09+i*.046,0,mallet);
        hit(84,.72,.051,.47,0,'sine');
        drum(t+.46,.92,.33,true);
        break;
      }
      case 'beat':
        if (depth >= 3) {
          drum(t, 1.498, .86);
          drum(t+.002, 1, .78, true);
          hit(84, .51, .038, .031, 0, 'sine');
          hit(91, .42, .024, .089, 0, 'sine');
        } else if (depth === 2) {
          drum(t, 1.26, .82);
          drum(t+.082, 1.334, .55);
        } else drum(t, 1, .94);
        break;
      case 'roll':
        [0,.071,.13,.18,.222].forEach((delay,i) => drum(t+delay, 1+i*.12, .22+i*.046));
        run([67,72,76,79], .064, .35, .052);
        drum(t+.26, 1.18, .37, true);
        hit(84, .72, .062, .26);
        hit(91, .43, .024, .337, 0, 'sine');
        break;
      case 'buddy':
        // Unwrapping rustle, a bell answer, then the waltz's C-major chord.
        flutter(t, 1.38, .86);
        run([79,76,81,84], .086, .56, .066);
        hit(60, .84, .061, .258);
        hit(67, .71, .039, .279);
        hit(96, .55, .021, .299, 0, 'sine');
        hit(91, .70, .024, .42, 0, 'sine');
        break;
      case 'title':
        // The first two beats of the village waltz with a high bell answer.
        note(effects, t, 48, 1.2, .055, strings, 0, .026);
        hit(55, .86, .043, .046);
        hit(64, .92, .039, .101);
        for (const [pitch, delay] of [[76, 0], [72, .104], [79, .207], [81, .31], [79, .465], [84, .62]]) {
          hit(pitch, pitch === 84 ? .99 : .52, .066, delay);
          hit(pitch + 12, .43, .014, delay + .015, 0, 'sine');
        }
        note(effects, t + .62, 60, 1.04, .063, strings, 0, .019);
        hit(76, .93, .041, .652);
        hit(91, .84, .023, .765, 0, 'sine');
        break;
      case 'chirp':
        note(effects, t, 76, .096, .069, 'sine', 10, .016);
        note(effects, t + .087, 88, .137, .064, 'sine', -6, .013);
        flutter(t, 1.93, .46);
        break;
      case 'step': {
        const right = depth === 2;
        hit(right ? 59 : 56, .074, .044, 0, -9);
        hit(right ? 69 : 67, .043, .014, .011, -5, 'sine');
        break;
      }
      case 'hello':
        hit(72, .16, .073, 0, 3);
        hit(79, .32, .068, .095, 1);
        hit(67, .42, .034, .11);
        break;
      case 'jump':
        flutter(t, 1.75, 1.2);
        flutter(t + .082, 1.42, .75);
        note(effects, t, 64, .19, .077, 'sine', 13, .019);
        note(effects, t + .085, 74, .22, .047, 'sine', 8, .023);
        break;
      case 'land':
        hit(55, .143, .084, 0, -13);
        hit(62, .086, .03, .024, -7, 'sine');
        flutter(t, 1.67, .46);
        break;
      case 'mail': {
        const index = Math.max(0, Math.min(8, Math.floor(depth) - 1));
        const pitch = [64, 67, 69, 72, 74, 76, 79, 81, 84][index];
        flutter(t, 1.32, .64);
        hit(pitch, .32, .092);
        hit(pitch + 7, .4, .052, .063, 0, 'sine');
        if (index % 3 === 2) hit(pitch + 12, .43, .026, .127, 0, 'sine');
        break;
      }
      case 'chain': {
        const pitch = depth >= 2 ? 72 : 67;
        flutter(t, 1.43, .63);
        hit(pitch, .3, .089);
        hit(pitch + 7, .37, .049, .057, 0, 'sine');
        if (depth >= 2) hit(84, .39, .03, .108, 0, 'sine');
        break;
      }
      case 'ignite':
        // A little accelerating snare roll under the takeoff flourish.
        [0, .062, .114, .156].forEach((delay, i) => {
          flutter(t + delay, 3.1 + i * .16, 1.32 + i * .25);
          hit(57 + i, .077, .051 + i * .009, delay, -6, 'triangle');
        });
        run([76, 79, 84, 88], .063, .48, .067);
        hit(60, .58, .076, .187);
        hit(91, .67, .036, .251, 0, 'sine');
        hit(96, .66, .02, .32, 0, 'sine');
        break;
      case 'glide':
        flutter(t, .88, 1.21);
        flutter(t + .079, 1.33, .7);
        note(effects, t, 69, .246, .027, 'sine', 9, .053);
        break;
      case 'settle':
        flutter(t, .73, .89);
        hit(84, .27, .035, 0, 0, 'sine');
        hit(79, .32, .04, .068);
        hit(72, .42, .045, .14);
        break;
      case 'splash':
        flutter(t, .68, 2);
        flutter(t + .016, 1.55, 1.65);
        hit(59, .24, .092, 0, -19, 'sine');
        hit(63, .112, .063, .085, 13, 'sine');
        hit(70, .096, .047, .158, 15, 'sine');
        hit(67, .146, .05, .237, 9, 'sine');
        break;
      case 'finish':
        run([67, 72, 76, 74], .083, .44, .076);
        hit(55, .54, .065);
        hit(60, .93, .068, .401);
        hit(76, .83, .061, .406);
        hit(79, .91, .062, .449);
        hit(84, 1.07, .077, .51);
        break;
      case 'sale': hit(81,.15,.036); hit(88,.23,.033,.082); break;
      case 'tap': hit(77,.085,.073,0,-3); hit(53,.065,.065); break;
      case 'swap': hit(65,.105,.071,0,6); hit(76,.09,.044,.049,2); break;
      case 'invalid': hit(55,.13,.092,0,-3); hit(50,.16,.075,.08,-3); break;
      case 'pop':
      case 'power': {
        // Very fast reduced-motion cascades may settle several waves in
        // one audio quantum. Keep a single attack there to avoid clipping.
        if (t >= lastPop && t-lastPop < .055) break;
        lastPop=t;
        const big = name === 'power';
        const level = Math.min(8, Math.max(0, Math.floor(depth)-1));
        const scale = [67,69,72,74,76,79,81,84,86,88,91,93,96];
        const n = scale[level];
        const bite = ctx.createBufferSource();
        bite.buffer = crunch;
        if (bite.playbackRate) bite.playbackRate.value = (big ? .83 : 1.03) + level*.021;
        bite.connect(effects);
        bite.start(t);
        // Three short pops, a soft plucked note and its high reflection.
        // Follow the visual stagger instead of stacking peaks on one sample.
        hit(56+level*.5,.094,.129,.003,10,'sine');
        hit(n-5,.081,.073,.027,5,'sine');
        hit(n,.089,.062,.055,7,'sine');
        hit(n,.37,.095,.038);
        hit(n+12,.29,.027,.072,0,'sine');
        if (level || big) hit(scale[level+2],.36,.063,.099);
        if (level>=2) {
          hit(52,.165,.117,.014,-14,'sine');
          hit(47,.14,.078,.151,-11,'sine');
          hit(scale[level+3],.4,.041,.162,0,'sine');
        }
        if (level>=4 || big) hit(scale[level+4],.42,.033,.216,0,'sine');
        if (big) {
          flutter(t+.013,1.03,1.27);
          hit(50,.24,.084,.012,-8);
          hit(n-12,.41,.067,.042);
          hit(n+7,.172,.034,.074,7,'sine');
        }
        break;
      }
      case 'win': run([60,67,72,76,79,84],.087,1.1,.086); hit(72,1.35,.055,.437); break;
      case 'lose': run([72,69,65,60],.145,.86,.07); break;
      case 'build': run([60,64,67,72,79],.079,.65,.09); hit(48,.49,.1,0,-3); break;
      case 'page':
      case 'shuffle': {
        const paper = ctx.createBufferSource();
        paper.buffer = rustle;
        paper.connect(effects);
        paper.start(t);
        if (name === 'shuffle') run([64,69,72,76,72,79],.047,.21,.059);
        break;
      }
    }
  }

  globalThis.document?.addEventListener('visibilitychange', () => {
    if (visible() && ctx && (sfxOn || musicOn)) unlock();
    sync();
  });
  globalThis.Sounds = Object.freeze({
    unlock, play, scene,
    settings(sfx, bgm) {
      sfxOn = Boolean(sfx);
      musicOn = Boolean(bgm);
      sync();
    }
  });
})();
