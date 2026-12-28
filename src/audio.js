const MASTER_LEVEL = 0.5;
const GEAR_SPEEDS = [0, 8, 16, 25, 35, 47, 64]; // m/s
const BURST_NOTES = [293.66, 440, 659.25, 739.99]; // D, A, E, F#

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}

function gainTo(context, output) {
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(output);
  return gain;
}

function filterTo(context, output, type, frequency, q = 0.707) {
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  filter.connect(output);
  return filter;
}

function oscillatorTo(context, output, type, frequency) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(output);
  return oscillator;
}

function envelope(param, start, attack, peak, duration) {
  const end = start + duration;
  param.cancelScheduledValues(start);
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(peak, start + attack);
  param.exponentialRampToValueAtTime(peak * 0.002, end - 0.012);
  param.linearRampToValueAtTime(0, end);
}

function makeNoise(context) {
  const buffer = context.createBuffer(2, 4 * context.sampleRate, context.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function makeGraph(context) {
  const limiter = context.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const sample = i / 1024 - 1;
    const magnitude = Math.abs(sample);
    // Unity gain for normal play, with a soft ceiling for stacked transients.
    curve[i] = magnitude <= 0.7
      ? sample
      : Math.sign(sample) * (0.7 + 0.26 * Math.tanh((magnitude - 0.7) / 0.26));
  }
  limiter.curve = curve;
  limiter.connect(context.destination);

  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -17;
  compressor.knee.value = 14;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.2;
  compressor.connect(limiter);
  const master = gainTo(context, compressor);

  const noiseBuffer = makeNoise(context);
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const noiseChannels = context.createChannelSplitter(2);
  noise.connect(noiseChannels);

  const engineGain = gainTo(context, master);
  const engineFilter = filterTo(context, engineGain, 'lowpass', 280);
  const engineBody = oscillatorTo(context, engineFilter, 'triangle', 34);
  const engineRaspGain = gainTo(context, engineFilter);
  const engineRasp = oscillatorTo(context, engineRaspGain, 'sawtooth', 37.4);
  const engineNoise = gainTo(context, engineFilter);
  noiseChannels.connect(engineNoise, 0);

  const roadGain = gainTo(context, master);
  const roadFilter = filterTo(context, roadGain, 'bandpass', 145, 0.65);
  noiseChannels.connect(roadFilter, 0);
  const tyreGain = gainTo(context, master);
  const tyreFilter = filterTo(context, tyreGain, 'bandpass', 850, 4.5);
  noiseChannels.connect(tyreFilter, 1);
  const tyreToneGain = gainTo(context, tyreGain);
  const tyreTone = oscillatorTo(context, tyreToneGain, 'triangle', 850);

  const windGain = gainTo(context, master);
  const windLowpass = filterTo(context, windGain, 'lowpass', 620);
  const windHighpass = filterTo(context, windLowpass, 'highpass', 65);
  noise.connect(windHighpass);

  const cityGain = gainTo(context, master);
  const cityStereo = context.createChannelMerger(2);
  cityStereo.connect(cityGain);
  const cityLeft = context.createBiquadFilter();
  const cityRight = context.createBiquadFilter();
  cityLeft.type = cityRight.type = 'bandpass';
  cityLeft.frequency.value = 118;
  cityRight.frequency.value = 154;
  cityLeft.Q.value = cityRight.Q.value = 0.62;
  noiseChannels.connect(cityLeft, 0);
  noiseChannels.connect(cityRight, 1);
  cityLeft.connect(cityStereo, 0, 0);
  cityRight.connect(cityStereo, 0, 1);

  const airGain = gainTo(context, master);
  const airFilter = filterTo(context, airGain, 'bandpass', 980, 0.58);
  noise.connect(airFilter);

  // Reusable voices let update trigger footsteps and distant traffic without creating nodes.
  const stepGain = gainTo(context, master);
  const stepNoise = filterTo(context, stepGain, 'lowpass', 760);
  noiseChannels.connect(stepNoise, 1);
  const stepBody = oscillatorTo(context, stepGain, 'sine', 92);

  const distantGain = gainTo(context, master);
  const distantFilter = filterTo(context, distantGain, 'lowpass', 800);
  const distantBody = oscillatorTo(context, distantFilter, 'triangle', 390);
  const distantOvertoneGain = gainTo(context, distantFilter);
  const distantOvertone = oscillatorTo(context, distantOvertoneGain, 'sine', 580);

  const now = context.currentTime;
  engineRaspGain.gain.setTargetAtTime(0.28, now, 0.02);
  engineNoise.gain.setTargetAtTime(0.13, now, 0.02);
  tyreToneGain.gain.setTargetAtTime(0.22, now, 0.02);
  distantOvertoneGain.gain.setTargetAtTime(0.29, now, 0.02);
  noise.start(now);
  engineBody.start(now);
  engineRasp.start(now);
  tyreTone.start(now);
  stepBody.start(now);
  distantBody.start(now);
  distantOvertone.start(now);

  return {
    master, noiseBuffer,
    engineGain, engineFilter, engineBody, engineRasp,
    roadGain, roadFilter, tyreGain, tyreFilter, tyreTone,
    windGain, windLowpass, windHighpass, cityGain, airGain,
    stepGain, stepNoise, stepBody, distantGain, distantFilter, distantBody, distantOvertone,
  };
}

export class GameAudio {
  #context = null;
  #graph = null;
  #failed = false;
  #resuming = false;
  #muted = false;
  #nextMix = 0;
  #gear = 0;
  #shiftUntil = 0;
  #stepPhase = 0;
  #nextStep = 0;
  #nextDistant = 0;
  #offline = false;

  constructor() {}

  // The same sounds without a sound card, for a film made frame by frame (tools/xmas-capture.mjs --sound):
  // context is an OfflineAudioContext; the caller stops it at each frame's time (context.suspend), makes
  // the calls the game made in that frame (update, chime, ...), and lets it run on.
  renderInto(context) {
    this.#context = context;
    this.#offline = true;
    this.#graph = makeGraph(context);
    this.#nextDistant = 8 + Math.random() * 10;
    this.#rampMaster();
  }

  unlock() {
    if (this.#failed || this.#resuming) return;
    try {
      if (!this.#context) {
        const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioContext) {
          this.#failed = true;
          return;
        }
        const context = new AudioContext();
        this.#context = context;
        this.#graph = makeGraph(context);
        this.#nextDistant = context.currentTime + 8 + Math.random() * 10;
        this.#rampMaster();
      }

      if (this.#context.state === 'closed') {
        this.#disable();
      } else if (this.#context.state !== 'running') {
        // Call resume in the gesture handler, before yielding to the browser.
        this.#resuming = true;
        this.#context.resume().then(
          () => { this.#resuming = false; },
          () => this.#disable(),
        );
      }
    } catch {
      this.#disable();
    }
  }

  #disable() {
    const context = this.#context;
    this.#failed = true;
    this.#resuming = false;
    this.#graph = null;
    this.#context = null;
    try {
      if (context && context.state !== 'closed') context.close().catch(() => {});
    } catch {
      // A partially initialized context may already be unusable.
    }
  }

  #rampMaster() {
    const now = this.#context.currentTime;
    const gain = this.#graph.master.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(this.#muted ? 0 : MASTER_LEVEL, now, 0.025);
  }

  setMuted(muted) {
    muted = Boolean(muted);
    if (muted === this.#muted) return;
    this.#muted = muted;
    if (this.#graph && this.#context.state !== 'closed') this.#rampMaster();
  }

  get muted() {
    return this.#muted;
  }

  update(dt, state) {
    const context = this.#context;
    if (!this.#graph || (context.state !== 'running' && !this.#offline) || !state) return;
    const now = context.currentTime;
    const speed = clamp(state.speed, 0, 250);
    const altitude = clamp(state.altitude, 0, 2500);
    const night = clamp(state.night, 0, 1);
    const street = 1 / (1 + (altitude / 95) ** 2);

    if (now >= this.#nextMix) {
      this.#nextMix = now + 1 / 45;
      this.#mix(now, state, speed, altitude, street, night);
    }

    if (!this.#muted && state.mode === 'walk' && state.onGround && speed > 0.65) {
      const pace = clamp(speed / 14, 0, 1);
      this.#stepPhase += clamp(dt, 0, 0.1) * (1.05 + 3.05 * pace);
      if (this.#stepPhase >= 1) {
        this.#stepPhase -= 1;
        if (now >= this.#nextStep) this.#footstep(now, pace);
      }
    } else {
      this.#stepPhase = 0.65; // Let the first stride arrive sooner after standing still.
    }

    if (now >= this.#nextDistant) {
      this.#nextDistant = now + 11 + Math.random() * 15 + night * 9;
      if (!this.#muted && street > 0.11) this.#distantTraffic(now, street, night);
    }
  }

  #mix(now, state, speed, altitude, street, night) {
    const graph = this.#graph;
    if (state.mode === 'drive') {
      this.#drive(now, state, speed);
    } else {
      this.#gear = 0;
      this.#shiftUntil = 0;
      graph.engineGain.gain.setTargetAtTime(0, now, 0.06);
      const riding = state.mode === 'cycle' ? clamp(speed / 17.6, 0, 1) : 0;
      if (riding) {
        graph.roadFilter.frequency.setTargetAtTime(280 + 620 * riding, now, 0.1);
        graph.tyreFilter.frequency.setTargetAtTime(1500 + 220 * riding, now, 0.1);
        graph.tyreTone.frequency.setTargetAtTime(320 + 80 * riding, now, 0.06);
      }
      graph.roadGain.gain.setTargetAtTime(0.11 * riding, now, 0.08);
      graph.tyreGain.gain.setTargetAtTime(state.handbrake ? .085 * riding : 0, now, 0.05);
    }

    const flying = state.mode === 'fly';
    const airborne = flying || (state.mode === 'walk' && !state.onGround);
    // Walking includes vertical speed, so the same layer swells naturally during a drop.
    const airspeed = state.mode === 'cycle' ? clamp(speed / 29, 0, 1) : airborne ? clamp(speed / (flying ? 250 : 75), 0, 1) : 0;
    const thin = altitude / (altitude + 370);
    graph.windGain.gain.setTargetAtTime(0.35 * airspeed ** 0.82 * (1 - 0.44 * thin), now, 0.11);
    graph.windHighpass.frequency.setTargetAtTime(65 + 285 * thin, now, 0.14);
    graph.windLowpass.frequency.setTargetAtTime(520 + 2850 * airspeed, now, 0.12);
    graph.cityGain.gain.setTargetAtTime(0.22 * street * (1 - 0.28 * night), now, 0.25);
    graph.airGain.gain.setTargetAtTime(0.047 * (1 - street) * (1 - 0.15 * night), now, 0.25);
  }

  #drive(now, state, speed) {
    const graph = this.#graph;
    const throttle = clamp(state.throttle, -1, 1);
    // S can mean braking or reverse. Above the game's reverse limit it can only be braking.
    const load = throttle < 0 && speed > 11 ? 0 : Math.abs(throttle);
    const boost = state.boost ? 1 : 0;
    const oldGear = this.#gear;
    const topGear = GEAR_SPEEDS.length - 2;
    while (this.#gear < topGear && speed >= GEAR_SPEEDS[this.#gear + 1]) this.#gear++;
    while (this.#gear > 0 && speed < GEAR_SPEEDS[this.#gear] - 1.6) this.#gear--;
    if (this.#gear > oldGear) this.#shiftUntil = now + 0.09;

    const low = GEAR_SPEEDS[this.#gear];
    const high = GEAR_SPEEDS[this.#gear + 1];
    const revs = clamp((speed - low) / (high - low), 0, 1);
    const rolling = clamp(speed / 62, 0, 1);
    const overrun = (1 - load) * rolling;
    const fundamental = (this.#gear ? 57 : 34) + 61 * revs + load * (5 + 7 * boost) - 7 * overrun;
    const shifting = now < this.#shiftUntil;
    graph.engineBody.frequency.setTargetAtTime(fundamental, now, shifting ? 0.035 : 0.065);
    // The close detune gives the engine a slow beat that is easiest to hear at idle.
    graph.engineRasp.frequency.setTargetAtTime(fundamental * 1.021 + 2.7, now, shifting ? 0.035 : 0.065);
    graph.engineFilter.frequency.setTargetAtTime(245 + 660 * load + 290 * revs + 520 * boost * load, now, 0.075);
    const level = 0.097 + 0.097 * load + 0.042 * revs + 0.025 * overrun + 0.036 * boost * load;
    graph.engineGain.gain.setTargetAtTime(level * (shifting ? 0.62 : 1), now, 0.04);

    graph.roadFilter.frequency.setTargetAtTime(145 + 470 * rolling, now, 0.1);
    graph.roadGain.gain.setTargetAtTime(0.28 * rolling ** 0.85, now, 0.09);
    const slip = clamp((clamp(state.slip, 0, 24) - 0.7) / 10, 0, 1);
    const lockedTyres = state.handbrake ? 0.52 * clamp((speed - 2) / 16, 0, 1) : 0;
    const squeal = Math.max(slip, lockedTyres);
    const squealPitch = 750 + 520 * squeal + 300 * rolling;
    graph.tyreTone.frequency.setTargetAtTime(squealPitch * 1.023, now, 0.045);
    graph.tyreFilter.frequency.setTargetAtTime(squealPitch, now, 0.055);
    graph.tyreGain.gain.setTargetAtTime(0.2 * squeal, now, 0.055);
  }

  #footstep(now, pace) {
    const graph = this.#graph;
    const start = now + 0.008;
    const duration = 0.135;
    this.#nextStep = start + duration;
    const variation = Math.random();
    graph.stepNoise.frequency.setTargetAtTime(620 + 440 * pace + 300 * variation, now, 0.008);
    graph.stepBody.frequency.setTargetAtTime(80 + 27 * variation, now, 0.008);
    envelope(graph.stepGain.gain, start, 0.012, 0.035 + 0.028 * pace, duration);
  }

  #distantTraffic(now, street, night) {
    const graph = this.#graph;
    const start = now + 0.015;
    const level = 0.046 * street * (1 - 0.24 * night);
    const body = graph.distantBody.frequency;
    const overtone = graph.distantOvertone.frequency;
    if (Math.random() < 0.62) {
      const pitch = 300 + 110 * Math.random();
      body.setTargetAtTime(pitch, now, 0.015);
      overtone.setTargetAtTime(pitch * 1.49, now, 0.015);
      graph.distantFilter.frequency.setTargetAtTime(630, now, 0.025);
      envelope(graph.distantGain.gain, start, 0.11, level, 0.58);
    } else {
      body.setValueAtTime(425, start);
      body.linearRampToValueAtTime(685, start + 0.7);
      body.linearRampToValueAtTime(385, start + 1.65);
      overtone.setValueAtTime(850, start);
      overtone.linearRampToValueAtTime(1370, start + 0.7);
      overtone.linearRampToValueAtTime(770, start + 1.65);
      graph.distantFilter.frequency.setTargetAtTime(960, now, 0.025);
      envelope(graph.distantGain.gain, start, 0.61, level * 0.85, 2.1);
    }
  }

  #canPlay() {
    return this.#graph && !this.#muted && (this.#context.state === 'running' || this.#resuming || this.#offline);
  }

  #voice(source, start, peak, attack, duration, filter, offset) {
    const context = this.#context;
    const gain = gainTo(context, this.#graph.master);
    if (filter) filter.connect(gain);
    source.connect(filter || gain);
    envelope(gain.gain, start, attack, peak, duration);
    source.onended = () => {
      source.disconnect();
      if (filter) filter.disconnect();
      gain.disconnect();
      source.onended = null;
    };
    if (offset === undefined) source.start(start);
    else source.start(start, offset);
    source.stop(start + duration + 0.025);
  }

  #tone(start, type, from, to, sweep, peak, attack, duration, cutoff = 0) {
    const context = this.#context;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + sweep);
    const filter = cutoff ? context.createBiquadFilter() : null;
    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      filter.Q.value = 0.707;
    }
    this.#voice(source, start, peak, attack, duration, filter);
  }

  #noiseHit(start, type, from, to, peak, attack, duration) {
    const context = this.#context;
    const source = context.createBufferSource();
    source.buffer = this.#graph.noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = 0.707;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration * 0.8);
    const offset = Math.random() * (source.buffer.duration - duration - 0.03);
    this.#voice(source, start, peak, attack, duration, filter, offset);
  }

  // Short physical transients for people and objects near the rider.
  // Use the same master, pause and mute envelope as the bicycle.
  streetSound(kind,level) {
    if (!this.#canPlay()||!(level>.009)) return;
    const t=this.#context.currentTime+.005,a=Math.min(1,level);
    if(kind==='shutter'){
      this.#noiseHit(t,'bandpass',2480,1359,.181*a,.002,.049);
      this.#noiseHit(t+.087,'bandpass',1430,716,.267*a,.001,.072);
      this.#noiseHit(t+.192,'bandpass',788,1293,.061*a,.118,.418);
    }else if(kind==='joint'){
      this.#noiseHit(t,'bandpass',810,229,.15*a,.003,.114);
      this.#noiseHit(t+.015,'bandpass',1893,877,.041*a,.001,.054);
      this.#tone(t,'sine',227,142,.078,.026*a,.003,.189);
    }else if(kind==='rumble'){
      this.#noiseHit(t,'lowpass',382,281,.204*a,.114,.538);
      this.#noiseHit(t,'bandpass',569,546,.043*a,.129,.683);
    }else if(kind==='airBrake'){
      this.#noiseHit(t,'highpass',4205,902,.048*a,.143,.854);
      this.#tone(t,'sine',1388,1036,.643,.009*a,.113,.726);
    }else if(kind==='slideDoor'){
      this.#noiseHit(t,'bandpass',1814,973,.057*a,.127,.691);
      this.#noiseHit(t+.704,'bandpass',446,244,.182*a,.002,.145);
    }else if(kind==='trainReply'){
      // A short, detuned compressed-air blast. Fall through to silence
      // for muted sessions, as for all street transients.
      this.#noiseHit(t,'bandpass',1154,648,.052*a,.043,.538);
      this.#tone(t,'sawtooth',307,314,.072,.047*a,.071,.563,873);
      this.#tone(t+.015,'sawtooth',378,382,.059,.023*a,.094,.573,1071);
    }else if(kind==='skip'){
      this.#noiseHit(t,'highpass',5270,2570,.076*a,.003,.047);
      this.#noiseHit(t+.018,'bandpass',1050,907,.112*a,.001,.021);
    }else if(kind==='piece'){
      this.#noiseHit(t,'bandpass',1320,517,.292*a,.001,.037);
      this.#noiseHit(t+.009,'bandpass',467,282,.15*a,.002,.055);
    }else if(kind==='gust'){
      this.#noiseHit(t,'bandpass',378,927,.126*a,.299,1.736);
      this.#noiseHit(t+.241,'highpass',2732,4121,.018*a,.377,1.347);
    }else if(kind==='fabric'){
      this.#noiseHit(t,'bandpass',946,383,.166*a,.007,.107);
      this.#noiseHit(t+.052,'highpass',3051,1864,.037*a,.018,.127);
    }else if(kind==='shuttle'){
      this.#noiseHit(t,'bandpass',970,685,.197*a,.001,.039);
      this.#noiseHit(t+.014,'highpass',2519,4631,.071*a,.009,.092);
    }else if(kind==='clock'){
      this.#noiseHit(t,'highpass',2880,2067,.102*a,.001,.024);
      this.#noiseHit(t+.031,'bandpass',832,1317,.134*a,.001,.034);
    }else if(kind==='leather'){
      this.#noiseHit(t,'bandpass',381,196,.26*a,.004,.087);
      this.#noiseHit(t+.009,'highpass',2131,2855,.061*a,.006,.065);
    }else if(kind==='landing'){
      this.#noiseHit(t,'lowpass',419,114,.164*a,.004,.074);
      this.#noiseHit(t+.029,'bandpass',798,490,.068*a,.002,.035);
    }else if(kind==='changeover'){
      this.#noiseHit(t,'bandpass',690,496,.236*a,.002,.084);
      this.#noiseHit(t+.099,'highpass',1494,1860,.082*a,.002,.033);
      this.#noiseHit(t+.141,'bandpass',1091,643,.176*a,.002,.08);
    }else if(kind==='sprocket'){
      this.#noiseHit(t,'bandpass',1082,513,.063*a,.001,.032);
      this.#noiseHit(t+.044,'highpass',2442,1996,.022*a,.003,.018);
    }else if(kind==='flashbulb'){
      this.#noiseHit(t+.056,'highpass',2430,1815,.11*a,.004,.136);
      this.#noiseHit(t+.23,'lowpass',128,49,.35*a,.014,.319);
    }else if(kind==='reply'){
      this.#noiseHit(t,'bandpass',2140,1700,.078*a,.002,.03);
      for(const f of [1685,1691,4525])this.#tone(t+.007,'sine',f,f,.018,.043*a,.002,.685);
    }else if(kind==='bundle'){
      // A wrapped paper slaps the first step then rolls on the stone.
      this.#noiseHit(t,'bandpass',1678,483,.23*a,.003,.087);
      this.#noiseHit(t+.024,'lowpass',581,113,.354*a,.002,.107);
      this.#noiseHit(t+.122,'bandpass',1513,471,.117*a,.003,.084);
    }else if(kind==='unlatch'||kind==='shut'){
      const close=kind==='shut';
      this.#noiseHit(t,'highpass',2874,4916,.043*a,.001,.053);
      this.#tone(t+.004,'sine',905,673,.038,.027*a,.002,.056);
      this.#noiseHit(t+.054,'bandpass',1392,433,.157*a,.002,.075);
      if(close){
        this.#tone(t+.025,'sine',124,71,.067,.128*a,.005,.157);
        this.#noiseHit(t+.017,'lowpass',784,138,.329*a,.005,.154);
      }
    }else if(kind==='sole'){
      this.#noiseHit(t,'bandpass',762,317,.18*a,.004,.123);
      this.#noiseHit(t+.037,'highpass',4192,2442,.023*a,.014,.107);
    }else if(kind==='boiler'){
      this.#noiseHit(t,'highpass',3445,900,.037*a,.143,.55);
      this.#noiseHit(t+.053,'bandpass',1265,640,.051*a,.078,.816);
    }else if(kind==='cupCatch'||kind==='lid'){
      this.#noiseHit(t,'bandpass',721,291,.148*a,.002,.103);
      this.#noiseHit(t+.023,'bandpass',1560,1280,.053*a,.01,.134);
      if(kind==='cupCatch')this.#tone(t+.03,'sine',1982,1713,.02,.019*a,.001,.066);
    }else if(kind==='stageDoor'){
      this.#noiseHit(t,'bandpass',1193,508,.09*a,.003,.106);
      // Brief, inharmonic decay of the brass foyer bell.
      for(const [hz,vol] of [[1103,.052],[2179,.014],[3238,.018],[5181,.008]])
        this.#tone(t+.044,'sine',hz,hz*.996,.07,vol*a,.004,.714);
    }else if(kind==='ferry'){
      // Low steam whistle and the little pressure valve just before it.
      this.#noiseHit(t+.084,'bandpass',551,2780,.135*a,.063,.651);
      for(const [hz,amp] of [[149.2,.095],[301.9,.061],[443.7,.028],[608.3,.011]]){
        this.#tone(t+.266,'sine',hz*.923,hz,.132,amp*a,.109,.972);
        this.#tone(t+1.498,'sine',hz*.972,hz,.112,amp*a*.81,.086,.561);
      }
    }else if(kind==='spigot'){
      for(const wait of [0,.052,.158,.313]){
        this.#noiseHit(t+wait,'bandpass',1870,3160,.076*a,.001,.036);
        this.#tone(t+wait,'sine',671,404,.079,.030*a,.002,.094);
      }
      this.#noiseHit(t+.053,'bandpass',467,2401,.142*a,.312,.51);
    }else if(kind==='spray'){
      this.#noiseHit(t,'highpass',3890,2060,.069*a,.198,.431);
      this.#noiseHit(t+.045,'bandpass',1809,3422,.112*a,.161,.423);
    }else if(kind==='fountain'){
      this.#noiseHit(t,'highpass',3720,1840,.079*a,.051,.61);
      this.#noiseHit(t+.135,'bandpass',773,1740,.21*a,.047,.564);
      for(const [dt,hz] of [[.09,1016],[.15,630],[.231,1357],[.418,949],[.534,1611]])
        this.#tone(t+dt,'sine',hz,hz*1.87,.056,.022*a,.009,.081);
    }else if(kind==='newsprint'){
      this.#noiseHit(t,'bandpass',1855,5238,.116*a,.062,.187);
      this.#noiseHit(t+.14,'bandpass',3896,1291,.177*a,.096,.24);
      this.#noiseHit(t+.29,'bandpass',1583,2622,.093*a,.012,.176);
    }else if(kind==='whirl'){
      // A cord strips off the axle and the two cups whistle in flight.
      this.#noiseHit(t,'highpass',4186,2387,.071*a,.004,.10);
      this.#noiseHit(t+.009,'bandpass',694,2418,.276*a,.065,.317);
    }else if(kind==='snare'){
      this.#noiseHit(t,'bandpass',2614,1068,.16*a,.002,.086);
      this.#tone(t+.005,'sine',337,187,.035,.092*a,.001,.09);
    }else if(kind==='ball'){
      this.#tone(t,'sine',154,66,.085,.198*a,.005,.151);
      this.#noiseHit(t,'bandpass',810,248,.113*a,.002,.088);
    }else if(kind==='bubble'){
      this.#tone(t,'sine',537,2187,.023,.068*a,.002,.062);
      this.#noiseHit(t,'bandpass',3071,1339,.086*a,.002,.043);
    }else if(kind==='click'){
      this.#noiseHit(t,'bandpass',3953,1724,.31*a,.001,.038);
      this.#noiseHit(t+.042,'bandpass',1210,2929,.216*a,.002,.054);
      this.#noiseHit(t+.294,'bandpass',770,979,.101*a,.027,.38);
    }else if(kind==='gust')this.#noiseHit(t,'bandpass',1254,3711,.126*a,.101,.54);
    else if(kind==='catch')this.#noiseHit(t,'lowpass',1940,517,.108*a,.002,.071);
  }

  bikeBell() {
    if (!this.#canPlay()) return;
    const t = this.#context.currentTime + .009;
    this.#noiseHit(t, 'bandpass', 2450, 1400, .13, .001, .047);
    // A brass cup's two close resonances beat against each other after a tap.
    for (const [f, level, length] of [[2185,.092,1.17],[2191,.047,.94],[5830,.018,.33]]) {
      this.#tone(t+.005, 'sine', f, f, .02, level, .002, length);
    }
  }

  bikeBump(impact) {
    if (!this.#canPlay()) return;
    const t = this.#context.currentTime + .009;
    this.#tone(t, 'sine', 128, 48, .08, .19 * impact, .004, .14);
    this.#noiseHit(t+.008, 'bandpass', 1600, 310, .22 * impact, .004, .15);
  }

  impact(strength) {
    if (!this.#canPlay()) return;
    strength = clamp(strength, 0, 40);
    if (strength <= 0) return;
    const severity = (strength / 40) ** 0.75;
    const start = this.#context.currentTime + 0.012;
    this.#tone(start, 'triangle', 102 - 27 * severity, 58 - 21 * severity, 0.10,
      0.062 + 0.23 * severity, 0.009, 0.15 + 0.24 * severity, 320);
    this.#noiseHit(start, 'lowpass', 610 + 4000 * severity, 230 + 440 * severity,
      0.08 + 0.43 * severity, 0.007, 0.13 + 0.31 * severity);
  }

  door() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    this.#tone(start, 'triangle', 136, 76, 0.073, 0.13, 0.008, 0.15, 440);
    this.#noiseHit(start + 0.019, 'lowpass', 1200, 330, 0.18, 0.007, 0.115);
  }

  fire() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    this.#tone(start, 'triangle', 235, 1460, 0.19, 0.14, 0.048, 0.28, 2800);
    this.#noiseHit(start, 'bandpass', 480, 3650, 0.26, 0.078, 0.29);
  }

  // a present leaves the sleigh
  toss() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    this.#tone(start, 'sine', 540, 1040, 0.13, 0.06, 0.012, 0.2);
    this.#noiseHit(start, 'bandpass', 900, 2800, 0.045, 0.02, 0.17);
  }

  // a present goes down a chimney: a small bell, two notes (three, brighter, for a perfect drop)
  chime(perfect) {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    (perfect ? [1568, 2093, 2637] : [1568, 2093]).forEach((f, i) => {
      const at = start + i * 0.09;
      this.#tone(at, 'sine', f, f, 0.05, 0.13, 0.004, 1.1);
      this.#tone(at, 'sine', f * 2.76, f * 2.76, 0.05, 0.035, 0.003, 0.45); // (the bell's own overtone)
    });
  }

  // through a ring of light: a rising run of bells over a soft thump (longer when a sight is complete)
  ring(complete) {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    (complete ? [1319, 1760, 2093, 2637, 3520] : [1319, 1760, 2637]).forEach((f, i) => {
      const at = start + i * 0.055;
      this.#tone(at, 'sine', f, f * 1.01, 0.05, 0.11, 0.004, complete ? 1.3 : 0.8);
      this.#tone(at, 'sine', f * 2.76, f * 2.76, 0.05, 0.028, 0.003, 0.4);
    });
    this.#tone(start, 'sine', 150, 52, 0.3, 0.2, 0.006, 0.5);
    this.#noiseHit(start + 0.05, 'bandpass', 2400, 6200, 0.5, 0.05, 0.6);
  }

  // every chimney of the round has its present
  fanfare() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    [1047, 1319, 1568, 2093, 1568, 2093, 2637, 3136].forEach((f, i) => {
      const at = start + i * 0.13;
      this.#tone(at, 'sine', f, f, 0.05, 0.12, 0.005, i === 7 ? 2.2 : 0.9);
      this.#tone(at, 'triangle', f / 2, f / 2, 0.05, 0.04, 0.008, 0.5, 2400);
    });
  }

  // a present wasted
  miss() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    this.#tone(start, 'triangle', 392, 233, 0.22, 0.09, 0.008, 0.32, 1800);
  }

  // one of the round's last ten seconds
  tick(last) {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012, f = last ? 1319 : 988;
    this.#tone(start, 'sine', f, f, 0.05, 0.07, 0.003, 0.12);
  }

  // the round's time is up
  fail() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    [784, 659, 523, 392].forEach((f, i) => {
      const at = start + i * 0.2;
      this.#tone(at, 'sine', f, f * 0.97, 0.3, 0.11, 0.006, i === 3 ? 1.6 : 0.5);
      this.#tone(at, 'triangle', f / 2, f / 2, 0.05, 0.04, 0.008, 0.4, 1600);
    });
  }

  // the sleigh's bells: one shake, quiet, a little different every time
  jingle() {
    if (!this.#canPlay()) return;
    const start = this.#context.currentTime + 0.012;
    for (const f of [3050, 4100, 5200]) {
      const g = f * (0.97 + Math.random() * 0.06);
      this.#tone(start + Math.random() * 0.03, 'sine', g, g, 0.05, 0.03, 0.003, 0.16);
    }
  }

  burst(distance) {
    if (!this.#canPlay()) return;
    distance = clamp(distance, 0, 1800);
    const level = 1 / (1 + (distance / 275) ** 1.27);
    const clarity = 1 / (1 + distance / 270);
    const start = this.#context.currentTime + 0.012 + Math.min(1.5, distance / 343);
    this.#tone(start, 'sine', 74, 33, 0.29, 0.36 * level, 0.023, 0.86);
    this.#noiseHit(start, 'lowpass', 170 + 1550 * clarity, 95 + 150 * clarity,
      0.48 * level, 0.017, 0.65);

    const cutoff = 210 + 2550 * clarity ** 1.6;
    for (let i = 0; i < BURST_NOTES.length; i++) {
      const note = BURST_NOTES[i];
      const onset = start + 0.028 + i * 0.038;
      const shimmer = note * (i % 2 ? 1.013 : 0.989);
      this.#tone(onset, 'triangle', shimmer, note, 0.55, 0.072 * level * (0.85 ** i),
        0.06 + i * 0.014, 2.45 - i * 0.18, cutoff);
    }
  }
}
