/*
 * Aftertone — recorded singing-bowl instrument for Springtime Wishes.
 * Real strike and rubbed-rim recordings: Joseph Sardin / BigSoundBank,
 * sources 1110 and 1109, CC0. See the accompanying sound credits.
 * Native Web Audio processing; no oscillator substitutes for the recordings.
 * Call unlock() directly from a genuine gesture, before awaiting anything.
 */
(function (global) {
  'use strict';
  const STRIKE_REFERENCE = 305.05;
  const RUB_REFERENCE = 303.6;
  const SAMPLE_FILES = {strike: 'assets/bowl-strike.wav', rub: 'assets/bowl-rub-loop.wav'};
  const clamp = (v, lo, hi, fallback = lo) => Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : fallback;
  const clock = () => global.performance && performance.now ? performance.now() : Date.now();
  const noop = () => {};
  // Timed listening scores use the original recordings, with restrained
  // dynamics and soft, overlapping accents. These are artistic choices.
  const PRACTICE_BEDS = {
    return:  {floor:.40, crest:.47, period:42, second:101, cutoff:6800, end:.96, accent:.40, attack:.12, entry:2},
    release: {floor:.49, crest:.55, period:64, second:137, cutoff:3100, end:.94, accent:.25, attack:.42, entry:4},
    steady:  {floor:.43, crest:.52, period:10, second:0, cutoff:4800, end:.97, accent:.23, attack:.24, entry:2, breath:true},
    alpha:   {floor:.42, crest:.48, period:59, second:131, cutoff:4900, end:.96, accent:.28, attack:.40, entry:3},
    drift:   {floor:.45, crest:.51, period:83, second:173, cutoff:3500, end:.93, accent:.23, attack:.48, entry:4},
    focus:   {floor:.39, crest:.46, period:31, second:79, cutoff:7600, end:.97, accent:.36, attack:.15, entry:2},
    sleep:   {floor:.36, crest:.40, period:97, second:197, cutoff:2200, end:.87, accent:.16, attack:.55, entry:5}
  };

  class AftertoneAudio {
    constructor(options = {}) {
      this.onState = typeof options.onState === 'function' ? options.onState : noop;
      this.onError = typeof options.onError === 'function' ? options.onError : noop;
      this.parameters = {frequency: 305, volume: .68, resonance: 18, space: .62, echo: .38, force: .70};
      this.binaural = {enabled: false, carrier: 340, beat: 10, level: .25};
      this.ctx = null;
      this.state = 'idle';
      this.energy = 0;
      this.rubbing = {contact: 0, speed: 0, pressure: .5, angle: 0};
      this.sampleReady = false;
      this.sampleLoading = false;
      this._wanted = false;
      this._dead = false;
      this._serial = 0;
      this._tickTimer = null;
      this._stopTimer = null;
      this._stopResolve = null;
      this._closingUntil = 0;
      this._lastTick = 0;
      this._lastRub = -Infinity;
      this._lastStrike = -Infinity;
      this._voices = [];
      this._retiring = new Set();
      this._openingVoices = [];
      this._backgroundVoices = new Set();
      this._openingUntil = 0;
      this._rubSource = null;
      this._practiceBed = null;
      this._binauralSources = [];
      this._channelTestSources = [];
      this._channelTestTimer = null;
      this._channelTestResolve = null;
      this._testingChannels = false;
      this._unlockPromise = null;
      this._preloadPromise = null;
      this._decodePromise = null;
      this._bytes = null;
      this._buffers = null;
      this._decodedContext = null;
      this._fetchController = null;
      this._effectsDirty = false;
      this._lastError = null;
      this._assetError = null;
      // Fetching does not create an AudioContext or require user activation.
      // Catch the warm-up rejection; a real activation can retry the transfer.
      this.preload().catch(noop);
    }

    _emit(state) {
      if (this.state === state) return;
      this.state = state;
      try { this.onState(state, this); } catch (_) {}
    }

    _error(error) {
      this._lastError = error instanceof Error ? error : new Error(String(error));
      try { this.onError(this._lastError); } catch (_) {}
    }

    preload() {
      if (this._dead) return Promise.reject(new Error('The audio instrument has been closed.'));
      if (this._bytes) return Promise.resolve(this._bytes);
      if (this._preloadPromise) return this._preloadPromise;
      if (typeof global.fetch !== 'function') return Promise.reject(new Error('This browser cannot load the recorded bowl.'));
      this.sampleLoading = true;
      this._assetError = null;
      const controller = typeof global.AbortController === 'function' ? new global.AbortController() : null;
      this._fetchController = controller;
      const timeout = setTimeout(() => { if (controller) controller.abort(); }, 25000);
      const request = async file => {
        const response = await global.fetch(file, {credentials: 'same-origin', cache: 'default', ...(controller ? {signal: controller.signal} : {})});
        if (!response.ok) throw new Error('The recorded bowl could not load. Check your connection and tap begin listening to retry.');
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength < 64) throw new Error('The bowl recording is incomplete. Please try again.');
        return bytes;
      };
      const promise = Promise.all([request(SAMPLE_FILES.strike), request(SAMPLE_FILES.rub)])
        .then(([strike, rub]) => {
          if (this._dead) throw new Error('The audio instrument has been closed.');
          this._bytes = {strike, rub};
          return this._bytes;
        })
        .catch(error => {
          this._assetError = error;
          throw error;
        })
        .finally(() => {
          clearTimeout(timeout);
          if (this._fetchController === controller) this._fetchController = null;
          if (this._preloadPromise === promise) this._preloadPromise = null;
          if (!this._decodePromise) this.sampleLoading = false;
        });
      this._preloadPromise = promise;
      return promise;
    }

    _decode(ctx, bytes) {
      return new Promise((resolve, reject) => {
        try {
          const pending = ctx.decodeAudioData(bytes.slice(0), resolve, reject);
          if (pending && typeof pending.then === 'function') pending.then(resolve, reject);
        } catch (error) { reject(error); }
      });
    }

    _prepareSamples(ctx) {
      if (this._decodedContext === ctx && this._buffers && this.sampleReady) return Promise.resolve();
      if (this._decodePromise && this._decodedContext === ctx) return this._decodePromise;
      this._decodedContext = ctx;
      this.sampleLoading = true;
      this.sampleReady = false;
      const promise = this.preload().then(bytes => Promise.all([this._decode(ctx, bytes.strike), this._decode(ctx, bytes.rub)]))
        .then(([strike, rub]) => {
          if (this._dead || this.ctx !== ctx || ctx.state === 'closed') throw new Error('Audio was closed before its recordings were ready.');
          if (!(strike.duration > 1) || !(rub.duration > .25)) throw new Error('The bowl recordings could not be decoded. Please reload this page.');
          this._buffers = {strike, rub, practiceRub: null};
          this.sampleReady = true;
          this._assetError = null;
        })
        .catch(error => {
          this.sampleReady = false;
          this._assetError = error;
          // A corrupt transfer is retryable; do not reuse undecodable bytes.
          this._bytes = null;
          throw error;
        })
        .finally(() => {
          if (this._decodePromise === promise) this._decodePromise = null;
          this.sampleLoading = false;
        });
      this._decodePromise = promise;
      return promise;
    }

    _target(param, value, timeConstant = .045) {
      if (!this.ctx || this.ctx.state === 'closed') return;
      param.setTargetAtTime(value, this.ctx.currentTime, timeConstant);
    }

    _hold(param) {
      const t = this.ctx.currentTime;
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
      else {
        const value = Number.isFinite(param.value) ? param.value : 0;
        param.cancelScheduledValues(t);
        param.setValueAtTime(value, t);
      }
    }

    _ramp(param, value, seconds) {
      const t = this.ctx.currentTime;
      // Give the new ramp an explicit current-time origin instead of relying
      // on the prior hold/target history after repeated pause/resume calls.
      const current = Number.isFinite(param.value) ? param.value : 0;
      this._hold(param);
      param.setValueAtTime(current, t);
      param.linearRampToValueAtTime(value, t + Math.max(.004, seconds));
    }

    _makeAnalyser() {
      const analyser = this.ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = .15;
      return analyser;
    }

    _setup() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) throw new Error('Please open this link in Safari or Chrome to play the bowl.');
      try { if (global.navigator && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const ctx = this.ctx = new AC({latencyHint: 'interactive'});
      this._closingUntil = 0;
      this._lastStrike = -Infinity;
      this._voices = [];
      this._retiring.clear();
      this._openingVoices = [];
      this._backgroundVoices = new Set();
      this._openingUntil = 0;
      this._rubSource = null;
      this._practiceBed = null;
      this._binauralSources = [];
      this._channelTestSources = [];
      this.sampleReady = false;
      this._buffers = null;
      this._decodePromise = null;
      this._decodedContext = null;
      this.bus = ctx.createGain();
      this.highpass = ctx.createBiquadFilter();
      this.highpass.type = 'highpass';
      this.highpass.frequency.value = 38;
      this.highpass.Q.value = .5;
      this.dry = ctx.createGain();
      this.wet = ctx.createGain();
      this.echoWet = ctx.createGain();
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.rubGain = ctx.createGain();
      this.rubGain.gain.value = 0;
      this.rubFilter = ctx.createBiquadFilter();
      this.rubFilter.type = 'lowpass';
      this.rubFilter.frequency.value = 10000;
      this.rubFilter.Q.value = .45;
      this.rubFilter.connect(this.rubGain);
      this.rubGain.connect(this.bus);
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 8;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = .003;
      this.compressor.release.value = .24;
      this.ceiling = ctx.createWaveShaper();
      const curve = new Float32Array(4097);
      for (let i = 0; i < curve.length; i++) {
        const x = i / (curve.length - 1) * 2 - 1;
        curve[i] = .95 * Math.tanh(x / .95);
      }
      this.ceiling.curve = curve;
      this.ceiling.oversample = '2x';
      this.analyser = this._makeAnalyser();
      this.dryAnalyser = this._makeAnalyser();
      this.reverbAnalyser = this._makeAnalyser();
      this.echoAnalyser = this._makeAnalyser();
      // Independent mono tones enter explicit left/right merger inputs. They
      // never enter the bowl's convolution, delay or stereo reverb branches.
      this.binauralLeftGain = ctx.createGain();
      this.binauralRightGain = ctx.createGain();
      this.binauralLeftGain.gain.value = 0;
      this.binauralRightGain.gain.value = 0;
      this.binauralLeftAnalyser = this._makeAnalyser();
      this.binauralRightAnalyser = this._makeAnalyser();
      this.binauralMerger = ctx.createChannelMerger(2);
      this.binauralMerger.channelInterpretation = 'discrete';
      this.binauralLeftGain.connect(this.binauralLeftAnalyser);
      this.binauralRightGain.connect(this.binauralRightAnalyser);
      this.binauralLeftAnalyser.connect(this.binauralMerger, 0, 0);
      this.binauralRightAnalyser.connect(this.binauralMerger, 0, 1);
      this.binauralMerger.connect(this.master);
      this._samples = new Float32Array(this.analyser.fftSize);
      this._branchSamples = new Float32Array(this.analyser.fftSize);
      this.bus.connect(this.highpass);
      this.dry.connect(this.dryAnalyser);
      this.dryAnalyser.connect(this.master);
      this.wet.connect(this.reverbAnalyser);
      this.reverbAnalyser.connect(this.master);
      this.echoWet.connect(this.echoAnalyser);
      this.echoAnalyser.connect(this.master);
      this.master.connect(this.compressor);
      this.compressor.connect(this.ceiling);
      this._sessionOutput = ctx.createGain();
      this._sessionOutput.gain.value = 1;
      this.ceiling.connect(this._sessionOutput);
      this._sessionOutput.connect(this.analyser);
      this.analyser.connect(ctx.destination);
      this._impulseBuffer = this._impulse();
      this._createEffects();
      this._mix();
      ctx.onstatechange = () => {
        if (ctx !== this.ctx || this._dead) return;
        if (ctx.state === 'suspended' && this._wanted && (this._unlockPromise || this.state === 'starting' || this.state === 'loading')) return;
        if (ctx.state === 'running') {
          if (this._wanted && this.sampleReady && !this._unlockPromise) {
            this._mix(); this._startTicker(); this._emit('running');
          }
        } else {
          this._cancelOpening();
          this._stopPracticeBed();
          this.rubbing.contact = 0;
          this.rubbing.speed = 0;
          this.energy = 0;
          this._stopTicker();
          this.rubGain.gain.cancelScheduledValues(ctx.currentTime);
          this.rubGain.gain.setValueAtTime(0, ctx.currentTime);
          if (ctx.state === 'interrupted') {
            this._wanted = false;
            this.master.gain.cancelScheduledValues(ctx.currentTime);
            this.master.gain.setValueAtTime(0, ctx.currentTime);
            this._haltSources();
            this._effectsDirty = true;
          }
          this._emit(ctx.state === 'interrupted' ? 'interrupted' : ctx.state);
        }
      };
    }

    _impulse() {
      // ConvolverNode requires an impulse at its AudioContext's sample rate.
      const rate = this.ctx.sampleRate;
      const seconds = 6.2;
      const buffer = this.ctx.createBuffer(2, Math.ceil(rate * seconds), rate);
      let seed = 47219;
      const random = () => { seed = (Math.imul(1664525, seed) + 1013904223) | 0; return (seed >>> 0) / 2147483648 - 1; };
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let filtered = 0;
        for (let i = 0; i < data.length; i++) {
          const t = i / rate;
          filtered = .51 * filtered + .49 * random();
          const delayed = Math.max(0, t - .024);
          const onset = t < .024 ? 0 : Math.min(1, delayed / .035);
          data[i] = filtered * Math.exp(-6.9078 * delayed / 5.6) * onset;
        }
        // Sparse reflections retain an intelligible attack before the diffuse tail.
        [.043, .081, .137, .211].forEach((t, index) => {
          data[Math.round((t + channel * .0047) * rate)] += (index % 2 ? -.9 : 1.1) / (index + 1);
        });
        let energy = 0;
        for (let i = 0; i < data.length; i++) energy += data[i] * data[i];
        const scale = .70 / Math.sqrt(Math.max(1e-12, energy));
        for (let i = 0; i < data.length; i++) data[i] *= scale;
      }
      return buffer;
    }

    _createEffects() {
      try { this.highpass.disconnect(); } catch (_) {}
      for (const name of ['reverb', 'delay', 'echoFilter', 'echoFeedback']) {
        try { if (this[name]) this[name].disconnect(); } catch (_) {}
      }
      const ctx = this.ctx;
      this.reverb = ctx.createConvolver();
      this.reverb.normalize = false;
      this.reverb.buffer = this._impulseBuffer;
      this.delay = ctx.createDelay(2);
      this.delay.delayTime.value = .72;
      this.echoFilter = ctx.createBiquadFilter();
      this.echoFilter.type = 'lowpass';
      this.echoFilter.frequency.value = 4300;
      this.echoFilter.Q.value = .45;
      this.echoFeedback = ctx.createGain();
      this.echoFeedback.gain.value = .40;
      this.highpass.connect(this.dry);
      this.highpass.connect(this.reverb);
      this.reverb.connect(this.wet);
      this.highpass.connect(this.delay);
      this.delay.connect(this.echoFilter);
      this.echoFilter.connect(this.echoWet);
      this.echoFilter.connect(this.echoFeedback);
      this.echoFeedback.connect(this.delay);
      this._effectsDirty = false;
    }

    _mix() {
      if (!this.ctx || this.ctx.state === 'closed') return;
      // A deliberate closing envelope owns the mix until it completes. A
      // queued state/channel-test refresh must not turn it into a 10 ms mute.
      const p = this.parameters;
      if (!this._wanted && this.ctx.currentTime < this._closingUntil) {
        // An explicit user mute may shorten a fade, but an ordinary refresh
        // cannot overwrite it. Raising volume still cannot restart playback.
        if (p.volume === 0) {this._hold(this.master.gain); this._target(this.master.gain, 0, .010);}
        return;
      }
      const active = this._wanted && this.sampleReady;
      this._target(this.master.gain, active ? .90 * Math.sqrt(p.volume) : 0, .010);
      this._target(this.dry.gain, this._testingChannels ? 0 : 1 - .20 * p.space);
      this._target(this.wet.gain, this._testingChannels ? 0 : .95 * Math.pow(p.space, .75));
      this._target(this.echoWet.gain, this._testingChannels ? 0 : .64 * Math.pow(p.echo, .75));
      this._target(this.echoFeedback.gain, .20 + .45 * Math.pow(p.echo, .85));
      const binauralLevel = active && this.binaural.enabled && !this._testingChannels ? .18 * Math.sqrt(this.binaural.level) : 0;
      this._target(this.binauralLeftGain.gain, binauralLevel, .14);
      this._target(this.binauralRightGain.gain, binauralLevel, .14);
    }

    _ensureBinauralSources() {
      if (this._binauralSources.length || !this.binaural.enabled || !this.sampleReady || !this._wanted) return;
      const frequencies = [this.binaural.carrier - this.binaural.beat / 2, this.binaural.carrier + this.binaural.beat / 2];
      const gains = [this.binauralLeftGain, this.binauralRightGain];
      this._binauralSources = frequencies.map((frequency, i) => {
        const source = this.ctx.createOscillator();
        source.type = 'sine';
        source.frequency.value = frequency;
        source.connect(gains[i]);
        source.onended = () => {try {source.disconnect();} catch (_) {}};
        source.start();
        return source;
      });
    }

    setBinaural(values = {}) {
      const p = this.binaural;
      if (Object.prototype.hasOwnProperty.call(values, 'enabled')) p.enabled = Boolean(values.enabled);
      for (const [key, range] of Object.entries({carrier: [120, 500], beat: [0, 30], level: [0, 1]})) {
        if (Object.prototype.hasOwnProperty.call(values, key)) p[key] = clamp(values[key], range[0], range[1], p[key]);
      }
      if (this.ctx && this.ctx.state !== 'closed') {
        if (this._wanted && this.sampleReady && this.ctx.state === 'running') this._ensureBinauralSources();
        this._binauralSources.forEach((source, i) => this._target(source.frequency, p.carrier + (i ? 1 : -1) * p.beat / 2, .10));
        this._mix();
      }
      return {...p};
    }

    _cancelChannelTest() {
      if (this._channelTestTimer !== null) clearTimeout(this._channelTestTimer);
      this._channelTestTimer = null;
      for (const {source, gain} of this._channelTestSources) {
        try {source.stop(); source.disconnect(); gain.disconnect();} catch (_) {}
      }
      this._channelTestSources = [];
      this._testingChannels = false;
      if (this._channelTestResolve) {this._channelTestResolve(false); this._channelTestResolve = null;}
    }

    testChannels() {
      if (!this._wanted || !this.sampleReady || !this.ctx || this.ctx.state !== 'running') return Promise.resolve(false);
      this._cancelChannelTest();
      this._testingChannels = true;
      this._mix();
      this._ramp(this.binauralLeftGain.gain, 0, .045);
      this._ramp(this.binauralRightGain.gain, 0, .045);
      const ctx = this.ctx;
      const start = ctx.currentTime + .18;
      [this.binauralLeftAnalyser, this.binauralRightAnalyser].forEach((destination, i) => {
        const source = ctx.createOscillator(), gain = ctx.createGain();
        source.type = 'sine'; source.frequency.value = 300;
        const onset = start + i * .72;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.setValueAtTime(0, onset);
        gain.gain.linearRampToValueAtTime(.16, onset + .025);
        gain.gain.setValueAtTime(.16, onset + .45);
        gain.gain.linearRampToValueAtTime(0, onset + .50);
        source.connect(gain); gain.connect(destination);
        source.onended = () => {try {source.disconnect(); gain.disconnect();} catch (_) {}};
        source.start(onset); source.stop(onset + .52);
        this._channelTestSources.push({source, gain});
      });
      return new Promise(resolve => {
        this._channelTestResolve = resolve;
        this._channelTestTimer = setTimeout(() => {
          this._channelTestTimer = null;
          this._channelTestResolve = null;
          this._channelTestSources = [];
          this._testingChannels = false;
          this._mix();
          resolve(true);
        }, 1460);
      });
    }

    _ensureRubSource() {
      if (this._rubSource || !this.sampleReady) return;
      const source = this.ctx.createBufferSource();
      source.buffer = this._buffers.rub;
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = source.buffer.duration;
      source.playbackRate.value = this.parameters.frequency / RUB_REFERENCE;
      source.connect(this.rubFilter);
      source.onended = () => { try { source.disconnect(); } catch (_) {} if (this._rubSource === source) this._rubSource = null; };
      this.rubGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.rubGain.gain.setValueAtTime(0, this.ctx.currentTime);
      source.start();
      this._rubSource = source;
    }

    unlock() {
      if (this._dead) return Promise.reject(new Error('The audio instrument has been closed.'));
      const stopping = this._stopTimer !== null || this.state === 'stopping';
      if (this._stopTimer !== null) clearTimeout(this._stopTimer);
      this._stopTimer = null;
      this._closingUntil = 0;
      if (this._stopResolve) { this._stopResolve(); this._stopResolve = null; }
      const serial = ++this._serial;
      this._wanted = true;
      try {
        // Opt into media-style playback on platforms that support Audio Session.
        try { if (global.navigator?.audioSession) global.navigator.audioSession.type = 'playback'; } catch (_) {}
        if (!this.ctx || this.ctx.state === 'closed') this._setup();
        const ctx = this.ctx;
        this._emit('starting');
        if (stopping) { this._haltSources(); this._effectsDirty = true; }
        if (this._effectsDirty) this._createEffects();
        this._hold(this.master.gain);
        this._hold(this.rubGain.gain);
        // Resume occurs before any network/decode await, inside the real gesture.
        this.setSessionLimit(null);
        const resumed = ctx.resume();
        const silent = ctx.createBufferSource();
        silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        silent.connect(ctx.destination);
        silent.onended = () => silent.disconnect();
        silent.start(0);
        let timeout;
        const deadline = new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Audio is waiting for permission. Tap begin listening again, or open this link directly in Safari.')), 5000);
        });
        const readyContext = Promise.race([Promise.resolve(resumed), deadline]).finally(() => clearTimeout(timeout));
        this._emit(this.sampleReady ? 'starting' : 'loading');
        const promise = Promise.all([readyContext, this._prepareSamples(ctx)])
          .then(() => {
            if (serial !== this._serial || !this._wanted) return false;
            if (ctx.state !== 'running') throw new Error('Audio did not start. Tap begin listening to try again.');
            this._ensureRubSource();
            this._ensureBinauralSources();
            this._mix();
            this._startTicker();
            this._lastError = null;
            this._emit('running');
            return true;
          })
          .catch(error => {
            if (serial === this._serial && this._wanted) {
              this._wanted = false;
              this._mix();
              this._emit('blocked');
              this._error(error);
            }
            throw error;
          })
          .finally(() => { if (this._unlockPromise === promise) this._unlockPromise = null; });
        this._unlockPromise = promise;
        return promise;
      } catch (error) {
        this._wanted = false;
        this._emit('error'); this._error(error);
        return Promise.reject(error);
      }
    }

    start() { return this.unlock(); }

    setParameters(values = {}) {
      const p = this.parameters;
      const ranges = {frequency: [110, 330], volume: [0, 1], resonance: [4, 30], space: [0, 1], echo: [0, 1], force: [0, 1]};
      const oldResonance = p.resonance;
      for (const [key, range] of Object.entries(ranges)) {
        if (Object.prototype.hasOwnProperty.call(values, key)) p[key] = clamp(values[key], range[0], range[1], p[key]);
      }
      if (this.ctx && this.ctx.state !== 'closed') {
        if (this._rubSource) this._target(this._rubSource.playbackRate, p.frequency / RUB_REFERENCE, .08);
        if (this._practiceBed) {
          const bed = this._practiceBed;
          this._target(bed.source.playbackRate, p.frequency / RUB_REFERENCE, .08);
          this._target(bed.force.gain, .45 + .55 * Math.sqrt(p.force), .12);
          for (const voice of bed.cues) this._target(voice.source.playbackRate, p.frequency / STRIKE_REFERENCE, .08);
          if (p.resonance !== oldResonance && bed.cadence) {
            this.setPracticeCadence(bed.cadence.pace, bed.cadence.enabled, true);
          }
        }
        for (const voice of this._voices) {
          this._target(voice.source.playbackRate, p.frequency / STRIKE_REFERENCE, .08);
          if (p.resonance !== oldResonance) this._scheduleTail(voice);
        }
        for (const voice of this._openingVoices) {
          if (!voice.retired) this._target(voice.source.playbackRate, p.frequency / voice.reference, .08);
        }
        this._mix();
      }
      return {...p};
    }

    setRubbing(input = {}) {
      this.rubbing.contact = clamp(input.contact, 0, 1);
      this.rubbing.speed = clamp(Math.abs(Number(input.speed) || 0), 0, 16);
      this.rubbing.pressure = clamp(input.pressure, 0, 1, .5);
      this.rubbing.angle = Number.isFinite(Number(input.angle)) ? Number(input.angle) : this.rubbing.angle;
      this._lastRub = clock();
      if (this.rubbing.contact > 0 && this.rubbing.speed > .045) this.cancelOpening();
    }

    _startTicker() {
      if (this._tickTimer !== null) return;
      this._lastTick = clock();
      this._tickTimer = setInterval(() => this._tick(), 24);
    }

    _stopTicker() {
      if (this._tickTimer !== null) clearInterval(this._tickTimer);
      this._tickTimer = null;
    }

    _tick() {
      if (!this.ctx || this.ctx.state !== 'running' || !this._wanted || !this.sampleReady) return;
      const now = clock();
      const dt = clamp((now - this._lastTick) / 1000, .001, .12, .024);
      this._lastTick = now;
      const rub = this.rubbing;
      const freshness = clamp(1 - Math.max(0, now - this._lastRub - 100) / 130, 0, 1);
      const speed = rub.speed * freshness;
      const gate = clamp((speed - .045) / .26, 0, 1);
      const smoothGate = gate * gate * (3 - 2 * gate);
      const speedDrive = (1 - Math.exp(-speed / .95)) * smoothGate;
      const pressureDrive = .80 + .20 * Math.sqrt(rub.pressure);
      const forceDrive = .45 + .55 * Math.sqrt(this.parameters.force);
      const drive = rub.contact * speedDrive * pressureDrive * forceDrive;
      const attack = .70 - .18 * clamp(speed / 5, 0, 1);
      const release = this.parameters.resonance / 6.9078;
      this.energy += (drive - this.energy) * (1 - Math.exp(-dt / (drive > this.energy ? attack : release)));
      if (this.energy < .00002 && drive === 0) this.energy = 0;
      const spatial = .985 + .015 * Math.cos(2 * rub.angle);
      this._target(this.rubGain.gain, .98 * Math.pow(this.energy, .92) * spatial, .035);
      this._target(this.rubFilter.frequency, 6500 + 6500 * clamp(speed / 5, 0, 1), .12);
    }

    _scheduleTail(voice) {
      if (voice.retired) return;
      const now = this.ctx.currentTime;
      const lifetime = Math.min(this.parameters.resonance, voice.lifetime);
      const end = Math.max(now + .035, voice.startedAt + lifetime);
      const fade = Math.min(4, lifetime * .20);
      const fadeStart = Math.max(now + .008, end - fade);
      const beforeAttack = now <= voice.startedAt + .004;
      const heldLevel = beforeAttack ? voice.level : Math.min(voice.level, Math.max(.000001, voice.gain.gain.value));
      this._hold(voice.gain.gain);
      // Preserve the recorded envelope instead of imposing a second fast decay.
      // Extending a fading tail must not jump back to its original amplitude.
      if (beforeAttack) voice.gain.gain.linearRampToValueAtTime(heldLevel, Math.max(now + .004, voice.startedAt + .003));
      voice.gain.gain.setValueAtTime(heldLevel, fadeStart);
      voice.gain.gain.exponentialRampToValueAtTime(Math.max(.000001, heldLevel * .001), end);
      try { voice.source.stop(end + .025); } catch (_) {}
      voice.endTime = end;
    }

    strike(strength = this.parameters.force) {
      if (!this._wanted || !this.ctx || this.ctx.state !== 'running' || !this.sampleReady) return false;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      if (now - this._lastStrike < .085) return false;
      this.cancelOpening();
      this._lastStrike = now;
      while (this._voices.length >= 5) this._retireVoice(this._voices[0], .035);
      const source = ctx.createBufferSource();
      source.buffer = this._buffers.strike;
      source.playbackRate.value = this.parameters.frequency / STRIKE_REFERENCE;
      const gain = ctx.createGain();
      const level = .45 + .55 * Math.sqrt(clamp(strength, 0, 1, .70));
      // The master reaches its level before the recording's actual attack.
      const start = now + .040;
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + .003);
      source.connect(gain); gain.connect(this.bus);
      const voice = {
        source, gain, level, startedAt: start,
        lifetime: source.buffer.duration / source.playbackRate.value,
        retired: false, endTime: start + this.parameters.resonance
      };
      source.onended = () => {
        try { source.disconnect(); gain.disconnect(); } catch (_) {}
        this._voices = this._voices.filter(item => item !== voice);
        this._retiring.delete(voice);
      };
      this._voices.push(voice);
      // Tail setup must not cancel the scheduled three-millisecond attack.
      const lifetime = Math.min(this.parameters.resonance, voice.lifetime);
      const fade = Math.min(4, lifetime * .20);
      gain.gain.setValueAtTime(level, start + Math.max(.004, lifetime - fade));
      gain.gain.exponentialRampToValueAtTime(Math.max(.000001, level * .001), start + lifetime);
      source.start(start);
      source.stop(start + lifetime + .025);
      voice.endTime = start + lifetime;
      return true;
    }

    // Queue recorded strikes on the audio timeline, independent of the UI clock.
    scheduleBackgroundStrike(delaySeconds, strength = this.parameters.force) {
      const ctx = this.ctx;
      if (!this._wanted || !ctx || ctx.state !== 'running' || !this.sampleReady) return false;
      const now = ctx.currentTime, start = now + Math.max(.01, delaySeconds) + .040;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = this._buffers.strike;
      source.playbackRate.value = this.parameters.frequency / STRIKE_REFERENCE;
      const level = .45 + .55 * Math.sqrt(clamp(strength, 0, 1, .70));
      const lifetime = Math.min(this.parameters.resonance, source.buffer.duration / source.playbackRate.value);
      const fade = Math.min(4, lifetime * .20);
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + .003);
      gain.gain.setValueAtTime(level, start + Math.max(.004, lifetime - fade));
      gain.gain.exponentialRampToValueAtTime(Math.max(.000001, level * .001), start + lifetime);
      source.connect(gain); gain.connect(this.bus);
      const voice = {source, gain, startedAt:start};
      this._backgroundVoices.add(voice);
      source.onended = () => { this._backgroundVoices.delete(voice); try { source.disconnect(); gain.disconnect(); } catch (_) {} };
      source.start(start); source.stop(start + lifetime + .025);
      return true;
    }

    clearBackground(futureOnly = false) {
      const now = this.ctx?.currentTime || 0;
      let next = null;
      for (const voice of [...this._backgroundVoices]) {
        if (futureOnly && voice.startedAt <= now) continue;
        if (voice.startedAt > now) next = Math.min(next ?? Infinity, Math.max(0, voice.startedAt - now - .040));
        this._backgroundVoices.delete(voice);
        try { voice.source.stop(); } catch (_) {}
        try { voice.source.disconnect(); voice.gain.disconnect(); } catch (_) {}
      }
      return next;
    }

    setSessionLimit(remainingSeconds) {
      if (!this.ctx || !this._sessionOutput || this.ctx.state === 'closed') return;
      const now = this.ctx.currentTime, gain = this._sessionOutput.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(1, now);
      if (Number.isFinite(remainingSeconds)) {
        const end = now + Math.max(0, remainingSeconds);
        gain.setValueAtTime(1, end);
        gain.linearRampToValueAtTime(0, end + 2);
      }
    }

    // The original rubbed recording is a short, phase-selected loop. Its
    // amplitude still pulses quickly. Level its circular RMS envelope for
    // timed sessions only; keep the original waveform for the touch instrument.
    _levelPracticeLoop() {
      if (this._buffers.practiceRub) return this._buffers.practiceRub;
      const input = this._buffers.rub, sr = input.sampleRate, n = input.length;
      const output = this.ctx.createBuffer(input.numberOfChannels, n, sr);
      const channels = Array.from({length: input.numberOfChannels}, (_, ch) => input.getChannelData(ch));
      const power = new Float64Array(3 * n + 1);
      for (let i = 0; i < 3 * n; i++) {
        let sum = 0;
        for (const data of channels) sum += data[i % n] ** 2;
        power[i + 1] = power[i] + sum / channels.length;
      }
      const half = Math.max(1, Math.min(Math.floor(n / 4), Math.round(sr * .045)));
      const points = Math.max(4, Math.ceil(input.duration / .010));
      const factors = new Float32Array(points);
      for (let i = 0; i < points; i++) {
        const center = n + Math.floor(i * n / points);
        const rms = Math.sqrt((power[center + half] - power[center - half]) / (2 * half));
        factors[i] = clamp(.18 / Math.max(.015, rms), .60, 1.95);
      }
      let peak = 0;
      for (let ch = 0; ch < channels.length; ch++) {
        const data = channels[ch], dest = output.getChannelData(ch);
        for (let i = 0; i < n; i++) {
          const point = i * points / n, left = Math.floor(point), f = point - left;
          const a = factors[left], b = factors[(left + 1) % points];
          const smooth = f * f * (3 - 2 * f);
          const value = data[i] * (a + (b - a) * smooth);
          dest[i] = value; peak = Math.max(peak, Math.abs(value));
        }
      }
      if (peak > .82) {
        for (let ch = 0; ch < channels.length; ch++) {
          const dest = output.getChannelData(ch);
          for (let i = 0; i < n; i++) dest[i] *= .82 / peak;
        }
      }
      this._buffers.practiceRub = output;
      return output;
    }

    hasPracticeBed() { return Boolean(this._wanted && this._practiceBed); }

    // One composition on the audio clock, not a chain of foreground/background
    // timers. Only the opening/ending have fades; no intermediate silence.
    startPracticeBed(id, elapsedSeconds, remainingSeconds, opening = null) {
      const ctx = this.ctx, profile = PRACTICE_BEDS[id];
      if (!profile || !this._wanted || !ctx || ctx.state !== 'running' || !this.sampleReady) return false;
      const remaining = Number(remainingSeconds), elapsed = Math.max(0, Number(elapsedSeconds) || 0);
      if (!Number.isFinite(remaining) || remaining <= 0 || remaining > 1800.5) return false;
      this._stopPracticeBed();
      this.clearBackground(true);
      this.cancelOpening({fadeSeconds:.2});
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      const gain = ctx.createGain(), force = ctx.createGain();
      source.buffer = this._levelPracticeLoop();
      source.loop = true;
      source.loopStart = 0; source.loopEnd = source.buffer.duration;
      source.playbackRate.value = this.parameters.frequency / RUB_REFERENCE;
      filter.type = 'lowpass'; filter.Q.value = .45; filter.frequency.value = profile.cutoff;
      force.gain.value = .45 + .55 * Math.sqrt(this.parameters.force);
      const total = elapsed + remaining;
      const count = Math.max(2, Math.ceil(remaining * 8) + 1);
      const curve = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const local = remaining * i / (count - 1), t = elapsed + local;
        const progress = Math.min(1, t / total);
        let motion;
        if (profile.breath) {
          const phase = t % 10;
          const x = phase < 4 ? phase / 4 : 1 - (phase - 4) / 6;
          motion = .5 - .5 * Math.cos(Math.PI * x);
        } else {
          motion = .5 + .34 * Math.sin(2 * Math.PI * t / profile.period)
                      + .16 * Math.sin(2 * Math.PI * t / profile.second + .7);
        }
        const contour = 1 + .045 * Math.sin(Math.PI * progress) - (1 - profile.end) * progress ** 3;
        const level = (profile.floor + (profile.crest - profile.floor) * motion) * contour;
        // An audible gentle entrance, then gradual settling. A resume does
        // not replay the opening phrase or restart the composition's contour.
        const x = Math.min(1, local / .36);
        const arrival = x * x * (3 - 2 * x) *
          (elapsed > 0 ? 1 : .80 + .20 * Math.min(1, local / profile.entry));
        curve[i] = level * arrival;
      }
      const start = ctx.currentTime + .025;
      gain.gain.value = 0;
      source.connect(filter); filter.connect(gain); gain.connect(force); force.connect(this.bus);
      const bed = {source, filter, gain, force, profile, start, elapsed, remaining,
        total, end:start + remaining, cues:new Set(), cadence:null, lastCueAt:-Infinity,
        openingDuration:elapsed === 0 ? clamp(opening?.duration, 0, 45, 0) : 0};
      this._practiceBed = bed;
      source.onended = () => {
        if (this._practiceBed === bed) this._stopPracticeBed();
        else for (const n of [source, filter, gain, force]) {try {n.disconnect();} catch (_) {}}
      };
      try {
        gain.gain.setValueCurveAtTime(curve, start, remaining);
        const offset = (elapsed * source.playbackRate.value) % source.buffer.duration;
        source.start(start, offset);
        source.stop(bed.end + 2.1);
        // Opening swells are now part of the continuous bed, not an extra
        // copy of the same short loop beating against it. Keep opening strikes
        // as softened, recorded accents when the selected practice calls for them.
        if (elapsed === 0 && Array.isArray(opening?.cues)) {
          for (const cue of opening.cues.slice(0,4)) {
            if (cue.type !== 'strike') continue;
            const at = start + clamp(cue.at,0,20,0);
            this._schedulePracticeCue(bed, at, clamp(cue.level,0,1,.65), true);
          }
        }
        return true;
      } catch (error) {
        this._stopPracticeBed();
        this._error(error);
        return false;
      }
    }

    _schedulePracticeCue(bed, start, intensity, opening = false) {
      const ctx = this.ctx, p = bed.profile;
      const room = bed.end - start;
      if (room < .8) return false;
      const source = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
      source.buffer = this._buffers.strike;
      source.playbackRate.value = this.parameters.frequency / STRIKE_REFERENCE;
      const lifetime = Math.min(this.parameters.resonance, source.buffer.duration / source.playbackRate.value, room + 1.5);
      if (lifetime < .8) return false;
      const t = bed.elapsed + start - bed.start, progress = clamp(t / bed.total,0,1);
      const phrasing = .87 + .10 * Math.sin(t * .19 + .6) + .03 * Math.sin(t * .071);
      const level = p.accent * (opening ? .8 + .2 * intensity : phrasing) *
        (1 - (1 - p.end) * progress);
      filter.type = 'lowpass'; filter.Q.value = .5; filter.frequency.value = p.cutoff;
      const attack = Math.min(lifetime * .25, p.attack), fade = Math.min(4.5, lifetime * .32);
      const release = Math.max(start + attack, start + lifetime - fade);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + attack);
      gain.gain.setValueAtTime(level, release);
      gain.gain.linearRampToValueAtTime(0, start + lifetime);
      source.connect(filter); filter.connect(gain); gain.connect(bed.force);
      const voice = {source, gain, filter, startedAt:start, opening, cancelled:false};
      bed.cues.add(voice);
      source.onended = () => {
        if (!voice.cancelled && !voice.opening) bed.lastCueAt = Math.max(bed.lastCueAt, start);
        bed.cues.delete(voice);
        for (const n of [source, gain, filter]) {try {n.disconnect();} catch (_) {}}
      };
      source.start(start); source.stop(start + lifetime + .01);
      return true;
    }

    // Keep the selected interval (including live pulse-linked timing). Changes
    // replace future accents only; the sustained bowl and audible tails continue.
    setPracticeCadence(seconds, enabled, rebuild = false) {
      const bed = this._practiceBed;
      if (!bed || !this._wanted || this.ctx.state !== 'running') return;
      const pace = clamp(seconds,5,40,15), active = Boolean(enabled);
      if (!rebuild && bed.cadence && bed.cadence.enabled === active && Math.abs(bed.cadence.pace - pace) < .3) return;
      const now = this.ctx.currentTime;
      bed.cadence = {pace, enabled:active};
      this._clearPracticeCues(true, true, now + (active ? .25 : 0));
      if (!active) return;
      const origin = bed.start - bed.elapsed;
      const first = origin + Math.max(pace, bed.openingDuration);
      let next = first + Math.max(0, Math.ceil((Math.max(now + .25, bed.start) - first) / pace)) * pace;
      const previous = Math.max(bed.lastCueAt, ...Array.from(bed.cues).filter(v=>!v.opening).map(v=>v.startedAt));
      if (Number.isFinite(previous)) next = Math.max(next, previous + pace);
      for (; next < bed.end - .8; next += pace) this._schedulePracticeCue(bed, next, 1);
    }

    _clearPracticeCues(futureOnly = false, keepOpening = false, threshold = this.ctx?.currentTime || 0) {
      const bed = this._practiceBed;
      if (!bed) return;
      for (const voice of [...bed.cues]) {
        if ((futureOnly && voice.startedAt <= threshold) || (keepOpening && voice.opening)) continue;
        voice.cancelled = true; bed.cues.delete(voice);
        try {voice.source.stop();} catch (_) {}
        for (const n of [voice.source, voice.gain, voice.filter]) {try {n.disconnect();} catch (_) {}}
      }
    }

    _stopPracticeBed() {
      const bed = this._practiceBed;
      if (!bed) return;
      this._clearPracticeCues();
      this._practiceBed = null;
      try {bed.source.stop();} catch (_) {}
      for (const n of [bed.source, bed.filter, bed.gain, bed.force]) {try {n.disconnect();} catch (_) {}}
    }

    // Opening phrases use their own recorded voices, so an idle pointer's
    // setRubbing({contact: 0}) cannot erase a deliberately scheduled swell.
    // This method never activates audio; call it only after a genuine unlock.
    playOpening(profile = {}) {
      if (!this._wanted || !this.ctx || this.ctx.state !== 'running' || !this.sampleReady) return 0;
      if (!profile || typeof profile !== 'object') return 0;
      this._cancelOpening();
      const cues = Array.isArray(profile.cues) ? profile.cues.slice(0, 4) : [];
      const ctx = this.ctx, now = ctx.currentTime, origin = now + .040;
      let duration = clamp(profile.duration, 0, 45, 0), count = 0;
      const intensity = .45 + .55 * Math.sqrt(this.parameters.force);
      for (const cue of cues) {
        if (!cue || !['strike', 'swell'].includes(cue.type)) continue;
        const level = clamp(cue.level, 0, 1, .7) * intensity;
        if (level === 0) continue;
        const swell = cue.type === 'swell', at = clamp(cue.at, 0, 20, 0);
        const start = origin + at;
        const source = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
        const reference = swell ? RUB_REFERENCE : STRIKE_REFERENCE;
        source.buffer = this._buffers[swell ? 'rub' : 'strike'];
        source.playbackRate.value = this.parameters.frequency / reference;
        source.loop = swell;
        if (swell) {source.loopStart = 0; source.loopEnd = source.buffer.duration;}
        filter.type = 'lowpass'; filter.Q.value = .45;
        filter.frequency.value = 11500 - 8300 * clamp(cue.softness, 0, 1, swell ? .35 : 0);
        const attack = clamp(cue.attack, swell ? .08 : .004, swell ? 8 : 2, swell ? 3 : .008);
        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(level, start + attack);
        let end;
        if (swell) {
          const hold = clamp(cue.hold, 0, 8, 1), release = clamp(cue.release, .1, 12, 4);
          const releaseAt = start + attack + hold;
          end = releaseAt + release;
          gain.gain.setValueAtTime(level, releaseAt);
          gain.gain.linearRampToValueAtTime(0, end);
          duration = Math.max(duration, at + attack + hold + release);
        } else {
          const lifetime = Math.min(this.parameters.resonance, source.buffer.duration / source.playbackRate.value);
          const fade = Math.min(4, lifetime * .20);
          end = start + lifetime;
          gain.gain.setValueAtTime(level, Math.max(start + attack, end - fade));
          gain.gain.exponentialRampToValueAtTime(Math.max(.000001, level * .001), end);
          // The opening's handoff may precede the recorded strike's long tail.
          duration = Math.max(duration, at + attack);
        }
        source.connect(filter); filter.connect(gain); gain.connect(this.bus);
        const voice = {source, gain, filter, reference, startedAt:start, endTime:end, retired:false};
        source.onended = () => this._releaseOpeningVoice(voice);
        this._openingVoices.push(voice);
        source.start(start); source.stop(end + .025);
        count++;
      }
      this._openingUntil = count ? origin + duration : 0;
      return count ? duration + .040 : 0;
    }

    _releaseOpeningVoice(voice) {
      for (const node of [voice.source, voice.filter, voice.gain]) {try {node.disconnect();} catch (_) {}}
      this._openingVoices = this._openingVoices.filter(item => item !== voice);
    }

    _cancelOpening(fade = 0, followMaster = false) {
      this._openingUntil = 0;
      const now = this.ctx ? this.ctx.currentTime : 0;
      for (const voice of this._openingVoices.slice()) {
        if (!fade || !this.ctx || this.ctx.state !== 'running' || voice.startedAt > now) {
          try {voice.source.stop(now);} catch (_) {}
          this._releaseOpeningVoice(voice);
        } else if (!voice.retired) {
          voice.retired = true;
          if (followMaster) {
            // Preserve audible material throughout the deliberate master fade,
            // while cancelling future cue/envelope events that could rise again.
            const level = Number.isFinite(voice.gain.gain.value) ? voice.gain.gain.value : 0;
            this._hold(voice.gain.gain);
            voice.gain.gain.setValueAtTime(level, now);
          } else this._ramp(voice.gain.gain, 0, fade);
          try {voice.source.stop(now + fade + .025);} catch (_) {}
        }
      }
    }

    cancelOpening({fadeSeconds = .12} = {}) {
      this._cancelOpening(clamp(fadeSeconds, 0, .5, .12));
    }

    _retireVoice(voice, fade = .035) {
      if (!voice || voice.retired) { this._voices = this._voices.filter(item => item !== voice); return; }
      voice.retired = true;
      this._voices = this._voices.filter(item => item !== voice);
      this._retiring.add(voice);
      this._ramp(voice.gain.gain, 0, fade);
      try { voice.source.stop(this.ctx.currentTime + fade + .01); } catch (_) {}
    }

    _haltSources() {
      this._stopPracticeBed();
      this.clearBackground();
      this._cancelChannelTest();
      this._cancelOpening();
      for (const source of this._binauralSources) {try {source.stop(); source.disconnect();} catch (_) {}}
      this._binauralSources = [];
      for (const node of [this.binauralLeftGain, this.binauralRightGain]) {
        if (node) {node.gain.cancelScheduledValues(this.ctx.currentTime); node.gain.setValueAtTime(0, this.ctx.currentTime);}
      }
      for (const voice of [...this._voices, ...this._retiring]) {
        try { voice.gain.gain.cancelScheduledValues(this.ctx.currentTime); voice.gain.gain.setValueAtTime(0, this.ctx.currentTime); voice.source.stop(); voice.source.disconnect(); voice.gain.disconnect(); } catch (_) {}
      }
      this._voices = [];
      this._retiring.clear();
      if (this._rubSource) { try { this._rubSource.stop(); this._rubSource.disconnect(); } catch (_) {} this._rubSource = null; }
      if (this.rubGain) { this.rubGain.gain.cancelScheduledValues(this.ctx.currentTime); this.rubGain.gain.setValueAtTime(0, this.ctx.currentTime); }
      this.energy = 0;
    }

    silence({immediate = false, fadeSeconds = .12} = {}) {
      this._serial++;
      this._wanted = false;
      this.rubbing.contact = 0; this.rubbing.speed = 0; this.energy = 0;
      this._stopTicker();
      this.clearBackground(true);
      this._clearPracticeCues(true);
      if (this._stopTimer !== null) clearTimeout(this._stopTimer);
      this._stopTimer = null;
      if (this._stopResolve) { this._stopResolve(); this._stopResolve = null; }
      const ctx = this.ctx;
      if (!ctx || ctx.state === 'closed') { this._emit('idle'); return Promise.resolve(); }
      const fade = immediate ? .012 : clamp(fadeSeconds, .012, 3, .12);
      this._cancelOpening(fade, true);
      this._closingUntil = ctx.currentTime + fade;
      this._ramp(this.master.gain, 0, fade);
      this._ramp(this.rubGain.gain, 0, fade);
      for (const voice of this._voices.slice()) this._retireVoice(voice, fade);
      this._emit('stopping');
      const serial = this._serial;
      return new Promise(resolve => {
        this._stopResolve = resolve;
        this._stopTimer = setTimeout(() => {
          this._stopTimer = null;
          if (this._stopResolve === resolve) this._stopResolve = null;
          if (serial !== this._serial || this._wanted || ctx !== this.ctx) { resolve(); return; }
          this._closingUntil = 0;
          this._haltSources();
          this._createEffects();
          this._mix();
          Promise.resolve(ctx.suspend()).then(() => {
            if (serial === this._serial && !this._wanted) this._emit('suspended');
            resolve();
          }, error => { this._error(error); resolve(); });
        }, Math.ceil(fade * 1000) + 35);
      });
    }

    suspend() { return this.silence({immediate: true}); }

    _measure(analyser, samples) {
      if (!analyser || !samples || !this.ctx || this.ctx.state !== 'running') return {rms: 0, peak: 0};
      analyser.getFloatTimeDomainData(samples);
      let sum = 0, peak = 0;
      for (let i = 0; i < samples.length; i++) {const v = samples[i]; sum += v * v; peak = Math.max(peak, Math.abs(v));}
      return {rms: Math.sqrt(sum / samples.length), peak};
    }

    getMetrics() {
      const main = this._measure(this.analyser, this._samples);
      const dry = this._measure(this.dryAnalyser, this._branchSamples);
      const reverb = this._measure(this.reverbAnalyser, this._branchSamples);
      const echo = this._measure(this.echoAnalyser, this._branchSamples);
      const binauralLeft = this._measure(this.binauralLeftAnalyser, this._branchSamples);
      const binauralRight = this._measure(this.binauralRightAnalyser, this._branchSamples);
      return {
        state: this.state, contextState: this.ctx ? this.ctx.state : 'not-created',
        rms: main.rms, peak: main.peak, dryRms: dry.rms, reverbRms: reverb.rms, echoRms: echo.rms,
        energy: this.energy, rubContact: this.rubbing.contact, rubSpeed: this.rubbing.speed,
        activeVoiceCount: this._voices.length, sustainedOscillatorCount: 0,
        sampleVoiceCount: this._voices.length + this._retiring.size + this._openingVoices.length + (this._rubSource ? 1 : 0) + (this._practiceBed ? 1 + this._practiceBed.cues.size : 0),
        sampleReady: this.sampleReady, sampleLoading: this.sampleLoading,
        opening: {
          active: this._wanted && this.ctx?.state === 'running' && this.ctx.currentTime < this._openingUntil,
          remaining: this.ctx ? Math.max(0, this._openingUntil - this.ctx.currentTime) : 0,
          sourceCount: this._openingVoices.length
        },
        binaural: {
          ...this.binaural,
          active: this.binaural.enabled && this.binaural.level > 0 && this.parameters.volume > 0 && this._wanted && this.sampleReady && this.ctx?.state === 'running' && !this._testingChannels,
          leftHz: this.binaural.carrier - this.binaural.beat / 2,
          rightHz: this.binaural.carrier + this.binaural.beat / 2,
          leftRms: binauralLeft.rms, rightRms: binauralRight.rms,
          testingChannels: this._testingChannels, sourceCount: this._binauralSources.length
        },
        sampleIdentities: {strike: SAMPLE_FILES.strike, rub: SAMPLE_FILES.rub, strikeReferenceHz: STRIKE_REFERENCE, rubReferenceHz: RUB_REFERENCE},
        frequency: this.parameters.frequency, sampleRate: this.ctx ? this.ctx.sampleRate : null,
        currentTime: this.ctx ? this.ctx.currentTime : 0,
        masterGain: this.master ? this.master.gain.value : 0,
        fadeRemaining: this.ctx ? Math.max(0, this._closingUntil - this.ctx.currentTime) : 0,
        lastError: this._lastError ? this._lastError.message : null,
        assetError: this._assetError ? this._assetError.message : null
      };
    }

    async dispose() {
      this._dead = true; this._wanted = false; this._serial++;
      this._stopTicker();
      this.clearBackground(true);
      if (this._stopTimer !== null) clearTimeout(this._stopTimer);
      if (this._stopResolve) {this._stopResolve(); this._stopResolve = null;}
      if (this._fetchController) this._fetchController.abort();
      const ctx = this.ctx;
      if (ctx) {
        ctx.onstatechange = null;
        this._haltSources();
        try {await ctx.close();} catch (_) {}
      }
      this.ctx = null; this._buffers = null; this._bytes = null;
      this.sampleReady = false; this.sampleLoading = false;
      this._emit('closed');
    }
  }
  global.AftertoneAudio = AftertoneAudio;
})(typeof window !== 'undefined' ? window : globalThis);
