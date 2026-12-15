/*
 * Aftertone — optional, local-only Bluetooth Heart Rate Service reader.
 * No simulated pulse, camera estimate, HRV score or health interpretation.
 * Packet format: Bluetooth SIG HRS v1.0, characteristic 0x2A37.
 * https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html
 */
(function (global) {
  'use strict';
  const noop = () => {};
  const now = () => global.performance && global.performance.now ? global.performance.now() : Date.now();
  const STALE_AFTER = 5000;

  function parseMeasurement(value) {
    if (!value || typeof value.getUint8 !== 'function' || value.byteLength < 2) return {valid: false, reason: 'incomplete-packet'};
    try {
      const flags = value.getUint8(0);
      if (flags & 0xe0) return {valid: false, reason: 'unsupported-flags'};
      let offset = 1;
      const requireBytes = count => {if (offset + count > value.byteLength) throw new Error('incomplete-packet');};
      requireBytes(flags & 1 ? 2 : 1);
      const heartRate = flags & 1 ? value.getUint16(offset, true) : value.getUint8(offset);
      offset += flags & 1 ? 2 : 1;
      const contactSupported = Boolean(flags & 4);
      const contactDetected = contactSupported ? Boolean(flags & 2) : null;
      if (flags & 8) {requireBytes(2); offset += 2;}
      const rrIntervalsMs = [];
      if (flags & 16) {
        if (value.byteLength - offset < 2 || (value.byteLength - offset) % 2) return {valid: false, reason: 'invalid-rr-field'};
        while (offset < value.byteLength) {
          const rr = value.getUint16(offset, true);
          if (!rr) return {valid: false, reason: 'invalid-rr-value'};
          rrIntervalsMs.push(rr * 1000 / 1024);
          offset += 2;
        }
      }
      if (offset !== value.byteLength) return {valid: false, reason: 'unexpected-packet-data'};
      return {valid: true, heartRate: heartRate || null, contactSupported, contactDetected, rrIntervalsMs};
    } catch (_) {return {valid: false, reason: 'incomplete-packet'};}
  }

  class AftertoneBiofeedback {
    static get supported() {return Boolean(global.isSecureContext && global.navigator?.bluetooth?.requestDevice);}
    static parseMeasurement(value) {return parseMeasurement(value);}

    constructor(options = {}) {
      this.onUpdate = typeof options.onUpdate === 'function' ? options.onUpdate : noop;
      this.onState = typeof options.onState === 'function' ? options.onState : noop;
      this.onError = typeof options.onError === 'function' ? options.onError : noop;
      this.state = this.supported ? 'idle' : 'unsupported';
      this._device = null;
      this._characteristic = null;
      this._serial = 0;
      this._connectPromise = null;
      this._timer = null;
      this._lastSeen = null;
      this._reading = null;
      this._lastError = null;
      this._deviceName = '';
      this._notification = event => this._receive(event.target.value);
      this._disconnected = () => this.disconnect();
    }

    get supported() {return AftertoneBiofeedback.supported;}
    _emit(state) {if (this.state !== state) {this.state = state; try {this.onState(state);} catch (_) {}}}
    _update() {try {this.onUpdate(this.getMetrics());} catch (_) {}}
    _error(error) {this._lastError = error instanceof Error ? error : new Error(String(error)); try {this.onError(this._lastError);} catch (_) {}}

    connect() {
      if (!this.supported) {
        const error = new Error('Live sensor feedback needs a browser with Web Bluetooth and a compatible heart-rate sensor. Guided listening is available without a sensor.');
        this._emit('unsupported'); this._error(error);
        return Promise.reject(error);
      }
      if (this._connectPromise) return this._connectPromise;
      if (this._device?.gatt?.connected && this._characteristic) return Promise.resolve(true);
      const serial = ++this._serial;
      this._emit('connecting'); this._lastError = null;
      let request;
      try {
        // Keep this before any await: the browser chooser needs this gesture.
        request = global.navigator.bluetooth.requestDevice({filters: [{services: ['heart_rate']}]});
      } catch (error) {
        this._emit('error'); this._error(error); return Promise.reject(error);
      }
      const promise = Promise.resolve(request).then(async device => {
        if (serial !== this._serial) return false;
        this._device = device;
        this._deviceName = String(device.name || 'Heart rate sensor');
        device.addEventListener('gattserverdisconnected', this._disconnected);
        if (!device.gatt) throw new Error('This device does not provide a Bluetooth heart-rate connection.');
        const server = await device.gatt.connect();
        if (serial !== this._serial) {try {device.gatt.disconnect();} catch (_) {} return false;}
        const service = await server.getPrimaryService('heart_rate');
        if (serial !== this._serial) return false;
        const characteristic = await service.getCharacteristic('heart_rate_measurement');
        if (serial !== this._serial) return false;
        this._characteristic = characteristic;
        characteristic.addEventListener('characteristicvaluechanged', this._notification);
        await characteristic.startNotifications();
        if (serial !== this._serial) return false;
        if (this.state !== 'streaming' && this.state !== 'no-contact') this._emit('waiting');
        this._timer = setInterval(() => {
          if (this._lastSeen !== null && now() - this._lastSeen > STALE_AFTER) this._emit('stale');
          this._update();
        }, 1000);
        this._update();
        return true;
      }).catch(error => {
        if (serial === this._serial) {
          this._cleanConnection();
          this._reading = null; this._lastSeen = null;
          this._emit(error?.name === 'NotFoundError' ? 'idle' : 'error');
          if (error?.name !== 'NotFoundError') this._error(error);
          this._update();
        }
        throw error;
      }).finally(() => {if (this._connectPromise === promise) this._connectPromise = null;});
      this._connectPromise = promise;
      return promise;
    }

    _receive(value) {
      if (!this._device?.gatt?.connected || !this._characteristic) return;
      const reading = parseMeasurement(value);
      if (!reading.valid) {
        this._reading = null;
        this._emit('invalid-signal');
        this._update();
        return;
      }
      this._lastSeen = now();
      this._reading = reading;
      this._emit(reading.contactDetected === false ? 'no-contact' : reading.heartRate === null ? 'waiting' : 'streaming');
      this._update();
    }

    getMetrics() {
      const connected = Boolean(this._device?.gatt?.connected && this._characteristic);
      const signalAgeMs = this._lastSeen === null ? null : Math.max(0, now() - this._lastSeen);
      const stale = signalAgeMs !== null && signalAgeMs > STALE_AFTER;
      const valid = connected && !stale && this._reading?.valid && this._reading.contactDetected !== false;
      return {
        supported: this.supported, state: stale && connected ? 'stale' : this.state, connected,
        heartRate: valid ? this._reading.heartRate : null,
        rrIntervalsMs: valid ? this._reading.rrIntervalsMs.slice() : [],
        rrAvailable: Boolean(valid && this._reading.rrIntervalsMs.length),
        lastSeenMs: this._lastSeen, signalAgeMs, stale,
        contactDetected: connected && this._reading ? this._reading.contactDetected : null,
        deviceName: connected ? this._deviceName : '',
        lastError: this._lastError?.message || null
      };
    }

    _cleanConnection() {
      if (this._timer !== null) clearInterval(this._timer);
      this._timer = null;
      const characteristic = this._characteristic;
      this._characteristic = null;
      if (characteristic) {
        try {characteristic.removeEventListener('characteristicvaluechanged', this._notification);} catch (_) {}
        try {Promise.resolve(characteristic.stopNotifications()).catch(noop);} catch (_) {}
      }
      const device = this._device;
      this._device = null;
      if (device) {
        try {device.removeEventListener('gattserverdisconnected', this._disconnected);} catch (_) {}
        try {if (device.gatt?.connected) device.gatt.disconnect();} catch (_) {}
      }
    }

    disconnect() {
      ++this._serial;
      this._connectPromise = null;
      this._cleanConnection();
      this._reading = null; this._lastSeen = null; this._deviceName = '';
      this._emit(this.supported ? 'disconnected' : 'unsupported');
      this._update();
    }

    dispose() {this.disconnect();}
  }
  global.AftertoneBiofeedback = AftertoneBiofeedback;
})(typeof window !== 'undefined' ? window : globalThis);
