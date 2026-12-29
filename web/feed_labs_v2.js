/* ==========================================================================
   window.TranaLabsV2 — 4 New 60 FPS Playable Mini-Labs + Shareable Remix Seeds
   + Extra 3D Cinema Catalog (Ep 13..16) + Seamless window.TranaLabs Extension
   Zero external dependencies · Pure ES2020 + HTML5 Canvas + Web Audio API
   Bilingual 🇸🇪 SV / 🇬🇧 EN via window.TranaI18n · Auto-pauses off-screen
   ========================================================================== */
(() => {
  'use strict';

  const v2MountedHandles = new WeakMap();
  const PB_STORAGE_KEY = 'trana_fpv_pb_v2';

  // --------------------------------------------------------------------------
  // Utilities & Bilingual Helper
  // --------------------------------------------------------------------------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function safeCall(fn, ...args) {
    if (typeof fn === 'function') {
      try {
        return fn(...args);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[TranaLabsV2] callback error:', err);
        }
      }
    }
    return undefined;
  }

  function tr(key, fallback, vars) {
    if (typeof window !== 'undefined' && window.TranaI18n && typeof window.TranaI18n.t === 'function') {
      return window.TranaI18n.t(key, fallback, vars);
    }
    let out = fallback !== undefined ? fallback : key;
    if (vars && typeof vars === 'object') {
      out = String(out).replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (
        Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m
      ));
    }
    return out;
  }

  function currentLang() {
    if (typeof window !== 'undefined' && window.TranaI18n && typeof window.TranaI18n.getLang === 'function') {
      return window.TranaI18n.getLang();
    }
    return 'en';
  }

  function showMiniToast(msg) {
    if (typeof document === 'undefined' || !document.body) return;
    let el = document.getElementById('tlab-v2-remix-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tlab-v2-remix-toast';
      el.className = 'tlab-remix-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showMiniToast._tm);
    showMiniToast._tm = setTimeout(() => {
      el.hidden = true;
    }, 3400);
  }

  function copyTextToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    if (typeof document !== 'undefined' && document.body) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        return Promise.resolve(Boolean(ok));
      } catch (_) {}
    }
    return Promise.resolve(false);
  }

  // --------------------------------------------------------------------------
  // Pure-JS Base64URL + FNV-1a Integrity Codec for Shareable Remix Seeds
  // Supports:
  //   - TRANA-LVL1-<b64url>-<8hex>  (Game Maker Studio levels, RLE compressed)
  //   - TRANA-BEAT1-<b64url>-<8hex> (Synth Beat Lab patterns, bitmask hex)
  //   - TRANA-RMX1-<b64url>-<8hex>  (Generic JSON remix payload)
  // --------------------------------------------------------------------------
  const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function utf8ToBytes(str) {
    const s = String(str);
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(s));
    }
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const next = s.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (next & 0x3ff));
        bytes.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
    let out = '';
    for (let i = 0; i < bytes.length;) {
      const b0 = bytes[i++];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if ((b0 & 0xe0) === 0xc0 && i < bytes.length) {
        const b1 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
      } else if ((b0 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
        const b1 = bytes[i++];
        const b2 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
      } else if ((b0 & 0xf8) === 0xf0 && i + 2 < bytes.length) {
        const b1 = bytes[i++];
        const b2 = bytes[i++];
        const b3 = bytes[i++];
        const cp = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
        const u = cp - 0x10000;
        out += String.fromCharCode(0xd800 + (u >> 10), 0xdc00 + (u & 0x3ff));
      }
    }
    return out;
  }

  function base64UrlEncode(str) {
    const bytes = utf8ToBytes(str);
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i];
      const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      const trip = (b0 << 16) | (b1 << 8) | b2;
      out += B64_CHARS[(trip >> 18) & 63];
      out += B64_CHARS[(trip >> 12) & 63];
      if (i + 1 < bytes.length) out += B64_CHARS[(trip >> 6) & 63];
      if (i + 2 < bytes.length) out += B64_CHARS[trip & 63];
    }
    return out;
  }

  function base64UrlDecode(b64) {
    const clean = String(b64 || '').replace(/[^A-Za-z0-9\-_]/g, '');
    if (!clean.length || clean.length % 4 === 1) return null;
    const bytes = [];
    for (let i = 0; i < clean.length; i += 4) {
      const c0 = B64_CHARS.indexOf(clean[i]);
      const c1 = B64_CHARS.indexOf(clean[i + 1]);
      const c2 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : -1;
      const c3 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : -1;
      if (c0 < 0 || c1 < 0) return null;
      bytes.push((c0 << 2) | (c1 >> 4));
      if (c2 >= 0) bytes.push(((c1 & 15) << 4) | (c2 >> 2));
      if (c3 >= 0) bytes.push(((c2 & 3) << 6) | c3);
    }
    return bytesToUtf8(bytes);
  }

  function fnv1aHex(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function rleEncodeTiles(flat) {
    let out = '';
    for (let i = 0; i < flat.length;) {
      const v = clamp(Number(flat[i]) || 0, 0, 9);
      let run = 1;
      while (i + run < flat.length && clamp(Number(flat[i + run]) || 0, 0, 9) === v && run < 99) {
        run++;
      }
      out += run === 1 ? String(v) : `${v}x${run}`;
      if (i + run < flat.length) out += ',';
      i += run;
    }
    return out;
  }

  function rleDecodeTiles(rle, expectedLen) {
    const out = [];
    const tokens = String(rle || '').split(',');
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i].trim();
      if (!tok) continue;
      const parts = tok.split('x');
      const v = parseInt(parts[0], 10);
      const count = parts.length > 1 ? parseInt(parts[1], 10) : 1;
      if (!Number.isFinite(v) || v < 0 || v > 9 || !Number.isFinite(count) || count < 1 || count > 500) {
        return null;
      }
      for (let c = 0; c < count; c++) {
        out.push(v);
        if (out.length > 4096) return null;
      }
    }
    if (expectedLen && out.length !== expectedLen) return null;
    return out;
  }

  function encodeRemixSeed(input) {
    if (!input || typeof input !== 'object') {
      throw new Error('encodeRemixSeed expects a payload object');
    }

    // 1. Platformer Level Seed: TRANA-LVL1-<b64url>-<8hex>
    if (input.type === 'level' || Array.isArray(input.grid)) {
      const cols = clamp(Math.floor(Number(input.cols) || 24), 8, 48);
      const rows = clamp(Math.floor(Number(input.rows) || 12), 6, 24);
      const rawGrid = Array.isArray(input.grid)
        ? (Array.isArray(input.grid[0]) ? input.grid.flat() : input.grid)
        : [];
      const flat = new Array(cols * rows).fill(0);
      for (let i = 0; i < flat.length && i < rawGrid.length; i++) {
        flat[i] = clamp(Number(rawGrid[i]) || 0, 0, 6);
      }
      const compact = {
        c: cols,
        r: rows,
        n: String(input.name || 'Custom Level').slice(0, 32),
        g: rleEncodeTiles(flat),
      };
      const prefix = 'TRANA-LVL1';
      const body = base64UrlEncode(JSON.stringify(compact));
      const check = fnv1aHex(`${prefix}:${body}`);
      return `${prefix}-${body}-${check}`;
    }

    // 2. Synth Beat Seed: TRANA-BEAT1-<b64url>-<8hex>
    if (input.type === 'beat' || Array.isArray(input.tracks)) {
      const bpm = clamp(Math.round(Number(input.bpm) || 134), 60, 220);
      const tracks = Array.isArray(input.tracks) ? input.tracks : [];
      const masks = [];
      for (let t = 0; t < 6; t++) {
        const row = Array.isArray(tracks[t]) ? tracks[t] : [];
        let mask = 0;
        for (let s = 0; s < 16; s++) {
          if (row[s]) mask |= (1 << s);
        }
        masks.push(mask.toString(16).padStart(4, '0'));
      }
      const compact = {
        b: bpm,
        p: String(input.preset || 'custom').slice(0, 20),
        n: String(input.name || 'Custom Beat').slice(0, 32),
        m: masks.join(''),
      };
      const prefix = 'TRANA-BEAT1';
      const body = base64UrlEncode(JSON.stringify(compact));
      const check = fnv1aHex(`${prefix}:${body}`);
      return `${prefix}-${body}-${check}`;
    }

    // 3. Generic Remix Seed: TRANA-RMX1-<b64url>-<8hex>
    const prefix = 'TRANA-RMX1';
    const body = base64UrlEncode(JSON.stringify(input));
    const check = fnv1aHex(`${prefix}:${body}`);
    return `${prefix}-${body}-${check}`;
  }

  function decodeRemixSeed(seedStr) {
    if (typeof seedStr !== 'string') return null;
    const trimmed = seedStr.trim();
    const match = trimmed.match(/^(TRANA-(?:LVL1|BEAT1|RMX1))-([A-Za-z0-9\-_]+)-([0-9a-fA-F]{8})$/);
    if (!match) return null;
    const [, prefix, body, rawCheck] = match;
    const expectedCheck = fnv1aHex(`${prefix}:${body}`);
    if (rawCheck.toLowerCase() !== expectedCheck) return null;

    const jsonStr = base64UrlDecode(body);
    if (!jsonStr) return null;
    let parsed = null;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
    if (!parsed || typeof parsed !== 'object') return null;

    if (prefix === 'TRANA-LVL1') {
      const cols = Math.floor(Number(parsed.c) || 0);
      const rows = Math.floor(Number(parsed.r) || 0);
      if (cols < 8 || cols > 48 || rows < 6 || rows > 24) return null;
      const grid = rleDecodeTiles(parsed.g, cols * rows);
      if (!grid) return null;
      return {
        valid: true,
        type: 'level',
        prefix,
        version: 1,
        cols,
        rows,
        name: String(parsed.n || 'Remix Level').slice(0, 32),
        grid,
        checksum: expectedCheck,
      };
    }

    if (prefix === 'TRANA-BEAT1') {
      const bpm = clamp(Math.round(Number(parsed.b) || 134), 60, 220);
      const maskHex = String(parsed.m || '');
      if (maskHex.length !== 24 || !/^[0-9a-fA-F]{24}$/.test(maskHex)) return null;
      const tracks = [];
      for (let t = 0; t < 6; t++) {
        const mask = parseInt(maskHex.slice(t * 4, t * 4 + 4), 16);
        const row = [];
        for (let s = 0; s < 16; s++) {
          row.push((mask & (1 << s)) ? 1 : 0);
        }
        tracks.push(row);
      }
      return {
        valid: true,
        type: 'beat',
        prefix,
        version: 1,
        bpm,
        preset: String(parsed.p || 'custom').slice(0, 20),
        name: String(parsed.n || 'Remix Beat').slice(0, 32),
        tracks,
        checksum: expectedCheck,
      };
    }

    return {
      ...parsed,
      valid: true,
      type: parsed.type || 'generic',
      prefix,
      version: 1,
      checksum: expectedCheck,
    };
  }

  // --------------------------------------------------------------------------
  // Web Audio Synthesizer & Game SFX Engine (Respects TranaLabs.isMuted())
  // --------------------------------------------------------------------------
  let v2AudioCtx = null;
  let localMutedFallback = false;

  function isAudioMuted() {
    if (typeof window !== 'undefined' && window.TranaLabs && typeof window.TranaLabs.isMuted === 'function') {
      return Boolean(window.TranaLabs.isMuted());
    }
    return localMutedFallback;
  }

  function setAudioMuted(next) {
    localMutedFallback = Boolean(next);
    if (typeof window !== 'undefined' && window.TranaLabs && typeof window.TranaLabs.setMuted === 'function') {
      return window.TranaLabs.setMuted(localMutedFallback);
    }
    return localMutedFallback;
  }

  function getAudioCtx() {
    if (isAudioMuted() || typeof window === 'undefined') return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!v2AudioCtx) v2AudioCtx = new AC();
      if (v2AudioCtx.state === 'suspended') v2AudioCtx.resume().catch(() => {});
      return v2AudioCtx;
    } catch (_) {
      return null;
    }
  }

  function toneAt(ctx, time, f0, f1, dur, type = 'triangle', peak = 0.14) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, f0), time);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), time + Math.max(0.015, dur));
    }
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + dur + 0.025);
  }

  function noiseAt(ctx, time, dur, filterType, freq, peak = 0.14, q = 1) {
    if (!ctx) return;
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, time);
    flt.Q.setValueAtTime(q, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  const SFX2 = {
    tap() {
      const ctx = getAudioCtx();
      if (ctx) toneAt(ctx, ctx.currentTime, 480, 660, 0.06, 'triangle', 0.1);
    },
    place() {
      const ctx = getAudioCtx();
      if (ctx) toneAt(ctx, ctx.currentTime, 240, 150, 0.07, 'square', 0.09);
    },
    hiss() {
      const ctx = getAudioCtx();
      if (ctx) noiseAt(ctx, ctx.currentTime, 0.24, 'bandpass', 2800, 0.15, 1.8);
    },
    cannon() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      toneAt(ctx, t, 190, 42, 0.26, 'sawtooth', 0.19);
      noiseAt(ctx, t, 0.22, 'lowpass', 950, 0.18, 0.8);
    },
    boom(intensity = 1) {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const g = clamp(0.16 * intensity, 0.1, 0.28);
      toneAt(ctx, t, 145, 24, 0.48, 'sine', g);
      toneAt(ctx, t, 96, 30, 0.36, 'sawtooth', g * 0.65);
      noiseAt(ctx, t, 0.46, 'lowpass', 720, g * 0.95, 0.9);
      noiseAt(ctx, t + 0.04, 0.28, 'bandpass', 1450, g * 0.45, 1.2);
    },
    ring(idx = 0) {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1318.5];
      const f = notes[idx % notes.length];
      const t = ctx.currentTime;
      toneAt(ctx, t, f, f * 1.02, 0.14, 'triangle', 0.13);
      toneAt(ctx, t + 0.06, f * 1.5, f * 1.5, 0.18, 'sine', 0.12);
    },
    boost() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      toneAt(ctx, t, 280, 980, 0.22, 'sawtooth', 0.11);
      noiseAt(ctx, t, 0.24, 'bandpass', 1800, 0.12, 1.4);
    },
    jump() {
      const ctx = getAudioCtx();
      if (ctx) toneAt(ctx, ctx.currentTime, 220, 560, 0.14, 'square', 0.1);
    },
    spring() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      toneAt(ctx, t, 180, 820, 0.22, 'sine', 0.15);
      toneAt(ctx, t + 0.05, 420, 960, 0.16, 'triangle', 0.11);
    },
    coin() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      toneAt(ctx, t, 987.77, 987.77, 0.07, 'square', 0.1);
      toneAt(ctx, t + 0.065, 1318.51, 1318.51, 0.16, 'square', 0.11);
    },
    stomp() {
      const ctx = getAudioCtx();
      if (ctx) toneAt(ctx, ctx.currentTime, 340, 110, 0.11, 'triangle', 0.14);
    },
    win() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      toneAt(ctx, t, 523.25, 523.25, 0.12, 'triangle', 0.14);
      toneAt(ctx, t + 0.09, 659.25, 659.25, 0.12, 'triangle', 0.14);
      toneAt(ctx, t + 0.18, 783.99, 783.99, 0.14, 'triangle', 0.15);
      toneAt(ctx, t + 0.27, 1046.5, 1046.5, 0.34, 'triangle', 0.17);
    },
    // 6-Track Synth Voices for Lab 10 (precise Web Audio scheduled timestamp)
    synthKick(ctx, t) {
      toneAt(ctx, t, 152, 40, 0.24, 'sine', 0.28);
      toneAt(ctx, t, 90, 36, 0.14, 'triangle', 0.14);
    },
    synthSnare(ctx, t) {
      noiseAt(ctx, t, 0.15, 'highpass', 1400, 0.17, 0.9);
      toneAt(ctx, t, 210, 115, 0.1, 'triangle', 0.15);
    },
    synthHat(ctx, t) {
      noiseAt(ctx, t, 0.055, 'highpass', 7200, 0.1, 1.4);
    },
    synthCowbell(ctx, t, step) {
      // Classic Memphis/Drift Phonk TR-808 cowbell pitched along D minor hook!
      const ratios = [1, 1, 1.189, 1.335, 1.498, 1.335, 1.189, 1, 1, 1.335, 1.498, 1.587, 1.498, 1.335, 1.189, 0.891];
      const mult = ratios[step % ratios.length];
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1050 * mult, t);
      flt.Q.setValueAtTime(2.6, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      [540 * mult, 800 * mult].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.connect(flt);
        osc.start(t);
        osc.stop(t + 0.21);
      });
      flt.connect(g);
      g.connect(ctx.destination);
    },
    synthBass(ctx, t, step) {
      // D minor driving chiptune bassline
      const bassHz = [73.42, 73.42, 87.31, 73.42, 98.0, 98.0, 110.0, 87.31, 58.27, 58.27, 65.41, 73.42, 87.31, 82.41, 73.42, 65.41];
      const f = bassHz[step % bassHz.length];
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(680, t);
      flt.frequency.exponentialRampToValueAtTime(190, t + 0.18);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    },
    synthArp(ctx, t, step) {
      // Sparkling D minor pentatonic arcade arp
      const arpHz = [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 349.23, 261.63, 349.23, 440.0, 587.33, 659.25, 587.33, 523.25, 440.0];
      const f = arpHz[step % arpHz.length];
      toneAt(ctx, t, f, f, 0.16, 'triangle', 0.13);
      toneAt(ctx, t, f * 2, f * 2, 0.09, 'sine', 0.055);
    },
  };

  // --------------------------------------------------------------------------
  // Reusable Particle, Shockwave & Screen-Shake FX Engine
  // --------------------------------------------------------------------------
  function createV2FX() {
    const particles = [];
    const rings = [];
    const popups = [];
    let shake = 0;

    function addShake(amount) {
      shake = Math.min(20, Math.max(shake, amount));
    }

    function burst(x, y, count, colors, opts = {}) {
      const minSpd = opts.minSpeed ?? 55;
      const maxSpd = opts.maxSpeed ?? 260;
      const grav = opts.gravity ?? 280;
      const lifeMin = opts.lifeMin ?? 0.35;
      const lifeMax = opts.lifeMax ?? 0.9;
      const sizeMin = opts.sizeMin ?? 2.5;
      const sizeMax = opts.sizeMax ?? 6.5;
      const angleBase = opts.angleBase ?? 0;
      const spread = opts.spread ?? Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const ang = angleBase + (Math.random() - 0.5) * spread;
        const spd = lerp(minSpd, maxSpd, Math.random());
        const life = lerp(lifeMin, lifeMax, Math.random());
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          g: grav,
          life,
          maxLife: life,
          size: lerp(sizeMin, sizeMax, Math.random()),
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 12,
          shape: opts.shape || 'rect',
        });
      }
      if (particles.length > 420) particles.splice(0, particles.length - 420);
    }

    function confetti(w, h) {
      const pal = ['#f5a524', '#9bd16b', '#38bdf8', '#f06565', '#a78bfa', '#fde047'];
      burst(w * 0.25, h * 0.32, 34, pal, { minSpeed: 90, maxSpeed: 290, gravity: 280, lifeMin: 0.9, lifeMax: 1.7, sizeMin: 4, sizeMax: 8 });
      burst(w * 0.75, h * 0.32, 34, pal, { minSpeed: 90, maxSpeed: 290, gravity: 280, lifeMin: 0.9, lifeMax: 1.7, sizeMin: 4, sizeMax: 8 });
    }

    function ring(x, y, maxR, color = '#f5a524') {
      rings.push({ x, y, r: 8, maxR, color, life: 0.44, maxLife: 0.44 });
    }

    function popup(x, y, text, color = '#f5a524') {
      popups.push({ x, y, text, color, life: 1.25, maxLife: 1.25, vy: -36 });
    }

    function update(dt) {
      if (shake > 0) shake = Math.max(0, shake - dt * 38);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt;
        if (r.life <= 0) { rings.splice(i, 1); continue; }
        r.r = lerp(r.maxR, 8, r.life / r.maxLife);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const m = popups[i];
        m.life -= dt;
        if (m.life <= 0) { popups.splice(i, 1); continue; }
        m.y += m.vy * dt;
      }
    }

    function applyShake(ctx) {
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }
    }

    function draw(ctx) {
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        const a = clamp(r.life / r.maxLife, 0, 1);
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = 3 * a + 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        }
        ctx.restore();
      }
      for (let i = 0; i < popups.length; i++) {
        const m = popups[i];
        const a = clamp(m.life / m.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#070807';
        ctx.fillText(m.text, m.x + 1, m.y + 1);
        ctx.fillStyle = m.color;
        ctx.fillText(m.text, m.x, m.y);
        ctx.restore();
      }
    }

    function clear() {
      particles.length = 0;
      rings.length = 0;
      popups.length = 0;
      shake = 0;
    }

    return { addShake, burst, confetti, ring, popup, update, applyShake, draw, clear };
  }

  // --------------------------------------------------------------------------
  // 4 New Playable Mini-Lab Metadata Definitions + Extra Cinema Ep 13..16
  // --------------------------------------------------------------------------
  const V2_LABS_BASE = [
    {
      id: 'tnt-voxel-arena',
      titleKey: 'lab.tnt-voxel-arena.title',
      shortKey: 'lab.tnt-voxel-arena.short',
      hookKey: 'lab.tnt-voxel-arena.hook',
      badgeKey: 'lab.tnt-voxel-arena.badge',
      goalKey: 'lab.tnt-voxel-arena.goal',
      title: 'TNT Voxel Destruction Arena — 3D Isometric Chain Explosions',
      shortTitle: 'TNT Voxel Arena',
      subtitle: 'Build stone towers, wire up TNT chain reactions, fire cannonballs, mix Water + Lava into Obsidian, and collapse the castle!',
      topic: 'Build Games',
      badge: '3D VOXEL SANDBOX',
      xp: 110,
      accent: 'amber',
      difficulty: 'Sandbox',
      durationLabel: '3 min sandbox',
      winGoal: 'Goal: Reach 75% Collapse OR Build Lava Bridge',
      controlsHint: 'Tap castle to build, drop TNT, shoot cannonballs, or pour Water onto Lava to forge Obsidian!',
      kindlyPrompt: 'How do 3D voxel games like Minecraft render isometric blocks, simulate TNT shockwaves, and compute water+lava obsidian reactions?',
      foremanPrompt: 'Build a multiplayer 3D TNT voxel castle destruction arena in Pure Blood on ce://',
      relatedCinema: '13',
    },
    {
      id: 'fpv-drone-race',
      titleKey: 'lab.fpv-drone-race.title',
      shortKey: 'lab.fpv-drone-race.short',
      hookKey: 'lab.fpv-drone-race.hook',
      badgeKey: 'lab.fpv-drone-race.badge',
      goalKey: 'lab.fpv-drone-race.goal',
      title: 'FPV Quadcopter Ring Race — 60 FPS Flight Physics',
      shortTitle: 'FPV Drone Race',
      subtitle: 'Fly an acrobatic FPV drone through 8 neon rings and turbo boost gates — race your own personal best ghost!',
      topic: 'Robotics & Electronics',
      badge: 'FPV FLIGHT SIM',
      xp: 115,
      accent: 'cobalt',
      difficulty: 'Arcade Sim',
      durationLabel: '2 min race',
      winGoal: 'Goal: Clear All 8 Neon Rings',
      controlsHint: 'WASD / Arrows / Space OR touch-drag anywhere on canvas to fly!',
      kindlyPrompt: 'How do real FPV racing quadcopters balance thrust, tilt angle, air drag, and PID flight controllers at 100+ km/h?',
      foremanPrompt: 'Design an open-source COTS FPV drone frame + flight trainer on ce://',
      relatedCinema: '14',
    },
    {
      id: 'game-maker-studio',
      titleKey: 'lab.game-maker-studio.title',
      shortKey: 'lab.game-maker-studio.short',
      hookKey: 'lab.game-maker-studio.hook',
      badgeKey: 'lab.game-maker-studio.badge',
      goalKey: 'lab.game-maker-studio.goal',
      title: 'Instant Platformer Game Maker — Paint & Play in <100ms',
      shortTitle: 'Game Maker Studio',
      subtitle: 'Paint ground, lava, bounce springs, coins, and patrol bots — hit PLAY instantly and share your Remix Seed!',
      topic: 'Build Games',
      badge: 'GAME MAKER',
      xp: 125,
      accent: 'live',
      difficulty: 'Creator',
      durationLabel: '5 min creator',
      winGoal: 'Goal: Beat Your Custom Level (Reach 🚩 Flag)',
      controlsHint: 'Click/drag tiles to paint · Toggle ▶ PLAY MY GAME · Copy Remix Seed!',
      kindlyPrompt: 'How do platformer game engines make jumping feel super responsive (coyote time, jump buffering) and compress custom levels into short share codes?',
      foremanPrompt: 'Launch a community platformer level-sharing arcade on ce://trana',
      relatedCinema: '15',
    },
    {
      id: 'synth-beat-lab',
      titleKey: 'lab.synth-beat-lab.title',
      shortKey: 'lab.synth-beat-lab.short',
      hookKey: 'lab.synth-beat-lab.hook',
      badgeKey: 'lab.synth-beat-lab.badge',
      goalKey: 'lab.synth-beat-lab.goal',
      title: 'Game Music & Phonk Beat Sequencer — Live Web Audio Synth',
      shortTitle: 'Synth Beat Lab',
      subtitle: 'Craft 16-step Boss Battle, Minecraft Chill, and Cyber Phonk beats with 808 kicks & cowbells — export your Beat Seed!',
      topic: 'Build Games',
      badge: 'WEB AUDIO SYNTH',
      xp: 100,
      accent: 'violet',
      difficulty: 'Music Lab',
      durationLabel: '3 min studio',
      winGoal: 'Goal: Edit 3+ Steps & Drop a Full Bar (or Export Seed)',
      controlsHint: 'Tap pads to program 16 steps · Try Cyber Phonk / Boss Battle presets · Export Beat Seed!',
      kindlyPrompt: 'How do synthesizers generate 808 bass kicks, TR-808 Phonk cowbells, and chiptune arpeggios purely from math oscillators?',
      foremanPrompt: 'Build a collaborative live synth & game soundtrack studio on ce://',
      relatedCinema: '16',
    },
  ];

  // Extra 3D Cinema Catalog for Episodes 13..16 (merges seamlessly into TranaLabs.cinemaCatalog())
  const CINEMA_CATALOG_EXTRA = [
    {
      code: '13',
      media_id: 'cinema-13',
      title: 'Inside a Minecraft World Made of 1 Billion Real Physics Voxels',
      title_sv: 'Inuti en Minecraft-Värld av 1 Miljard Riktiga Fysik-Voxlar',
      hook: 'What happens when every single block actually obeys gravity, structural stress, and chain-reaction TNT shockwaves?',
      hook_sv: 'Vad händer när varenda block faktiskt lyder gravitation, bärighet och kedjereaktioner från TNT-tryckvågor?',
      description: 'Interactive 3D cinema episode 13 — real voxel structural collapse, TNT chain shockwaves, water-lava obsidian physics, and Pure Blood rendering.',
      description_sv: 'Interaktiv 3D-bio avsnitt 13 — verkliga voxelras, TNT-tryckvågor, vatten+lava till obsidian och fysikmotorer i Pure Blood.',
      duration_s: 880,
      xp: 120,
      sv_dub_available: true,
      src: './cinema/13/Live.html',
      poster: './cinema/13/13.jpg',
      chapters: [
        { start_s: 0, title: '1. The First Falling Block' },
        { start_s: 265, title: '2. Why Bridges Collapse in Real Physics' },
        { start_s: 540, title: '3. Chain-Reaction Shockwaves at 60 FPS' },
      ],
    },
    {
      code: '14',
      media_id: 'cinema-14',
      title: 'How a 14-Year-Old Built a Drone Swarm & Micro-Factory From Spare Parts',
      title_sv: 'Hur en 14-Åring Byggde en Drönarsvärm & Mikrofabrik av Reservdelar',
      hook: 'From $2 salvaged power-tool cells to an autonomous racing quadcopter fleet — see how real hardware builders skip the hype!',
      hook_sv: 'Från billiga skrotbatterier till en egen racingdrönarflotta — se hur riktiga uppfinnare bygger på riktigt!',
      description: 'Interactive 3D cinema episode 14 — COTS batteries, brushless ESCs, FPV flight physics, and turning a bedroom desk into a real micro-factory.',
      description_sv: 'Interaktiv 3D-bio avsnitt 14 — standardbatterier, borstlösa motorer, FPV-flygfysik och hur ett skrivbord blir en riktig mikrofabrik.',
      duration_s: 910,
      xp: 120,
      sv_dub_available: true,
      src: './cinema/14/Live.html',
      poster: './cinema/14/14.jpg',
      chapters: [
        { start_s: 0, title: '1. Crack Open a $2 Battery Pack' },
        { start_s: 310, title: '2. PID Loops & FPV Acrobatics' },
        { start_s: 640, title: '3. Flying 100 Drones Together' },
      ],
    },
    {
      code: '15',
      media_id: 'cinema-15',
      title: 'How 100 Lines of Code Create an Infinite Living Planet',
      title_sv: 'Hur 100 Rader Kod Skapar en Oändlig Levande Planet',
      hook: 'Watch procedural noise, hydraulic river carving, and 60 FPS LOD chunks grow an entire playable world from one tiny seed!',
      hook_sv: 'Se hur procedur-brus, floder och 60 FPS-block växer till en hel spelbar planet ur en enda liten kodnyckel!',
      description: 'Interactive 3D cinema episode 15 — tectonic noise, carved canyons, Vitruvian cities, and deterministic remix seeds.',
      description_sv: 'Interaktiv 3D-bio avsnitt 15 — tektoniskt brus, utgrävda flodraviner, Vitruvian-städer och delbara kodnycklar.',
      duration_s: 945,
      xp: 120,
      sv_dub_available: true,
      src: './cinema/15/Live.html',
      poster: './cinema/15/15.jpg',
      chapters: [
        { start_s: 0, title: '1. One Number, Infinite Mountains' },
        { start_s: 325, title: '2. Carving Rivers With Hydraulic Erosion' },
        { start_s: 670, title: '3. Streaming Cities at 60 FPS' },
      ],
    },
    {
      code: '16',
      media_id: 'cinema-16',
      title: 'What If Every Kid on Earth Could Launch a Real Company in One Weekend?',
      title_sv: 'Tänk om Varje Ungdom på Jorden Kunde Starta Företag på En Helg?',
      hook: 'Zero middlemen, open blueprints, local 3D printers, and global mesh markets — tour the creator economy of 2030!',
      hook_sv: 'Inga mellanhänder, öppna ritningar, lokala 3D-skrivare och globala marknader — häng med till 2030 års skaparekonomi!',
      description: 'Interactive 3D cinema episode 16 — from a Friday sketch to a shipped game, hardware kit, or soundtrack on ce-net by Sunday night.',
      description_sv: 'Interaktiv 3D-bio avsnitt 16 — från en skiss på fredagen till ett färdigt spel, byggkit eller beat på ce-net innan söndag kväll.',
      duration_s: 895,
      xp: 125,
      sv_dub_available: true,
      src: './cinema/16/Live.html',
      poster: './cinema/16/16.jpg',
      chapters: [
        { start_s: 0, title: '1. Friday Night Prototype' },
        { start_s: 295, title: '2. First 10 Real Customers' },
        { start_s: 615, title: '3. Open Blueprints & Global Mesh' },
      ],
    },
  ];

  function localizedLabMeta(base) {
    return {
      ...base,
      title: tr(base.titleKey, base.title),
      shortTitle: tr(base.shortKey, base.shortTitle),
      subtitle: tr(base.hookKey, base.subtitle),
      badge: tr(base.badgeKey, base.badge),
      winGoal: tr(base.goalKey, base.winGoal),
    };
  }

  function localizedCinemaExtra(ep) {
    const sv = currentLang() === 'sv';
    return {
      ...ep,
      title: sv ? ep.title_sv : ep.title,
      hook: sv ? ep.hook_sv : ep.hook,
      description: sv ? ep.description_sv : ep.description,
    };
  }

  // --------------------------------------------------------------------------
  // Shared V2 Lab Runtime Shell (HiDPI Canvas + Auto-Pause + Live Bilingual Sync)
  // --------------------------------------------------------------------------
  function createV2Runtime(containerEl, baseMeta, callbacks) {
    const cleanups = [];
    const fx = createV2FX();
    const meta = localizedLabMeta(baseMeta);

    containerEl.innerHTML = `
      <div class="tlab-shell tlab-v2-shell" data-lab-id="${esc(meta.id)}" tabindex="0">
        <div class="tlab-head">
          <div class="tlab-title-group">
            <div class="tlab-eyebrow-row">
              <span class="tlab-badge" data-role="badge-pill">${esc(meta.badge)}</span>
              <span class="tlab-badge tlab-badge-live">+${meta.xp} XP</span>
              <span class="tlab-badge tlab-badge-muted" data-role="fps-pill">60 FPS</span>
            </div>
            <h3 class="tlab-title" data-role="title-el">${esc(meta.title)}</h3>
          </div>
          <div class="tlab-head-actions">
            <button type="button" class="tlab-icon-btn" data-role="mute-btn">${isAudioMuted() ? '🔇 ' + esc(tr('btn.sfx_muted', 'Muted')) : '🔊 ' + esc(tr('btn.sfx_on', 'SFX'))}</button>
            <button type="button" class="tlab-icon-btn" data-role="reset-btn">↺ ${esc(tr('btn.reset', 'Reset'))}</button>
            <button type="button" class="tlab-icon-btn tlab-btn-kindly" data-role="kindly-btn">✨ ${esc(tr('btn.ask_kindly', 'Ask Kindly'))}</button>
          </div>
        </div>
        <div class="tlab-win-banner" data-role="win-banner">
          <div class="tlab-win-text">
            <span class="tlab-xp-chip" data-role="win-xp">+${meta.xp} XP</span>
            <span data-role="win-msg">${esc(tr('hud.challenge_complete', 'Challenge Complete!'))}</span>
          </div>
          <span class="tlab-badge tlab-badge-live" data-role="mastered-pill">${esc(tr('hud.mastered', 'MASTERED ✓'))}</span>
        </div>
        <div class="tlab-stage tlab-v2-stage-bleed" data-role="stage">
          <canvas class="tlab-canvas" data-role="canvas"></canvas>
          <div class="tlab-stage-hud">
            <div class="tlab-hud-box" data-role="hud-left"></div>
            <div class="tlab-hud-mission" data-role="hud-mission">${esc(meta.winGoal)}</div>
          </div>
          <div class="tlab-pause-chip" data-role="pause-chip" hidden>${esc(tr('hud.paused', 'PAUSED'))}</div>
        </div>
        <div class="tlab-controls" data-role="controls"></div>
      </div>
    `;

    const shell = containerEl.querySelector('.tlab-shell');
    const stage = shell.querySelector('[data-role="stage"]');
    const canvas = shell.querySelector('[data-role="canvas"]');
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    const badgePill = shell.querySelector('[data-role="badge-pill"]');
    const titleEl = shell.querySelector('[data-role="title-el"]');
    const masteredPill = shell.querySelector('[data-role="mastered-pill"]');
    const hudLeft = shell.querySelector('[data-role="hud-left"]');
    const hudMission = shell.querySelector('[data-role="hud-mission"]');
    const pauseChip = shell.querySelector('[data-role="pause-chip"]');
    const fpsPill = shell.querySelector('[data-role="fps-pill"]');
    const winBanner = shell.querySelector('[data-role="win-banner"]');
    const winMsgEl = shell.querySelector('[data-role="win-msg"]');
    const winXpEl = shell.querySelector('[data-role="win-xp"]');
    const controlsEl = shell.querySelector('[data-role="controls"]');
    const muteBtn = shell.querySelector('[data-role="mute-btn"]');
    const resetBtn = shell.querySelector('[data-role="reset-btn"]');
    const kindlyBtn = shell.querySelector('[data-role="kindly-btn"]');

    let width = 640;
    let height = 340;
    let dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    let visible = true;
    let manualPaused = false;
    let destroyed = false;
    let solved = false;
    let rafId = 0;
    let lastTs = 0;
    let fpsAcc = 0;
    let fpsFrames = 0;
    let onFrameCb = null;
    let onResizeCb = null;
    let onResetCb = null;
    let onLangChangeCb = null;

    function refreshShellStrings() {
      const m = localizedLabMeta(baseMeta);
      badgePill.textContent = m.badge;
      titleEl.textContent = m.title;
      muteBtn.textContent = isAudioMuted() ? `🔇 ${tr('btn.sfx_muted', 'Muted')}` : `🔊 ${tr('btn.sfx_on', 'SFX')}`;
      resetBtn.textContent = `↺ ${tr('btn.reset', 'Reset')}`;
      kindlyBtn.textContent = `✨ ${tr('btn.ask_kindly', 'Ask Kindly')}`;
      masteredPill.textContent = tr('hud.mastered', 'MASTERED ✓');
      pauseChip.textContent = tr('hud.paused', 'PAUSED');
      if (!solved) hudMission.textContent = m.winGoal;
      safeCall(onLangChangeCb, currentLang());
    }

    const langHandler = () => refreshShellStrings();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('trana:langchange', langHandler);
      cleanups.push(() => window.removeEventListener('trana:langchange', langHandler));
    }

    muteBtn.addEventListener('click', () => {
      const next = !isAudioMuted();
      setAudioMuted(next);
      muteBtn.textContent = next ? `🔇 ${tr('btn.sfx_muted', 'Muted')}` : `🔊 ${tr('btn.sfx_on', 'SFX')}`;
      if (!next) SFX2.tap();
    });

    kindlyBtn.addEventListener('click', () => {
      SFX2.tap();
      const m = localizedLabMeta(baseMeta);
      const payload = {
        labId: m.id,
        topic: m.topic,
        title: m.title,
        question: m.kindlyPrompt,
      };
      if (typeof callbacks.onAskKindly === 'function') {
        if (callbacks.onAskKindly.length >= 2) {
          safeCall(callbacks.onAskKindly, m.topic, m.kindlyPrompt, payload);
        } else {
          safeCall(callbacks.onAskKindly, payload);
        }
      }
    });

    resetBtn.addEventListener('click', () => {
      SFX2.tap();
      fx.clear();
      safeCall(onResetCb);
    });

    function resize() {
      const rect = stage.getBoundingClientRect ? stage.getBoundingClientRect() : { width: 640, height: 340 };
      const nextW = Math.max(260, Math.round(rect.width || 640));
      const nextH = Math.max(240, Math.round(rect.height || 340));
      dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      if (canvas.width !== Math.round(nextW * dpr) || canvas.height !== Math.round(nextH * dpr)) {
        width = nextW;
        height = nextH;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        safeCall(onResizeCb, width, height);
      }
    }

    resize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => resize());
      ro.observe(stage);
      cleanups.push(() => ro.disconnect());
    } else if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', resize);
      cleanups.push(() => window.removeEventListener('resize', resize));
    }

    function shouldRun() {
      const docHidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
      const connected = containerEl.isConnected !== undefined ? containerEl.isConnected : true;
      return !destroyed && !manualPaused && visible && !docHidden && connected;
    }

    function kickLoop() {
      if (rafId || !shouldRun() || typeof requestAnimationFrame !== 'function') return;
      pauseChip.hidden = true;
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!destroyed) {
        pauseChip.hidden = false;
        fpsPill.textContent = tr('hud.idle', 'IDLE');
      }
    }

    function tick(ts) {
      rafId = 0;
      if (!shouldRun()) {
        stopLoop();
        return;
      }
      if (!lastTs) lastTs = ts;
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = clamp(rawDt, 0.001, 0.033);

      fpsAcc += rawDt;
      fpsFrames++;
      if (fpsAcc >= 0.55) {
        const fps = Math.min(120, Math.round(fpsFrames / fpsAcc));
        fpsPill.textContent = `${fps} FPS`;
        fpsAcc = 0;
        fpsFrames = 0;
      }

      fx.update(dt);
      if (ctx) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fx.applyShake(ctx);
        if (onFrameCb) onFrameCb(ctx, width, height, dt, ts / 1000);
        fx.draw(ctx);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          visible = Boolean(entry && entry.isIntersecting);
          if (visible) kickLoop();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      io.observe(shell);
      cleanups.push(() => io.disconnect());
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onVis = () => {
        if (document.hidden) stopLoop();
        else kickLoop();
      };
      document.addEventListener('visibilitychange', onVis);
      cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
    }

    function markSolved(xp, message) {
      if (solved) return;
      solved = true;
      shell.classList.add('tlab-solved');
      winXpEl.textContent = `+${xp} XP`;
      winMsgEl.textContent = message;
      winBanner.classList.add('show');
      hudMission.classList.add('done');
      hudMission.textContent = `✓ ${message}`;
      fx.confetti(width, height);
      fx.popup(width * 0.5, height * 0.34, `+${xp} XP!`, '#9bd16b');
      SFX2.win();
      safeCall(callbacks.onSolve, xp, message);
    }

    function getCanvasPoint(ev) {
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width, height };
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : (ev.changedTouches && ev.changedTouches[0] ? ev.changedTouches[0] : ev);
      return {
        x: ((pt.clientX - rect.left) / Math.max(1, rect.width)) * width,
        y: ((pt.clientY - rect.top) / Math.max(1, rect.height)) * height,
      };
    }

    function addCleanup(fn) {
      cleanups.push(fn);
    }

    function unmount() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      while (cleanups.length) {
        const fn = cleanups.pop();
        safeCall(fn);
      }
      if (v2MountedHandles.get(containerEl) === handle) {
        v2MountedHandles.delete(containerEl);
      }
    }

    const handle = {
      labId: baseMeta.id,
      unmount,
      pause() { manualPaused = true; stopLoop(); },
      resume() { manualPaused = false; kickLoop(); },
      reset() { fx.clear(); safeCall(onResetCb); },
      isSolved() { return solved; },
      refreshLang: refreshShellStrings,
    };

    return {
      shell,
      stage,
      canvas,
      ctx,
      controlsEl,
      fx,
      handle,
      callbacks,
      get width() { return width; },
      get height() { return height; },
      get solved() { return solved; },
      setHudLeft(text) { hudLeft.textContent = text; },
      setMission(text) { if (!solved) hudMission.textContent = text; },
      markSolved,
      getCanvasPoint,
      addCleanup,
      onFrame(fn) { onFrameCb = fn; },
      onResize(fn) { onResizeCb = fn; },
      onReset(fn) { onResetCb = fn; },
      onLangChange(fn) { onLangChangeCb = fn; },
      start() { kickLoop(); },
    };
  }

  // ==========================================================================
  // LAB 7: tnt-voxel-arena — 3D Isometric Destructible Voxel World + TNT Chains
  // ==========================================================================
  function initTntVoxelArena(rt) {
    const NX = 12;
    const NY = 12;
    const NZ = 8;
    const VOX = {
      AIR: 0,
      STONE: 1,
      TIMBER: 2,
      TNT: 3,
      WATER: 4,
      LAVA: 5,
      OBSIDIAN: 6,
      GOLD: 7,
    };

    const COLORS = {
      1: { top: '#9aa5ad', left: '#6d7780', right: '#4f575f' }, // Stone
      2: { top: '#c49257', left: '#9a6b39', right: '#704b25' }, // Timber
      3: { top: '#ef4444', left: '#dc2626', right: '#991b1b' }, // TNT
      4: { top: '#38bdf8', left: '#0284c7', right: '#0369a1' }, // Water
      5: { top: '#fb923c', left: '#ea580c', right: '#c2410c' }, // Lava
      6: { top: '#581c87', left: '#3b0764', right: '#24043e' }, // Obsidian
      7: { top: '#fde047', left: '#eab308', right: '#a16207' }, // Gold
    };

    let grid = new Uint8Array(NX * NY * NZ);
    let initialCastleCount = 0;
    let obsidianCount = 0;
    let activeTool = 'tnt'; // 'block' | 'tnt' | 'cannon' | 'fluid'
    let fluidType = VOX.WATER;
    let buildBlockCycle = 0;
    const buildPalette = [VOX.STONE, VOX.TIMBER, VOX.GOLD];

    const armedTnt = []; // { x, y, z, timer }
    const debris = [];   // 3D tumbling flying voxel cubes
    const cannonballs = [];
    let chainCount = 0;
    let fluidTickAcc = 0;
    let hitBoxes = [];   // rendered top-to-bottom click hitboxes

    function idx(x, y, z) {
      return x + y * NX + z * NX * NY;
    }

    function inBounds(x, y, z) {
      return x >= 0 && x < NX && y >= 0 && y < NY && z >= 0 && z < NZ;
    }

    function getV(x, y, z) {
      return inBounds(x, y, z) ? grid[idx(x, y, z)] : VOX.AIR;
    }

    function setV(x, y, z, v) {
      if (inBounds(x, y, z)) grid[idx(x, y, z)] = v;
    }

    function isoMetrics(w, h) {
      const tileW = clamp(Math.min(w / (NX + NY + 2), h / 13.5), 11, 22);
      const tileH = tileW * 0.52;
      const cubeH = tileW * 0.86;
      const originX = w * 0.5;
      const originY = h * 0.25;
      return { tileW, tileH, cubeH, originX, originY };
    }

    function project(x, y, z, m) {
      return {
        sx: m.originX + (x - y) * m.tileW,
        sy: m.originY + (x + y) * m.tileH - z * m.cubeH,
      };
    }

    function buildCastleWorld() {
      grid.fill(VOX.AIR);
      armedTnt.length = 0;
      debris.length = 0;
      cannonballs.length = 0;
      chainCount = 0;
      obsidianCount = 0;

      // Ground stone pad under castle (y=1..6) and far shore (y=10..11)
      for (let x = 1; x <= 10; x++) {
        for (let y = 1; y <= 6; y++) setV(x, y, 0, VOX.STONE);
        setV(x, 7, 0, VOX.STONE);
        setV(x, 10, 0, VOX.STONE);
        setV(x, 11, 0, VOX.STONE);
        // Lava moat at y=8..9
        setV(x, 8, 0, VOX.LAVA);
        setV(x, 9, 0, VOX.LAVA);
      }

      // Stone Castle Keep (x=3..8, y=2..5, z=1..3)
      for (let z = 1; z <= 3; z++) {
        for (let x = 3; x <= 8; x++) {
          for (let y = 2; y <= 5; y++) {
            const isEdge = x === 3 || x === 8 || y === 2 || y === 5;
            const isDoor = z <= 2 && y === 5 && (x === 5 || x === 6);
            if (isEdge && !isDoor) setV(x, y, z, VOX.STONE);
          }
        }
      }
      // Corner watchtowers + battlements + golden crown
      const corners = [[3, 2], [8, 2], [3, 5], [8, 5]];
      for (let i = 0; i < corners.length; i++) {
        const [cx, cy] = corners[i];
        setV(cx, cy, 4, VOX.STONE);
        setV(cx, cy, 5, VOX.GOLD);
      }
      // Timber roof beams
      for (let x = 4; x <= 7; x++) {
        for (let y = 3; y <= 4; y++) {
          setV(x, y, 3, VOX.TIMBER);
        }
      }
      // Bridge abutments approaching lava moat
      setV(5, 7, 1, VOX.TIMBER);
      setV(6, 7, 1, VOX.TIMBER);
      setV(5, 10, 1, VOX.TIMBER);
      setV(6, 10, 1, VOX.TIMBER);

      // Pre-placed TNT crates for instant chain reaction!
      setV(4, 3, 1, VOX.TNT);
      setV(7, 3, 1, VOX.TNT);
      setV(5, 4, 1, VOX.TNT);
      setV(6, 4, 2, VOX.TNT);
      setV(5, 2, 2, VOX.TNT);

      initialCastleCount = countStructureBlocks();
    }

    function countStructureBlocks() {
      let c = 0;
      for (let z = 1; z < NZ; z++) {
        for (let y = 0; y < NY; y++) {
          for (let x = 0; x < NX; x++) {
            const v = getV(x, y, z);
            if (v === VOX.STONE || v === VOX.TIMBER || v === VOX.GOLD || v === VOX.TNT) c++;
          }
        }
      }
      return c;
    }

    function countArmedAndPlacedTnt() {
      let c = 0;
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] === VOX.TNT) c++;
      }
      return c;
    }

    function hasLavaBridge() {
      const solid = (v) => v === VOX.STONE || v === VOX.TIMBER || v === VOX.OBSIDIAN || v === VOX.GOLD;
      for (let x = 1; x <= 10; x++) {
        const across8 = solid(getV(x, 8, 1)) || getV(x, 8, 0) === VOX.OBSIDIAN;
        const across9 = solid(getV(x, 9, 1)) || getV(x, 9, 0) === VOX.OBSIDIAN;
        if (across8 && across9) {
          // Require width >= 2 columns OR full safe bridge blocks spanning y=7..10
          const nextX = x + 1 <= 10 && (solid(getV(x + 1, 8, 1)) || getV(x + 1, 8, 0) === VOX.OBSIDIAN) &&
            (solid(getV(x + 1, 9, 1)) || getV(x + 1, 9, 0) === VOX.OBSIDIAN);
          if (nextX || (solid(getV(x, 7, 1)) && solid(getV(x, 10, 1)))) return true;
        }
      }
      return false;
    }

    function collapsePct() {
      if (initialCastleCount <= 0) return 0;
      const now = countStructureBlocks();
      return clamp(Math.round(((initialCastleCount - now) / initialCastleCount) * 100), 0, 100);
    }

    function spawnDebris(x, y, z, vtype, power = 1) {
      const col = COLORS[vtype] || COLORS[1];
      const ang = Math.random() * Math.PI * 2;
      const spd = lerp(3.2, 8.6, Math.random()) * power;
      debris.push({
        x,
        y,
        z: z + 0.25,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: lerp(4.8, 11.2, Math.random()) * power,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 14,
        col,
        life: lerp(1.1, 2.2, Math.random()),
        maxLife: 2.2,
      });
      if (debris.length > 160) debris.splice(0, debris.length - 160);
    }

    function queueTnt(x, y, z, delay = 0.08) {
      if (getV(x, y, z) !== VOX.TNT) return;
      if (armedTnt.some((a) => a.x === x && a.y === y && a.z === z)) return;
      armedTnt.push({ x, y, z, timer: delay });
    }

    function detonateAt(cx, cy, cz, radius = 2.65) {
      const m = isoMetrics(rt.width, rt.height);
      const sp = project(cx, cy, cz, m);
      chainCount++;
      SFX2.boom(clamp(0.85 + chainCount * 0.12, 0.9, 1.8));
      rt.fx.addShake(clamp(9 + chainCount * 2, 10, 18));
      rt.fx.ring(sp.sx, sp.sy, m.tileW * 4.5, '#f5a524');
      rt.fx.ring(sp.sx, sp.sy, m.tileW * 2.8, '#ef4444');
      rt.fx.burst(sp.sx, sp.sy, 30, ['#ffffff', '#fde047', '#fb923c', '#ef4444', '#6b7280'], {
        minSpeed: 70,
        maxSpeed: 290,
        gravity: 230,
        lifeMin: 0.35,
        lifeMax: 0.85,
        sizeMin: 3,
        sizeMax: 8,
        shape: 'circle',
      });
      rt.fx.popup(sp.sx, sp.sy - 18, chainCount > 1 ? `💥 CHAIN x${chainCount}!` : '💥 BOOM!', '#fde047');

      const rCeil = Math.ceil(radius + 1);
      for (let dz = -rCeil; dz <= rCeil; dz++) {
        for (let dy = -rCeil; dy <= rCeil; dy++) {
          for (let dx = -rCeil; dx <= rCeil; dx++) {
            const tx = cx + dx;
            const ty = cy + dy;
            const tz = cz + dz;
            if (!inBounds(tx, ty, tz)) continue;
            const dist = Math.hypot(dx, dy, dz);
            const v = getV(tx, ty, tz);
            if (v === VOX.AIR) continue;
            if (v === VOX.TNT && (dx !== 0 || dy !== 0 || dz !== 0) && dist <= radius + 1.15) {
              queueTnt(tx, ty, tz, 0.13 + dist * 0.04);
              continue;
            }
            if (dist <= radius && !(tz === 0 && v === VOX.LAVA)) {
              if (v === VOX.OBSIDIAN && dist > 1.2) continue; // Obsidian resists blast!
              setV(tx, ty, tz, VOX.AIR);
              spawnDebris(tx, ty, tz, v, 1.15);
            }
          }
        }
      }
      checkArenaWin();
    }

    function triggerAllTnt() {
      chainCount = 0;
      const found = [];
      for (let z = 0; z < NZ; z++) {
        for (let y = 0; y < NY; y++) {
          for (let x = 0; x < NX; x++) {
            if (getV(x, y, z) === VOX.TNT) found.push({ x, y, z });
          }
        }
      }
      if (!found.length) {
        // Drop an emergency cluster of 3 TNT right onto the castle so button ALWAYS explodes!
        const spots = [[5, 3, 2], [6, 4, 2], [4, 4, 2]];
        spots.forEach(([x, y, z]) => {
          setV(x, y, z, VOX.TNT);
          found.push({ x, y, z });
        });
      }
      found.forEach((p, i) => queueTnt(p.x, p.y, p.z, 0.05 + i * 0.11));
    }

    function fireCannonAt(tx, ty, tz) {
      SFX2.cannon();
      rt.fx.addShake(5);
      cannonballs.push({
        sx: -1,
        sy: 11,
        sz: 6.5,
        tx,
        ty,
        tz,
        t: 0,
        dur: 0.42,
      });
    }

    function checkFluidReactions() {
      const m = isoMetrics(rt.width, rt.height);
      const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1]];
      let changed = false;

      // Water falls down & reacts with lava -> obsidian!
      for (let z = 0; z < NZ; z++) {
        for (let y = 0; y < NY; y++) {
          for (let x = 0; x < NX; x++) {
            const v = getV(x, y, z);
            if (v !== VOX.WATER && v !== VOX.LAVA) continue;
            if (z > 0 && getV(x, y, z - 1) === VOX.AIR) {
              setV(x, y, z, VOX.AIR);
              setV(x, y, z - 1, v);
              changed = true;
              continue;
            }
            if (v === VOX.WATER) {
              for (let d = 0; d < dirs.length; d++) {
                const nx = x + dirs[d][0];
                const ny = y + dirs[d][1];
                const nz = z + dirs[d][2];
                if (getV(nx, ny, nz) === VOX.LAVA) {
                  setV(nx, ny, nz, VOX.OBSIDIAN);
                  obsidianCount++;
                  SFX2.hiss();
                  const sp = project(nx, ny, nz, m);
                  rt.fx.burst(sp.sx, sp.sy, 12, ['#ffffff', '#e2e8f0', '#c084fc'], {
                    minSpeed: 20, maxSpeed: 85, gravity: -60, lifeMin: 0.35, lifeMax: 0.75, shape: 'circle',
                  });
                  rt.fx.popup(sp.sx, sp.sy - 14, 'OBSIDIAN!', '#c084fc');
                  changed = true;
                }
              }
            }
          }
        }
      }
      if (changed) checkArenaWin();
    }

    function checkArenaWin() {
      const pct = collapsePct();
      if (pct >= 75 && !rt.solved) {
        rt.markSolved(110, tr('lab.tnt-voxel-arena.win_collapse', 'Castle Demolished ({pct}% Collapse)!', { pct }));
      } else if (hasLavaBridge() && !rt.solved) {
        rt.markSolved(110, tr('lab.tnt-voxel-arena.win_bridge', 'Lava Moat Bridge Built!'));
      }
    }

    function renderControls() {
      rt.controlsEl.innerHTML = `
        <div class="tlab-tnt-toolbar">
          <button type="button" class="tlab-tnt-tool ${activeTool === 'block' ? 'active' : ''}" data-tnt-tool="block">${esc(tr('lab.tnt-voxel-arena.tool_block', '🧱 Place Block'))}</button>
          <button type="button" class="tlab-tnt-tool ${activeTool === 'tnt' ? 'active' : ''}" data-tnt-tool="tnt">${esc(tr('lab.tnt-voxel-arena.tool_tnt', '💣 Place TNT'))}</button>
          <button type="button" class="tlab-tnt-tool tlab-tnt-detonate" data-tnt-act="detonate">${esc(tr('lab.tnt-voxel-arena.tool_detonate', '🔥 Detonate Chain!'))}</button>
          <button type="button" class="tlab-tnt-tool ${activeTool === 'cannon' ? 'active' : ''}" data-tnt-tool="cannon">${esc(tr('lab.tnt-voxel-arena.tool_cannon', '💥 Cannon Shot'))}</button>
          <button type="button" class="tlab-tnt-tool ${activeTool === 'fluid' ? 'active' : ''}" data-tnt-tool="fluid">${esc(tr('lab.tnt-voxel-arena.tool_fluid', '🌊 Water/Lava'))}</button>
          <button type="button" class="tlab-tnt-tool" data-tnt-act="toggle-fluid">${fluidType === VOX.WATER ? esc(tr('lab.tnt-voxel-arena.fluid_water', '💧 Water')) : esc(tr('lab.tnt-voxel-arena.fluid_lava', '🌋 Lava'))}</button>
          <button type="button" class="tlab-tnt-tool" data-tnt-act="rebuild">${esc(tr('lab.tnt-voxel-arena.rebuild', '🏰 Rebuild Castle'))}</button>
        </div>
        <div class="tlab-meter-row">
          <span class="tlab-meter-label" data-role="collapse-label">${esc(tr('lab.tnt-voxel-arena.hud_collapse', 'COLLAPSE'))}: ${collapsePct()}% / 75%</span>
          <div class="tlab-meter-track"><div class="tlab-meter-fill" data-role="collapse-fill" style="width:${collapsePct()}%"></div></div>
        </div>
        <div class="tlab-formula-bar" data-role="hint-bar">${esc(tr('lab.tnt-voxel-arena.hint', 'Tap castle to build, drop TNT, shoot cannonballs, or pour Water onto Lava to forge Obsidian!'))}</div>
      `;
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const toolBtn = ev.target.closest('[data-tnt-tool]');
      if (toolBtn) {
        SFX2.tap();
        activeTool = toolBtn.dataset.tntTool;
        if (activeTool === 'block') buildBlockCycle = (buildBlockCycle + 1) % buildPalette.length;
        renderControls();
        return;
      }
      const actBtn = ev.target.closest('[data-tnt-act]');
      if (!actBtn) return;
      const act = actBtn.dataset.tntAct;
      if (act === 'detonate') {
        triggerAllTnt();
      } else if (act === 'toggle-fluid') {
        SFX2.tap();
        fluidType = fluidType === VOX.WATER ? VOX.LAVA : VOX.WATER;
        activeTool = 'fluid';
        renderControls();
      } else if (act === 'rebuild') {
        SFX2.tap();
        buildCastleWorld();
        renderControls();
      }
    });

    function handleCanvasTap(ev) {
      const pt = rt.getCanvasPoint(ev);
      // Hit test rendered cubes front-to-back (reverse painter order)
      let picked = null;
      for (let i = hitBoxes.length - 1; i >= 0; i--) {
        const hb = hitBoxes[i];
        if (Math.abs(pt.x - hb.sx) <= hb.rx && Math.abs(pt.y - hb.sy) <= hb.ry) {
          picked = hb;
          break;
        }
      }
      if (!picked) {
        // Project onto z=0 plane fallback
        const m = isoMetrics(rt.width, rt.height);
        const dx = (pt.x - m.originX) / m.tileW;
        const dy = (pt.y - m.originY) / m.tileH;
        const gx = clamp(Math.round((dx + dy) * 0.5), 1, NX - 2);
        const gy = clamp(Math.round((dy - dx) * 0.5), 1, NY - 2);
        picked = { x: gx, y: gy, z: 0, emptyFloor: true };
      }

      if (activeTool === 'cannon') {
        fireCannonAt(picked.x, picked.y, picked.z);
        return;
      }

      // Find topmost open slot above picked column
      let placeZ = picked.emptyFloor ? 1 : picked.z + 1;
      while (placeZ < NZ && getV(picked.x, picked.y, placeZ) !== VOX.AIR) placeZ++;
      if (placeZ >= NZ) placeZ = NZ - 1;

      if (activeTool === 'block') {
        setV(picked.x, picked.y, placeZ, buildPalette[buildBlockCycle]);
        SFX2.place();
        checkArenaWin();
      } else if (activeTool === 'tnt') {
        setV(picked.x, picked.y, placeZ, VOX.TNT);
        SFX2.place();
        const m = isoMetrics(rt.width, rt.height);
        const sp = project(picked.x, picked.y, placeZ, m);
        rt.fx.popup(sp.sx, sp.sy - 12, '💣 TNT', '#f06565');
      } else if (activeTool === 'fluid') {
        setV(picked.x, picked.y, placeZ, fluidType);
        SFX2.place();
        checkFluidReactions();
      }
    }

    rt.canvas.addEventListener('pointerdown', handleCanvasTap);
    rt.onReset(() => { buildCastleWorld(); renderControls(); });
    rt.onLangChange(() => renderControls());

    buildCastleWorld();
    renderControls();

    function drawIsoCube(ctx, sx, sy, tw, th, ch, vtype, t, isArmed) {
      const col = COLORS[vtype] || COLORS[1];
      let topCol = col.top;
      let leftCol = col.left;
      let rightCol = col.right;

      if (vtype === VOX.LAVA) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5 + sx * 0.08);
        topCol = pulse > 0.5 ? '#fde047' : '#fb923c';
      } else if (vtype === VOX.WATER) {
        const shim = 0.5 + 0.5 * Math.sin(t * 4 + sy * 0.1);
        topCol = shim > 0.5 ? '#7dd3fc' : '#38bdf8';
      } else if (isArmed) {
        const flash = Math.floor(t * 18) % 2 === 0;
        if (flash) { topCol = '#ffffff'; leftCol = '#fde047'; rightCol = '#fb923c'; }
      }

      // Top diamond face
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(sx, sy - ch);
      ctx.lineTo(sx + tw, sy - ch + th);
      ctx.lineTo(sx, sy - ch + th * 2);
      ctx.lineTo(sx - tw, sy - ch + th);
      ctx.closePath();
      ctx.fill();

      // Left shaded face
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(sx - tw, sy - ch + th);
      ctx.lineTo(sx, sy - ch + th * 2);
      ctx.lineTo(sx, sy + th * 2);
      ctx.lineTo(sx - tw, sy + th);
      ctx.closePath();
      ctx.fill();

      // Right dark face
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(sx + tw, sy - ch + th);
      ctx.lineTo(sx, sy - ch + th * 2);
      ctx.lineTo(sx, sy + th * 2);
      ctx.lineTo(sx + tw, sy + th);
      ctx.closePath();
      ctx.fill();

      // Crisp white/black TNT band
      if (vtype === VOX.TNT && !isArmed) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(sx - tw, sy - ch * 0.62 + th);
        ctx.lineTo(sx, sy - ch * 0.62 + th * 2);
        ctx.lineTo(sx + tw, sy - ch * 0.62 + th);
        ctx.lineTo(sx + tw, sy - ch * 0.34 + th);
        ctx.lineTo(sx, sy - ch * 0.34 + th * 2);
        ctx.lineTo(sx - tw, sy - ch * 0.34 + th);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle wireframe edge for tactile Lego/Minecraft crispness
      ctx.strokeStyle = 'rgba(7, 10, 9, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - ch);
      ctx.lineTo(sx + tw, sy - ch + th);
      ctx.lineTo(sx + tw, sy + th);
      ctx.lineTo(sx, sy + th * 2);
      ctx.lineTo(sx - tw, sy + th);
      ctx.lineTo(sx - tw, sy - ch + th);
      ctx.closePath();
      ctx.stroke();
    }

    rt.onFrame((ctx, w, h, dt, t) => {
      // Update armed TNT timers
      for (let i = armedTnt.length - 1; i >= 0; i--) {
        armedTnt[i].timer -= dt;
        if (armedTnt[i].timer <= 0) {
          const item = armedTnt.splice(i, 1)[0];
          if (getV(item.x, item.y, item.z) === VOX.TNT) {
            setV(item.x, item.y, item.z, VOX.AIR);
            detonateAt(item.x, item.y, item.z, 2.75);
          }
        }
      }

      // Update cannonballs
      const m = isoMetrics(w, h);
      for (let i = cannonballs.length - 1; i >= 0; i--) {
        const c = cannonballs[i];
        c.t += dt / c.dur;
        const cx = lerp(c.sx, c.tx, c.t);
        const cy = lerp(c.sy, c.ty, c.t);
        const cz = lerp(c.sz, c.tz, c.t) + Math.sin(c.t * Math.PI) * 3.4;
        const sp = project(cx, cy, cz, m);
        rt.fx.burst(sp.sx, sp.sy, 1, ['#fde047', '#fb923c', '#9ca3af'], {
          minSpeed: 10, maxSpeed: 35, gravity: -15, lifeMin: 0.14, lifeMax: 0.28, sizeMin: 2, sizeMax: 4, shape: 'circle',
        });
        if (c.t >= 1) {
          cannonballs.splice(i, 1);
          detonateAt(c.tx, c.ty, c.tz, 2.15);
        }
      }

      // Update flying 3D voxel debris
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.life -= dt;
        if (d.life <= 0) { debris.splice(i, 1); continue; }
        d.vz -= 22 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.rot += d.vr * dt;
        if (d.z < 0) {
          d.z = 0;
          d.vz = Math.abs(d.vz) * 0.45;
          d.vx *= 0.72;
          d.vy *= 0.72;
        }
      }

      // Periodic fluid settle & lava+water obsidian check
      fluidTickAcc += dt;
      if (fluidTickAcc >= 0.16) {
        fluidTickAcc = 0;
        checkFluidReactions();
      }

      // Sky & volcanic horizon gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0a111c');
      bg.addColorStop(0.55, '#131922');
      bg.addColorStop(1, '#1c1412');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Draw isometric base grid plate
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= NX; gx++) {
        const a = project(gx, 0, 0, m);
        const b = project(gx, NY, 0, m);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy + m.tileH); ctx.lineTo(b.sx, b.sy + m.tileH); ctx.stroke();
      }
      for (let gy = 0; gy <= NY; gy++) {
        const a = project(0, gy, 0, m);
        const b = project(NX, gy, 0, m);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy + m.tileH); ctx.lineTo(b.sx, b.sy + m.tileH); ctx.stroke();
      }

      // Painter's algorithm back-to-front draw + collect hitboxes
      hitBoxes = [];
      for (let sum = 0; sum <= (NX - 1) + (NY - 1); sum++) {
        for (let x = 0; x < NX; x++) {
          const y = sum - x;
          if (y < 0 || y >= NY) continue;
          for (let z = 0; z < NZ; z++) {
            const v = getV(x, y, z);
            if (v === VOX.AIR) continue;
            const p = project(x, y, z, m);
            const isArmed = v === VOX.TNT && armedTnt.some((a) => a.x === x && a.y === y && a.z === z);
            drawIsoCube(ctx, p.sx, p.sy, m.tileW, m.tileH, m.cubeH, v, t, isArmed);
            hitBoxes.push({ x, y, z, sx: p.sx, sy: p.sy - m.cubeH * 0.45, rx: m.tileW * 0.95, ry: m.cubeH * 0.9 });
          }
        }
      }

      // Draw cannonballs in flight
      for (let i = 0; i < cannonballs.length; i++) {
        const c = cannonballs[i];
        const cx = lerp(c.sx, c.tx, c.t);
        const cy = lerp(c.sy, c.ty, c.t);
        const cz = lerp(c.sz, c.tz, c.t) + Math.sin(c.t * Math.PI) * 3.4;
        const p = project(cx, cy, cz, m);
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw tumbling 3D debris cubes
      for (let i = 0; i < debris.length; i++) {
        const d = debris[i];
        const p = project(d.x, d.y, d.z, m);
        ctx.save();
        ctx.globalAlpha = clamp(d.life / 0.6, 0, 1);
        ctx.translate(p.sx, p.sy);
        ctx.rotate(d.rot);
        const sz = m.tileW * 0.72;
        ctx.fillStyle = d.col.top;
        ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
        ctx.fillStyle = d.col.right;
        ctx.fillRect(0, -sz * 0.5, sz * 0.5, sz);
        ctx.restore();
      }

      const pct = collapsePct();
      const fillEl = rt.controlsEl.querySelector('[data-role="collapse-fill"]');
      const lblEl = rt.controlsEl.querySelector('[data-role="collapse-label"]');
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (lblEl) lblEl.textContent = `${tr('lab.tnt-voxel-arena.hud_collapse', 'COLLAPSE')}: ${pct}% / 75%`;

      rt.setHudLeft(
        `${tr('lab.tnt-voxel-arena.hud_collapse', 'COLLAPSE')}: ${pct}% · ${tr('lab.tnt-voxel-arena.hud_tnt', 'TNT')}: ${countArmedAndPlacedTnt()}\n` +
        `${tr('lab.tnt-voxel-arena.hud_debris', 'DEBRIS')}: ${debris.length} · ${tr('lab.tnt-voxel-arena.hud_obsidian', 'OBSIDIAN')}: ${obsidianCount}`
      );
    });
  }

  // ==========================================================================
  // LAB 8: fpv-drone-race — 60 FPS FPV Quadcopter Ring Race + PB Ghost
  // ==========================================================================
  function initFpvDroneRace(rt) {
    const WORLD_W = 2950;
    const WORLD_H = 820;

    // 8 Neon Racing Rings across a sweeping canyon course
    const RINGS = [
      { x: 430, y: 420, r: 58, tilt: 0 },
      { x: 780, y: 270, r: 56, tilt: -0.22 },
      { x: 1140, y: 480, r: 54, tilt: 0.2 },
      { x: 1490, y: 240, r: 54, tilt: -0.18 },
      { x: 1850, y: 390, r: 52, tilt: 0.14 },
      { x: 2180, y: 220, r: 52, tilt: -0.2 },
      { x: 2480, y: 450, r: 52, tilt: 0.16 },
      { x: 2760, y: 320, r: 62, tilt: 0 },
    ];

    const BOOST_GATES = [
      { x: 600, y: 350, r: 36, cd: 0 },
      { x: 1320, y: 360, r: 36, cd: 0 },
      { x: 2020, y: 310, r: 36, cd: 0 },
    ];

    let drone = null;
    let camX = 0;
    let camY = 0;
    let nextRing = 0;
    let lapTime = 0;
    let lapActive = false;
    let lapFinished = false;
    let boostFuel = 100;
    let trail = [];
    let currentGhost = [];
    let ghostSampleAcc = 0;
    let pbData = loadPB();
    let splitDeltaText = '';
    let splitDeltaColor = '#9bd16b';
    let splitDeltaTimer = 0;

    // Inputs: keyboard + touch buttons + drag-to-steer vector
    const keys = { left: false, right: false, up: false, down: false, boost: false };
    let dragActive = false;
    let dragOrigin = { x: 0, y: 0 };
    let dragNow = { x: 0, y: 0 };

    function loadPB() {
      try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(PB_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.bestTime === 'number' && Array.isArray(parsed.ghost)) return parsed;
      } catch (_) {}
      return null;
    }

    function savePB(bestTime, splits, ghost) {
      pbData = { bestTime, splits, ghost };
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(PB_STORAGE_KEY, JSON.stringify(pbData));
        }
      } catch (_) {}
    }

    let currentSplits = [];

    function resetCourse() {
      drone = {
        x: 130,
        y: 430,
        vx: 95,
        vy: 0,
        angle: 0.14,
        propPhase: 0,
        boostTimer: 0,
      };
      camX = 0;
      camY = 180;
      nextRing = 0;
      lapTime = 0;
      lapActive = false;
      lapFinished = false;
      boostFuel = 100;
      trail = [];
      currentGhost = [];
      currentSplits = [];
      ghostSampleAcc = 0;
      splitDeltaTimer = 0;
      BOOST_GATES.forEach((g) => { g.cd = 0; });
    }

    function renderControls() {
      rt.controlsEl.innerHTML = `
        <div class="tlab-fpv-controls">
          <div class="tlab-fpv-pad">
            <button type="button" class="tlab-fpv-btn" data-fpv-hold="left">${esc(tr('lab.fpv-drone-race.bank_left', '◀ Bank Left'))}</button>
            <button type="button" class="tlab-fpv-btn" data-fpv-hold="up">${esc(tr('lab.fpv-drone-race.thrust', '▲ Thrust'))}</button>
            <button type="button" class="tlab-fpv-btn" data-fpv-hold="right">${esc(tr('lab.fpv-drone-race.bank_right', '▶ Bank Right'))}</button>
            <button type="button" class="tlab-fpv-btn tlab-fpv-btn-boost" data-fpv-hold="boost">${esc(tr('lab.fpv-drone-race.boost', '⚡ Boost'))}</button>
          </div>
          <div class="tlab-actions">
            <button type="button" class="tlab-btn" data-fpv-act="restart">${esc(tr('lab.fpv-drone-race.restart', '🏁 Restart Lap'))}</button>
            <button type="button" class="tlab-btn" data-fpv-act="clear-pb">${esc(tr('lab.fpv-drone-race.clear_ghost', '👻 Clear PB'))}</button>
          </div>
        </div>
        <div class="tlab-formula-bar">${esc(tr('lab.fpv-drone-race.hint', 'WASD / Arrows / Space OR touch-drag anywhere on canvas to fly through rings & cyan boost gates!'))}</div>
      `;
    }

    // Bind press-and-hold touch/mouse controls cleanly
    rt.controlsEl.addEventListener('pointerdown', (ev) => {
      const btn = ev.target.closest('[data-fpv-hold]');
      if (!btn) return;
      ev.preventDefault();
      const k = btn.dataset.fpvHold;
      keys[k] = true;
      btn.classList.add('pressed');
      if (!lapActive && !lapFinished) lapActive = true;
      if (k === 'boost') SFX2.boost();
    });
    const releaseHoldButtons = () => {
      keys.left = false; keys.right = false; keys.up = false; keys.boost = false;
      rt.controlsEl.querySelectorAll('[data-fpv-hold].pressed').forEach((b) => b.classList.remove('pressed'));
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerup', releaseHoldButtons);
      window.addEventListener('pointercancel', releaseHoldButtons);
      rt.addCleanup(() => {
        window.removeEventListener('pointerup', releaseHoldButtons);
        window.removeEventListener('pointercancel', releaseHoldButtons);
      });
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const act = ev.target.closest('[data-fpv-act]');
      if (!act) return;
      SFX2.tap();
      if (act.dataset.fpvAct === 'restart') {
        resetCourse();
      } else if (act.dataset.fpvAct === 'clear-pb') {
        pbData = null;
        try { if (typeof localStorage !== 'undefined') localStorage.removeItem(PB_STORAGE_KEY); } catch (_) {}
        rt.fx.popup(rt.width * 0.5, rt.height * 0.3, 'PB CLEARED', '#9aa097');
      }
    });

    // Canvas drag-to-steer virtual joystick
    rt.canvas.addEventListener('pointerdown', (ev) => {
      rt.shell.focus();
      const pt = rt.getCanvasPoint(ev);
      dragActive = true;
      dragOrigin = pt;
      dragNow = pt;
      if (!lapActive && !lapFinished) lapActive = true;
      if (rt.canvas.setPointerCapture) {
        try { rt.canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      }
    });
    rt.canvas.addEventListener('pointermove', (ev) => {
      if (!dragActive) return;
      dragNow = rt.getCanvasPoint(ev);
    });
    const endDrag = () => { dragActive = false; };
    rt.canvas.addEventListener('pointerup', endDrag);
    rt.canvas.addEventListener('pointercancel', endDrag);

    // Keyboard controls when shell focused
    function onKeyDown(ev) {
      const code = ev.code || ev.key;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(code)) return;
      if (typeof document !== 'undefined' && document.activeElement && !rt.shell.contains(document.activeElement)) return;
      ev.preventDefault();
      if (!lapActive && !lapFinished) lapActive = true;
      if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') keys.up = true;
      if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        if (!keys.boost && boostFuel > 12) SFX2.boost();
        keys.boost = true;
      }
    }
    function onKeyUp(ev) {
      const code = ev.code || ev.key;
      if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') keys.up = false;
      if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keys.boost = false;
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      rt.addCleanup(() => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      });
    }

    rt.onReset(resetCourse);
    rt.onLangChange(renderControls);
    resetCourse();
    renderControls();

    function sampleGhostAt(timeSec) {
      if (!pbData || !pbData.ghost || pbData.ghost.length < 2) return null;
      const g = pbData.ghost;
      if (timeSec >= g[g.length - 1][0]) return g[g.length - 1];
      for (let i = 0; i < g.length - 1; i++) {
        if (timeSec >= g[i][0] && timeSec <= g[i + 1][0]) {
          const span = Math.max(0.001, g[i + 1][0] - g[i][0]);
          const f = (timeSec - g[i][0]) / span;
          return [
            timeSec,
            lerp(g[i][1], g[i + 1][1], f),
            lerp(g[i][2], g[i + 1][2], f),
            lerp(g[i][3], g[i + 1][3], f),
          ];
        }
      }
      return g[0];
    }

    function drawQuadcopter(ctx, x, y, angle, propPhase, color, isGhost, boosting) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (isGhost) ctx.globalAlpha = 0.48;

      // Boost glow jet
      if (boosting && !isGhost) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-6, 12, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carbon fiber arms
      ctx.strokeStyle = isGhost ? '#38bdf8' : '#d1d5db';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();

      // Spinning blurred rotor discs
      const blurW = 11 + Math.sin(propPhase) * 4;
      ctx.fillStyle = isGhost ? 'rgba(56,189,248,0.65)' : 'rgba(155, 209, 107, 0.78)';
      ctx.fillRect(-22 - blurW * 0.5, -7, blurW, 2.5);
      ctx.fillRect(22 - blurW * 0.5, -7, blurW, 2.5);

      // Motor bells
      ctx.fillStyle = '#334155';
      ctx.fillRect(-24, -4, 4, 6);
      ctx.fillRect(20, -4, 4, 6);

      // Central FPV canopy + camera lens
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-10, -7, 20, 11, 4) : ctx.rect(-10, -7, 20, 11);
      ctx.fill();

      // Glowing FPV camera eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -1.5, 2.6, 0, Math.PI * 2);
      ctx.fill();

      if (isGhost) {
        ctx.rotate(-angle);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PB GHOST', 0, -14);
      }
      ctx.restore();
    }

    rt.onFrame((ctx, w, h, dt, t) => {
      // Flight physics
      const GRAV = 370;
      const DRAG = 1.18;
      let targetAngle = 0;
      let thrustPower = 385; // near hover baseline so beginner never crashes instantly
      let boosting = false;

      if (dragActive) {
        const dx = clamp((dragNow.x - dragOrigin.x) / 62, -1, 1);
        const dy = clamp((dragNow.y - dragOrigin.y) / 62, -1, 1);
        targetAngle = dx * 0.78;
        const mag = Math.hypot(dx, dy);
        // Dragging right/up/down gives crisp arcade-physics flight!
        drone.vx += dx * 690 * dt;
        drone.vy += dy * 690 * dt;
        thrustPower = GRAV + clamp(-dy * 420, -120, 420);
        if (mag > 0.85 && boostFuel > 10) boosting = true;
      } else {
        if (keys.left) targetAngle = -0.68;
        else if (keys.right) targetAngle = 0.68;
        if (keys.up) thrustPower = 790;
        else if (keys.down) thrustPower = 140;
        else thrustPower = lapActive ? 410 : GRAV;
        if (keys.boost && boostFuel > 4) boosting = true;
      }

      if (drone.boostTimer > 0) {
        drone.boostTimer -= dt;
        boosting = true;
      }

      if (boosting) {
        boostFuel = Math.max(0, boostFuel - 34 * dt);
        thrustPower += 260;
        drone.vx += (Math.sin(drone.angle) * 260 + 220) * dt;
      } else {
        boostFuel = Math.min(100, boostFuel + 18 * dt);
      }

      drone.angle = lerp(drone.angle, targetAngle, clamp(dt * 9.5, 0, 1));
      if (!dragActive) {
        drone.vx += Math.sin(drone.angle) * thrustPower * 0.92 * dt;
        drone.vy += (-Math.cos(drone.angle) * thrustPower + GRAV) * dt;
      } else {
        // Gentle gravity pull even while dragging for authentic feel
        drone.vy += GRAV * 0.14 * dt;
      }

      // Quadratic-ish air drag
      drone.vx *= Math.exp(-DRAG * dt);
      drone.vy *= Math.exp(-DRAG * dt);
      drone.x += drone.vx * dt;
      drone.y += drone.vy * dt;
      drone.propPhase += dt * (boosting ? 65 : 42);

      // Soft arena bounds
      if (drone.x < 40) { drone.x = 40; drone.vx = Math.abs(drone.vx) * 0.5; }
      if (drone.x > WORLD_W - 40) { drone.x = WORLD_W - 40; drone.vx = -Math.abs(drone.vx) * 0.5; }
      if (drone.y < 55) { drone.y = 55; drone.vy = Math.abs(drone.vy) * 0.4; }
      if (drone.y > WORLD_H - 65) {
        drone.y = WORLD_H - 65;
        drone.vy = -Math.abs(drone.vy) * 0.45 - 40;
      }

      if (lapActive && !lapFinished) {
        lapTime += dt;
        ghostSampleAcc += dt;
        if (ghostSampleAcc >= 0.06) {
          ghostSampleAcc = 0;
          currentGhost.push([Number(lapTime.toFixed(2)), Math.round(drone.x), Math.round(drone.y), Number(drone.angle.toFixed(2))]);
        }
      }

      // Trail ribbon
      trail.push({ x: drone.x, y: drone.y, boost: boosting });
      if (trail.length > 34) trail.shift();

      // Check Boost Gates
      for (let i = 0; i < BOOST_GATES.length; i++) {
        const g = BOOST_GATES[i];
        if (g.cd > 0) { g.cd -= dt; continue; }
        if (Math.hypot(drone.x - g.x, drone.y - g.y) < g.r + 18) {
          g.cd = 1.4;
          drone.boostTimer = 0.75;
          drone.vx += 290;
          boostFuel = Math.min(100, boostFuel + 35);
          SFX2.boost();
          rt.fx.addShake(6);
          rt.fx.ring(g.x - camX, g.y - camY, 64, '#38bdf8');
          rt.fx.popup(g.x - camX, g.y - camY - 22, '⚡ TURBO BOOST!', '#38bdf8');
        }
      }

      // Check Active Target Ring
      if (nextRing < RINGS.length) {
        const ring = RINGS[nextRing];
        if (Math.hypot(drone.x - ring.x, drone.y - ring.y) < ring.r + 16) {
          if (!lapActive) lapActive = true;
          currentSplits.push(lapTime);
          SFX2.ring(nextRing);
          rt.fx.ring(ring.x - camX, ring.y - camY, ring.r * 1.65, '#9bd16b');
          rt.fx.burst(ring.x - camX, ring.y - camY, 18, ['#9bd16b', '#fde047', '#38bdf8'], {
            minSpeed: 60, maxSpeed: 220, gravity: 90, lifeMin: 0.3, lifeMax: 0.7,
          });
          if (pbData && pbData.splits && typeof pbData.splits[nextRing] === 'number') {
            const delta = lapTime - pbData.splits[nextRing];
            splitDeltaText = `${delta <= 0 ? '' : '+'}${delta.toFixed(2)}s`;
            splitDeltaColor = delta <= 0 ? '#9bd16b' : '#f5a524';
            splitDeltaTimer = 1.6;
            rt.fx.popup(ring.x - camX, ring.y - camY - 24, `RING ${nextRing + 1}/8 (${splitDeltaText})`, splitDeltaColor);
          } else {
            rt.fx.popup(ring.x - camX, ring.y - camY - 24, `RING ${nextRing + 1}/8 ✓`, '#9bd16b');
          }
          nextRing++;

          if (nextRing >= RINGS.length) {
            lapFinished = true;
            const timeStr = lapTime.toFixed(2);
            if (!pbData || lapTime < pbData.bestTime) {
              savePB(lapTime, currentSplits.slice(), currentGhost.slice());
            }
            rt.markSolved(115, tr('lab.fpv-drone-race.win', '8-Ring FPV Course Cleared in {time}s!', { time: timeStr }));
          }
        }
      }

      if (splitDeltaTimer > 0) splitDeltaTimer -= dt;

      // Smooth predictive camera follow
      const desiredCamX = clamp(drone.x - w * 0.34 + drone.vx * 0.25, 0, Math.max(0, WORLD_W - w));
      const desiredCamY = clamp(drone.y - h * 0.5, 0, Math.max(0, WORLD_H - h));
      camX = lerp(camX, desiredCamX, clamp(dt * 6.5, 0, 1));
      camY = lerp(camY, desiredCamY, clamp(dt * 6.5, 0, 1));

      // Draw Dusk Alpine Cyber-Valley Background
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#070b18');
      sky.addColorStop(0.55, '#111a2e');
      sky.addColorStop(1, '#1d1c2e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Parallax Neon Mountains
      ctx.fillStyle = '#0e1626';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let mx = -60; mx <= w + 80; mx += 70) {
        const wx = mx + camX * 0.25;
        const mh = 115 + Math.sin(wx * 0.0045) * 48 + Math.cos(wx * 0.011) * 28;
        ctx.lineTo(mx, h - mh);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Speed stars/lines
      const spd = Math.hypot(drone.vx, drone.vy);
      if (spd > 210) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 10; i++) {
          const sx = ((i * 197 - camX * 1.4) % w + w) % w;
          const sy = (i * 89) % h;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - clamp(spd * 0.07, 10, 42), sy);
          ctx.stroke();
        }
      }

      // World-space draw
      ctx.save();
      ctx.translate(-camX, -camY);

      // Canyon floor grid
      const floorY = WORLD_H - 42;
      ctx.fillStyle = '#0c1210';
      ctx.fillRect(0, floorY, WORLD_W, 90);
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(WORLD_W, floorY);
      ctx.stroke();
      for (let gx = 0; gx <= WORLD_W; gx += 120) {
        ctx.strokeStyle = 'rgba(155, 209, 107, 0.14)';
        ctx.beginPath();
        ctx.moveTo(gx, floorY);
        ctx.lineTo(gx - 30, WORLD_H + 30);
        ctx.stroke();
      }

      // Guide dashed spline between rings
      ctx.strokeStyle = 'rgba(245, 165, 36, 0.18)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(130, 430);
      for (let i = 0; i < RINGS.length; i++) ctx.lineTo(RINGS[i].x, RINGS[i].y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Boost Gates (Cyan Diamonds)
      for (let i = 0; i < BOOST_GATES.length; i++) {
        const g = BOOST_GATES[i];
        const pulse = 1 + Math.sin(t * 7 + i) * 0.08;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -g.r);
        ctx.lineTo(g.r * 0.72, 0);
        ctx.lineTo(0, g.r);
        ctx.lineTo(-g.r * 0.72, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '800 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', 0, 5);
        ctx.restore();
      }

      // Draw 8 Glowing Neon Rings (pseudo-3D tilted ellipses!)
      for (let i = 0; i < RINGS.length; i++) {
        const rg = RINGS[i];
        const passed = i < nextRing;
        const isCurrent = i === nextRing;
        ctx.save();
        ctx.translate(rg.x, rg.y);
        ctx.rotate(rg.tilt);
        const col = passed ? '#9bd16b' : isCurrent ? '#f5a524' : '#64748b';
        ctx.strokeStyle = col;
        ctx.lineWidth = isCurrent ? 6 : 3.5;
        if (isCurrent) {
          ctx.shadowColor = '#f5a524';
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, rg.r * 0.42, rg.r, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = col;
        ctx.font = '800 12px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(passed ? '✓' : String(i + 1), 0, -rg.r - 8);
        ctx.restore();
      }

      // Drone LED Trail
      for (let i = 1; i < trail.length; i++) {
        const a = i / trail.length;
        ctx.strokeStyle = trail[i].boost ? `rgba(56,189,248,${a * 0.78})` : `rgba(245,165,36,${a * 0.65})`;
        ctx.lineWidth = a * 4.5;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }

      // Personal Best Ghost Drone!
      if (pbData && lapActive && !lapFinished) {
        const gs = sampleGhostAt(lapTime);
        if (gs) drawQuadcopter(ctx, gs[1], gs[2], gs[3], t * 40, '#38bdf8', true, false);
      }

      // Player FPV Drone
      drawQuadcopter(ctx, drone.x, drone.y, drone.angle, drone.propPhase, '#f5a524', false, boosting);
      ctx.restore();

      // Next-ring directional edge arrow if target ring is off screen
      if (nextRing < RINGS.length) {
        const trRing = RINGS[nextRing];
        const sx = trRing.x - camX;
        const sy = trRing.y - camY;
        if (sx > w - 16 || sx < 16 || sy < 16 || sy > h - 16) {
          const ax = clamp(sx, 24, w - 24);
          const ay = clamp(sy, 54, h - 24);
          const ang = Math.atan2(sy - ay, sx - ax);
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = '#f5a524';
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(-8, -7);
          ctx.lineTo(-8, 7);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Drag-to-steer visual stick indicator
      if (dragActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dragOrigin.x, dragOrigin.y, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dragOrigin.x, dragOrigin.y);
        ctx.lineTo(dragNow.x, dragNow.y);
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(dragNow.x, dragNow.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Boost bar bottom-left
      ctx.fillStyle = 'rgba(7, 10, 9, 0.72)';
      ctx.fillRect(10, h - 22, 116, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(12, h - 20, (boostFuel / 100) * 112, 8);

      const kmh = Math.round(spd * 0.28);
      const pbTxt = pbData ? `${pbData.bestTime.toFixed(2)}s` : '--';
      rt.setHudLeft(
        `${tr('lab.fpv-drone-race.hud_ring', 'RING')}: ${nextRing}/8 · ${tr('lab.fpv-drone-race.hud_time', 'TIME')}: ${lapTime.toFixed(2)}s\n` +
        `${tr('lab.fpv-drone-race.hud_speed', 'SPEED')}: ${kmh} km/h · ${tr('lab.fpv-drone-race.hud_pb', 'BEST')}: ${pbTxt}` +
        (splitDeltaTimer > 0 ? ` (${splitDeltaText})` : '')
      );
    });
  }

  // ==========================================================================
  // LAB 9: game-maker-studio — Instant Platformer Builder + Shareable Seed
  // ==========================================================================
  function initGameMakerStudio(rt, callbacks) {
    const COLS = 24;
    const ROWS = 12;
    const TILE = {
      EMPTY: 0,
      GROUND: 1,
      LAVA: 2,
      SPRING: 3,
      COIN: 4,
      ENEMY: 5,
      FLAG: 6,
    };

    const SPAWN = { col: 1, row: 9 };
    let grid = new Array(COLS * ROWS).fill(TILE.EMPTY);
    let mode = 'edit'; // 'edit' | 'play'
    let activeTile = TILE.GROUND;
    let painting = false;
    let eraseDrag = false;
    let seedDrawerOpen = false;
    let lastSeedStatus = '';
    let lastSeedErr = false;

    // Play-mode runtime state (cloned on instant play switch <1ms!)
    let player = null;
    let enemies = [];
    let collectedCoins = new Set();
    let totalCoins = 0;
    let winReached = false;
    const pKeys = { left: false, right: false, jump: false };

    function tIdx(c, r) {
      return r * COLS + c;
    }

    function getTile(c, r) {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return TILE.EMPTY;
      return grid[tIdx(c, r)];
    }

    function setTile(c, r, v) {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
      // Keep hero spawn tile empty & safe
      if (c === SPAWN.col && r === SPAWN.row && v !== TILE.EMPTY) return;
      if (v === TILE.FLAG) {
        // Keep single crisp goal flag so level is unambiguous
        for (let i = 0; i < grid.length; i++) {
          if (grid[i] === TILE.FLAG) grid[i] = TILE.EMPTY;
        }
      }
      grid[tIdx(c, r)] = v;
    }

    function loadPreset(presetId) {
      grid.fill(TILE.EMPTY);
      // Base ground floor
      for (let c = 0; c < COLS; c++) grid[tIdx(c, 11)] = TILE.GROUND;

      if (presetId === 'clear') {
        grid[tIdx(SPAWN.col, 10)] = TILE.GROUND;
        grid[tIdx(22, 10)] = TILE.FLAG;
        return;
      }

      if (presetId === 'gauntlet') {
        for (let c = 4; c <= 19; c++) grid[tIdx(c, 11)] = TILE.LAVA;
        [5, 6, 10, 11, 15, 16].forEach((c) => { grid[tIdx(c, 9)] = TILE.GROUND; });
        grid[tIdx(3, 10)] = TILE.SPRING;
        grid[tIdx(11, 8)] = TILE.SPRING;
        [8, 9, 13, 14].forEach((c) => { grid[tIdx(c, 6)] = TILE.GROUND; });
        grid[tIdx(9, 5)] = TILE.COIN;
        grid[tIdx(14, 5)] = TILE.COIN;
        grid[tIdx(16, 8)] = TILE.ENEMY;
        grid[tIdx(21, 10)] = TILE.FLAG;
        return;
      }

      if (presetId === 'sky') {
        for (let c = 3; c <= 21; c++) grid[tIdx(c, 11)] = TILE.LAVA;
        grid[tIdx(2, 10)] = TILE.SPRING;
        [4, 5, 6].forEach((c) => { grid[tIdx(c, 7)] = TILE.GROUND; });
        grid[tIdx(6, 6)] = TILE.SPRING;
        [9, 10, 11].forEach((c) => { grid[tIdx(c, 4)] = TILE.GROUND; });
        grid[tIdx(10, 3)] = TILE.COIN;
        [14, 15, 16].forEach((c) => { grid[tIdx(c, 6)] = TILE.GROUND; });
        grid[tIdx(15, 5)] = TILE.ENEMY;
        grid[tIdx(16, 5)] = TILE.SPRING;
        [19, 20, 21, 22].forEach((c) => { grid[tIdx(c, 4)] = TILE.GROUND; });
        grid[tIdx(20, 3)] = TILE.COIN;
        grid[tIdx(22, 3)] = TILE.FLAG;
        return;
      }

      // Default fun 'starter' level: jumps, lava pit, spring, patrol bot, coins, flag!
      for (let c = 7; c <= 10; c++) grid[tIdx(c, 11)] = TILE.LAVA;
      grid[tIdx(6, 10)] = TILE.SPRING;
      [8, 9].forEach((c) => { grid[tIdx(c, 8)] = TILE.GROUND; });
      grid[tIdx(8, 7)] = TILE.COIN;
      grid[tIdx(9, 7)] = TILE.COIN;
      [13, 14, 15, 16].forEach((c) => { grid[tIdx(c, 9)] = TILE.GROUND; });
      grid[tIdx(15, 8)] = TILE.ENEMY;
      grid[tIdx(14, 8)] = TILE.COIN;
      grid[tIdx(17, 10)] = TILE.SPRING;
      [19, 20, 21, 22].forEach((c) => { grid[tIdx(c, 7)] = TILE.GROUND; });
      grid[tIdx(20, 6)] = TILE.COIN;
      grid[tIdx(22, 6)] = TILE.FLAG;
    }

    function startPlayMode() {
      mode = 'play';
      winReached = false;
      collectedCoins = new Set();
      enemies = [];
      totalCoins = 0;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = getTile(c, r);
          if (v === TILE.COIN) totalCoins++;
          if (v === TILE.ENEMY) {
            enemies.push({ x: c + 0.5, y: r + 0.5, vx: 2.3, alive: true });
          }
        }
      }

      player = {
        x: SPAWN.col + 0.5,
        y: SPAWN.row + 0.5,
        vx: 0,
        vy: 0,
        onGround: false,
        coyote: 0,
        jumpBuf: 0,
        facing: 1,
        squash: 0,
      };
      SFX2.tap();
      renderControls();
      rt.shell.focus();
    }

    function startEditMode() {
      mode = 'edit';
      pKeys.left = false; pKeys.right = false; pKeys.jump = false;
      SFX2.tap();
      renderControls();
    }

    function respawnPlayer() {
      if (!player) return;
      SFX2.hiss();
      rt.fx.addShake(6);
      const cellW = rt.width / COLS;
      const cellH = rt.height / ROWS;
      rt.fx.burst(player.x * cellW, player.y * cellH, 16, ['#f06565', '#fb923c', '#fde047'], {
        minSpeed: 50, maxSpeed: 180, gravity: 240, lifeMin: 0.25, lifeMax: 0.6,
      });
      player.x = SPAWN.col + 0.5;
      player.y = SPAWN.row + 0.5;
      player.vx = 0;
      player.vy = 0;
      player.coyote = 0;
      player.jumpBuf = 0;
    }

    function renderControls() {
      const tiles = [
        [TILE.GROUND, tr('lab.game-maker-studio.tile_ground', '🧱 Ground')],
        [TILE.LAVA, tr('lab.game-maker-studio.tile_lava', '🔥 Lava')],
        [TILE.SPRING, tr('lab.game-maker-studio.tile_spring', '⬆️ Bounce Spring')],
        [TILE.COIN, tr('lab.game-maker-studio.tile_coin', '🪙 Coin')],
        [TILE.ENEMY, tr('lab.game-maker-studio.tile_enemy', '👾 Patrol Enemy')],
        [TILE.FLAG, tr('lab.game-maker-studio.tile_flag', '🚩 Flag Goal')],
        [TILE.EMPTY, tr('lab.game-maker-studio.tile_erase', '🧹 Erase')],
      ];

      rt.controlsEl.innerHTML = `
        <div class="tlab-gm-mode-bar">
          <div class="tlab-actions">
            <button type="button" class="tlab-gm-play-btn ${mode === 'play' ? 'is-playing' : ''}" data-gm-act="toggle-mode">
              ${mode === 'play'
                ? esc(tr('lab.game-maker-studio.edit', '✏️ EDIT LEVEL'))
                : esc(tr('lab.game-maker-studio.play', '▶ PLAY MY GAME'))}
            </button>
            <button type="button" class="tlab-btn" data-gm-act="copy-seed">🔗 ${esc(tr('btn.copy_seed', 'Copy Shareable Seed'))}</button>
            <button type="button" class="tlab-btn" data-gm-act="toggle-seed">📥 ${esc(tr('btn.load_seed', 'Load Seed'))}</button>
          </div>
          <div class="tlab-actions">
            <button type="button" class="tlab-btn" data-gm-preset="starter">${esc(tr('lab.game-maker-studio.preset_starter', 'Starter'))}</button>
            <button type="button" class="tlab-btn" data-gm-preset="gauntlet">${esc(tr('lab.game-maker-studio.preset_gauntlet', 'Lava Run'))}</button>
            <button type="button" class="tlab-btn" data-gm-preset="sky">${esc(tr('lab.game-maker-studio.preset_sky', 'Sky Springs'))}</button>
            <button type="button" class="tlab-btn" data-gm-preset="clear">${esc(tr('lab.game-maker-studio.clear', 'Clear'))}</button>
          </div>
        </div>
        ${mode === 'edit' ? `
          <div class="tlab-gm-toolbar">
            ${tiles.map(([id, label]) => `<button type="button" class="tlab-gm-tool ${activeTile === id ? 'active' : ''}" data-tile="${id}">${esc(label)}</button>`).join('')}
          </div>
        ` : `
          <div class="tlab-gm-touch-pad">
            <div class="tlab-fpv-pad">
              <button type="button" class="tlab-fpv-btn" data-gm-hold="left">◀</button>
              <button type="button" class="tlab-fpv-btn" data-gm-hold="right">▶</button>
            </div>
            <button type="button" class="tlab-fpv-btn tlab-fpv-btn-boost" data-gm-hold="jump">▲ JUMP</button>
          </div>
        `}
        <div class="tlab-remix-drawer" data-role="seed-drawer" ${seedDrawerOpen ? '' : 'hidden'}>
          <div class="tlab-remix-row">
            <input type="text" class="tlab-remix-input" data-role="seed-input" value="${esc(encodeRemixSeed({ type: 'level', cols: COLS, rows: ROWS, grid, name: 'Trana Level' }))}" placeholder="${esc(tr('lab.game-maker-studio.seed_placeholder', 'Paste TRANA-LVL1-... seed code here'))}">
            <button type="button" class="tlab-btn tlab-btn-amber" data-gm-act="apply-seed">${esc(tr('btn.apply_seed', 'Load Into Lab'))}</button>
          </div>
          ${lastSeedStatus ? `<div class="tlab-remix-status ${lastSeedErr ? 'is-error' : ''}">${esc(lastSeedStatus)}</div>` : ''}
        </div>
        <div class="tlab-formula-bar">
          ${mode === 'edit'
            ? esc(tr('lab.game-maker-studio.hint_edit', 'Click or drag on the grid to paint tiles · Right-click erases · Hit ▶ PLAY MY GAME!'))
            : esc(tr('lab.game-maker-studio.hint_play', 'WASD / Arrows / Space or tap pads below · Stomp 👾 bots · Grab 🪙 coins · Reach 🚩 Flag!'))}
        </div>
      `;
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const tileBtn = ev.target.closest('[data-tile]');
      if (tileBtn) {
        SFX2.tap();
        activeTile = Number(tileBtn.dataset.tile);
        renderControls();
        return;
      }
      const presetBtn = ev.target.closest('[data-gm-preset]');
      if (presetBtn) {
        SFX2.tap();
        loadPreset(presetBtn.dataset.gmPreset);
        if (mode === 'play') startPlayMode();
        else renderControls();
        return;
      }
      const actBtn = ev.target.closest('[data-gm-act]');
      if (!actBtn) return;
      const act = actBtn.dataset.gmAct;
      if (act === 'toggle-mode') {
        if (mode === 'edit') startPlayMode();
        else startEditMode();
      } else if (act === 'copy-seed') {
        const seed = encodeRemixSeed({ type: 'level', cols: COLS, rows: ROWS, grid, name: 'My Trana Level' });
        seedDrawerOpen = true;
        lastSeedErr = false;
        lastSeedStatus = tr('lab.game-maker-studio.seed_copied', 'Shareable level seed copied! Send it to challenge a friend!');
        SFX2.coin();
        copyTextToClipboard(seed);
        showMiniToast(`🔗 ${lastSeedStatus}`);
        safeCall(callbacks.onRemix, seed, { labId: 'game-maker-studio', kind: 'level', cols: COLS, rows: ROWS });
        renderControls();
      } else if (act === 'toggle-seed') {
        SFX2.tap();
        seedDrawerOpen = !seedDrawerOpen;
        lastSeedStatus = '';
        renderControls();
      } else if (act === 'apply-seed') {
        const inp = rt.controlsEl.querySelector('[data-role="seed-input"]');
        const decoded = decodeRemixSeed(inp ? inp.value : '');
        if (!decoded || decoded.type !== 'level' || decoded.cols !== COLS || decoded.rows !== ROWS) {
          lastSeedErr = true;
          lastSeedStatus = tr('lab.game-maker-studio.seed_invalid', 'Invalid level seed code — check that you copied the full TRANA-LVL1 code.');
          renderControls();
          return;
        }
        grid = decoded.grid.slice();
        lastSeedErr = false;
        lastSeedStatus = tr('lab.game-maker-studio.seed_loaded', 'Loaded challenge level from Remix Seed! Hit PLAY!');
        SFX2.win();
        showMiniToast(`📥 ${lastSeedStatus}`);
        startPlayMode();
      }
    });

    // Touch hold controls in Play mode
    rt.controlsEl.addEventListener('pointerdown', (ev) => {
      const btn = ev.target.closest('[data-gm-hold]');
      if (!btn) return;
      ev.preventDefault();
      const k = btn.dataset.gmHold;
      pKeys[k] = true;
      if (k === 'jump' && player) player.jumpBuf = 0.14;
      btn.classList.add('pressed');
    });
    const releaseGmKeys = () => {
      pKeys.left = false; pKeys.right = false; pKeys.jump = false;
      rt.controlsEl.querySelectorAll('[data-gm-hold].pressed').forEach((b) => b.classList.remove('pressed'));
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerup', releaseGmKeys);
      window.addEventListener('pointercancel', releaseGmKeys);
      rt.addCleanup(() => {
        window.removeEventListener('pointerup', releaseGmKeys);
        window.removeEventListener('pointercancel', releaseGmKeys);
      });
    }

    // Tile painter mouse/touch handlers on canvas
    function paintFromEvent(ev) {
      if (mode !== 'edit') return;
      const pt = rt.getCanvasPoint(ev);
      const col = clamp(Math.floor((pt.x / rt.width) * COLS), 0, COLS - 1);
      const row = clamp(Math.floor((pt.y / rt.height) * ROWS), 0, ROWS - 1);
      const nextTile = eraseDrag ? TILE.EMPTY : activeTile;
      if (getTile(col, row) !== nextTile) {
        setTile(col, row, nextTile);
        SFX2.place();
      }
    }

    rt.canvas.addEventListener('contextmenu', (ev) => { if (mode === 'edit') ev.preventDefault(); });
    rt.canvas.addEventListener('pointerdown', (ev) => {
      if (mode !== 'edit') { rt.shell.focus(); return; }
      painting = true;
      eraseDrag = ev.button === 2;
      paintFromEvent(ev);
    });
    rt.canvas.addEventListener('pointermove', (ev) => {
      if (painting) paintFromEvent(ev);
    });
    const stopPaint = () => { painting = false; eraseDrag = false; };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerup', stopPaint);
      rt.addCleanup(() => window.removeEventListener('pointerup', stopPaint));
    }

    // Keyboard controls in Play mode
    function onKeyDown(ev) {
      if (mode !== 'play') return;
      const code = ev.code || ev.key;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW'].includes(code)) return;
      if (typeof document !== 'undefined' && document.activeElement && !rt.shell.contains(document.activeElement)) return;
      ev.preventDefault();
      if (code === 'ArrowLeft' || code === 'KeyA') pKeys.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') pKeys.right = true;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        pKeys.jump = true;
        if (player) player.jumpBuf = 0.14;
      }
    }
    function onKeyUp(ev) {
      const code = ev.code || ev.key;
      if (code === 'ArrowLeft' || code === 'KeyA') pKeys.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') pKeys.right = false;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        pKeys.jump = false;
        if (player && player.vy < -5.5) player.vy *= 0.62;
      }
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      rt.addCleanup(() => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      });
    }

    function isSolidTile(c, r) {
      if (c < 0 || c >= COLS) return true;
      if (r >= ROWS) return true;
      if (r < 0) return false;
      return getTile(c, r) === TILE.GROUND;
    }

    function stepPlatformer(dt, w, h) {
      if (!player || winReached) return;
      const cellW = w / COLS;
      const cellH = h / ROWS;
      const halfW = 0.32;
      const halfH = 0.42;

      const moveDir = (pKeys.right ? 1 : 0) - (pKeys.left ? 1 : 0);
      if (moveDir !== 0) {
        player.facing = moveDir;
        player.vx = lerp(player.vx, moveDir * 7.6, clamp(dt * 16, 0, 1));
      } else {
        player.vx *= Math.exp(-13 * dt);
        if (Math.abs(player.vx) < 0.08) player.vx = 0;
      }

      if (player.onGround) player.coyote = 0.11;
      else player.coyote = Math.max(0, player.coyote - dt);
      if (player.jumpBuf > 0) player.jumpBuf = Math.max(0, player.jumpBuf - dt);

      if (player.jumpBuf > 0 && player.coyote > 0) {
        player.vy = -12.4;
        player.onGround = false;
        player.coyote = 0;
        player.jumpBuf = 0;
        player.squash = 0.25;
        SFX2.jump();
      }

      player.vy = Math.min(20, player.vy + 31 * dt);
      player.squash = lerp(player.squash, 0, clamp(dt * 11, 0, 1));

      // Horizontal collide
      const nextX = player.x + player.vx * dt;
      const leftC = Math.floor(nextX - halfW);
      const rightC = Math.floor(nextX + halfW);
      const topR = Math.floor(player.y - halfH + 0.05);
      const botR = Math.floor(player.y + halfH - 0.05);
      let blockedX = false;
      for (let r = topR; r <= botR; r++) {
        if ((player.vx > 0 && isSolidTile(rightC, r)) || (player.vx < 0 && isSolidTile(leftC, r))) {
          blockedX = true;
          break;
        }
      }
      if (!blockedX) {
        player.x = nextX;
      } else {
        player.x = player.vx > 0 ? rightC - halfW - 0.002 : leftC + 1 + halfW + 0.002;
        player.vx = 0;
      }

      // Vertical collide
      const nextY = player.y + player.vy * dt;
      const cL = Math.floor(player.x - halfW + 0.04);
      const cR = Math.floor(player.x + halfW - 0.04);
      const rT = Math.floor(nextY - halfH);
      const rB = Math.floor(nextY + halfH);
      player.onGround = false;
      if (player.vy >= 0) {
        if (isSolidTile(cL, rB) || isSolidTile(cR, rB)) {
          player.y = rB - halfH - 0.001;
          player.vy = 0;
          player.onGround = true;
        } else {
          player.y = nextY;
        }
      } else {
        if (isSolidTile(cL, rT) || isSolidTile(cR, rT)) {
          player.y = rT + 1 + halfH + 0.002;
          player.vy = 0;
        } else {
          player.y = nextY;
        }
      }

      // Check tile interactions (Lava, Spring, Coin, Flag)
      const pc = clamp(Math.floor(player.x), 0, COLS - 1);
      const pr = clamp(Math.floor(player.y), 0, ROWS - 1);
      const feetR = clamp(Math.floor(player.y + halfH + 0.04), 0, ROWS - 1);
      const tileHere = getTile(pc, pr);
      const tileFeet = getTile(pc, feetR);

      if (tileHere === TILE.LAVA || tileFeet === TILE.LAVA || player.y > ROWS + 0.6) {
        respawnPlayer();
        return;
      }

      if (tileHere === TILE.SPRING || (tileFeet === TILE.SPRING && player.vy >= 0)) {
        player.vy = -17.6;
        player.onGround = false;
        player.squash = 0.35;
        SFX2.spring();
        rt.fx.burst(player.x * cellW, (pr + 0.8) * cellH, 12, ['#9bd16b', '#fde047'], {
          minSpeed: 40, maxSpeed: 140, gravity: 180, lifeMin: 0.25, lifeMax: 0.55,
        });
      }

      if (tileHere === TILE.COIN) {
        const key = `${pc},${pr}`;
        if (!collectedCoins.has(key)) {
          collectedCoins.add(key);
          SFX2.coin();
          rt.fx.burst((pc + 0.5) * cellW, (pr + 0.5) * cellH, 12, ['#fde047', '#f5a524', '#ffffff'], {
            minSpeed: 40, maxSpeed: 140, gravity: 120, lifeMin: 0.25, lifeMax: 0.55,
          });
          rt.fx.popup((pc + 0.5) * cellW, pr * cellH, '+🪙', '#fde047');
        }
      }

      if (tileHere === TILE.FLAG) {
        winReached = true;
        rt.markSolved(125, tr('lab.game-maker-studio.win', 'Custom Level Cleared! ({coins} coins)', { coins: collectedCoins.size }));
        return;
      }

      // Patrol enemies AI + stomp/hit collision
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) continue;
        const nx = e.x + e.vx * dt;
        const aheadC = Math.floor(nx + (e.vx > 0 ? 0.38 : -0.38));
        const er = Math.floor(e.y);
        const wallHit = isSolidTile(aheadC, er);
        const edgeDrop = !isSolidTile(aheadC, er + 1) && getTile(aheadC, er + 1) !== TILE.GROUND;
        if (wallHit || edgeDrop) {
          e.vx = -e.vx;
        } else {
          e.x = nx;
        }

        const dx = Math.abs(player.x - e.x);
        const dy = player.y - e.y;
        if (dx < 0.62 && Math.abs(dy) < 0.66) {
          if (player.vy > 0.5 && dy < -0.1) {
            e.alive = false;
            player.vy = -10.5;
            SFX2.stomp();
            rt.fx.burst(e.x * cellW, e.y * cellH, 16, ['#a78bfa', '#f06565', '#ffffff'], {
              minSpeed: 50, maxSpeed: 180, gravity: 220, lifeMin: 0.25, lifeMax: 0.6,
            });
            rt.fx.popup(e.x * cellW, (e.y - 0.5) * cellH, 'STOMP!', '#a78bfa');
          } else {
            respawnPlayer();
            return;
          }
        }
      }
    }

    rt.onReset(() => {
      loadPreset('starter');
      if (mode === 'play') startPlayMode();
      else renderControls();
    });
    rt.onLangChange(renderControls);

    loadPreset('starter');
    renderControls();

    rt.onFrame((ctx, w, h, dt, t) => {
      if (mode === 'play') stepPlatformer(dt, w, h);

      const cellW = w / COLS;
      const cellH = h / ROWS;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, mode === 'play' ? '#0b1526' : '#0b1014');
      sky.addColorStop(1, mode === 'play' ? '#172336' : '#121916');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Edit grid lines
      if (mode === 'edit') {
        ctx.strokeStyle = 'rgba(155, 209, 107, 0.1)';
        ctx.lineWidth = 1;
        for (let c = 0; c <= COLS; c++) {
          ctx.beginPath(); ctx.moveTo(c * cellW, 0); ctx.lineTo(c * cellW, h); ctx.stroke();
        }
        for (let r = 0; r <= ROWS; r++) {
          ctx.beginPath(); ctx.moveTo(0, r * cellH); ctx.lineTo(w, r * cellH); ctx.stroke();
        }
      }

      // Draw spawn marker in edit mode
      if (mode === 'edit') {
        const sx = SPAWN.col * cellW;
        const sy = SPAWN.row * cellH;
        ctx.strokeStyle = '#38bdf8';
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(sx + 2, sy + 2, cellW - 4, cellH - 4);
        ctx.setLineDash([]);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('START', sx + cellW * 0.5, sy + cellH * 0.62);
      }

      // Draw tiles
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = getTile(c, r);
          if (v === TILE.EMPTY) continue;
          const x = c * cellW;
          const y = r * cellH;

          if (v === TILE.GROUND) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);
            ctx.fillStyle = '#334155';
            ctx.fillRect(x + 2, y + cellH * 0.4, cellW - 4, cellH * 0.52);
            // Auto grass top if sky above
            if (getTile(c, r - 1) !== TILE.GROUND) {
              ctx.fillStyle = '#65a30d';
              ctx.fillRect(x, y, cellW + 0.5, Math.max(4, cellH * 0.24));
              ctx.fillStyle = '#9bd16b';
              ctx.fillRect(x, y, cellW + 0.5, 2.5);
            }
          } else if (v === TILE.LAVA) {
            const wave = Math.sin(t * 6 + c * 0.9) * 2.5;
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x, y + 3 + wave * 0.5, cellW + 0.5, cellH - 2);
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(x, y + 2 + wave * 0.5, cellW + 0.5, cellH * 0.34);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x + 3, y + 4 + wave * 0.5, cellW * 0.45, 2.5);
          } else if (v === TILE.SPRING) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(x + 3, y + cellH * 0.72, cellW - 6, cellH * 0.28);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + cellW * 0.3, y + cellH * 0.72);
            ctx.lineTo(x + cellW * 0.7, y + cellH * 0.52);
            ctx.lineTo(x + cellW * 0.3, y + cellH * 0.35);
            ctx.stroke();
            ctx.fillStyle = '#9bd16b';
            ctx.fillRect(x + 2, y + cellH * 0.22, cellW - 4, cellH * 0.2);
          } else if (v === TILE.COIN) {
            if (mode === 'play' && collectedCoins.has(`${c},${r}`)) continue;
            const bob = Math.sin(t * 5 + c) * 2.5;
            const spinW = Math.max(3, Math.abs(Math.cos(t * 4 + c)) * (cellW * 0.32));
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.ellipse(x + cellW * 0.5, y + cellH * 0.5 + bob, spinW, cellH * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f5a524';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          } else if (v === TILE.ENEMY && mode === 'edit') {
            ctx.fillStyle = '#a78bfa';
            ctx.beginPath();
            ctx.arc(x + cellW * 0.5, y + cellH * 0.58, Math.min(cellW, cellH) * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + cellW * 0.34, y + cellH * 0.45, 3, 3);
            ctx.fillRect(x + cellW * 0.58, y + cellH * 0.45, 3, 3);
          } else if (v === TILE.FLAG) {
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x + cellW * 0.26, y + 3, 3, cellH - 3);
            const wave = Math.sin(t * 7) * 2.5;
            ctx.fillStyle = '#9bd16b';
            ctx.beginPath();
            ctx.moveTo(x + cellW * 0.32, y + 4);
            ctx.lineTo(x + cellW * 0.92, y + cellH * 0.24 + wave);
            ctx.lineTo(x + cellW * 0.32, y + cellH * 0.52);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Draw live enemies & hero in play mode
      if (mode === 'play') {
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (!e.alive) continue;
          const ex = e.x * cellW;
          const ey = e.y * cellH;
          const er = Math.min(cellW, cellH) * 0.36;
          ctx.fillStyle = '#a78bfa';
          ctx.beginPath();
          ctx.arc(ex, ey + 2, er, 0, Math.PI * 2);
          ctx.fill();
          // Angry eyes
          ctx.fillStyle = '#fde047';
          const dir = e.vx >= 0 ? 2 : -2;
          ctx.fillRect(ex - 4 + dir, ey - 2, 3, 3);
          ctx.fillRect(ex + 2 + dir, ey - 2, 3, 3);
        }

        if (player) {
          const px = player.x * cellW;
          const py = player.y * cellH;
          const pw = cellW * (0.64 - player.squash * 0.18);
          const ph = cellH * (0.82 + player.squash * 0.22);
          ctx.save();
          ctx.translate(px, py);
          ctx.fillStyle = '#f5a524';
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 5) : ctx.rect(-pw * 0.5, -ph * 0.5, pw, ph);
          ctx.fill();
          // Visor & cute eyes
          ctx.fillStyle = '#0f172a';
          const look = player.facing * 2.5;
          ctx.fillRect(-pw * 0.26 + look, -ph * 0.25, pw * 0.58, ph * 0.26);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-pw * 0.16 + look, -ph * 0.2, 3.5, 3.5);
          ctx.fillRect(pw * 0.08 + look, -ph * 0.2, 3.5, 3.5);
          ctx.restore();
        }
      }

      rt.setHudLeft(
        mode === 'play'
          ? `MODE: ▶ PLAY · 🪙 ${collectedCoins.size}/${totalCoins}\nENEMIES: ${enemies.filter((e) => e.alive).length}`
          : `MODE: ✏️ EDIT (${COLS}×${ROWS}) · 🪙 ${grid.filter((v) => v === TILE.COIN).length}`
      );
    });
  }

  // ==========================================================================
  // LAB 10: synth-beat-lab — 16-Step × 6-Track Game Music & Phonk Sequencer
  // ==========================================================================
  function initSynthBeatLab(rt, callbacks) {
    const TRACK_META = [
      { key: 'lab.synth-beat-lab.track_kick', fallback: '808 Kick', color: '#f5a524' },
      { key: 'lab.synth-beat-lab.track_snare', fallback: 'Snare', color: '#f06565' },
      { key: 'lab.synth-beat-lab.track_hat', fallback: 'Hi-Hat', color: '#38bdf8' },
      { key: 'lab.synth-beat-lab.track_cowbell', fallback: 'Phonk Cowbell', color: '#a78bfa' },
      { key: 'lab.synth-beat-lab.track_bass', fallback: 'Chiptune Bass', color: '#9bd16b' },
      { key: 'lab.synth-beat-lab.track_arp', fallback: 'Lead Arp', color: '#fde047' },
    ];

    const PRESETS = {
      phonk: {
        bpm: 134,
        tracks: [
          [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], // 808 Kick
          [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], // Snare
          [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1], // Hi-Hat
          [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0], // Phonk Cowbell
          [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], // Chiptune Bass
          [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], // Lead Arp
        ],
      },
      boss: {
        bpm: 152,
        tracks: [
          [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0],
          [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
          [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
          [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
          [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1],
          [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1],
        ],
      },
      chill: {
        bpm: 92,
        tracks: [
          [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
          [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
          [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
          [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
        ],
      },
    };

    let bpm = PRESETS.phonk.bpm;
    let activePreset = 'phonk';
    let tracks = PRESETS.phonk.tracks.map((r) => r.slice());
    let mutedTracks = [false, false, false, false, false, false];
    let playing = false;
    let currentStep = -1;
    let stepAcc = 0;
    let customEdits = 0;
    let barsPlayedAfterEdit = 0;
    let seedDrawerOpen = false;
    let seedMsg = '';
    let seedErr = false;

    // Visualizer energy per track + waveform history
    const trackEnergy = [0, 0, 0, 0, 0, 0];
    const colEnergy = new Array(16).fill(0);
    let wavePhase = 0;
    let kickPulse = 0;

    function loadPreset(name) {
      const p = PRESETS[name] || PRESETS.phonk;
      activePreset = name;
      bpm = p.bpm;
      tracks = p.tracks.map((r) => r.slice());
      renderControls();
    }

    function triggerStep(stepIdx) {
      currentStep = stepIdx;
      const ctx = getAudioCtx();
      const tNow = ctx ? ctx.currentTime + 0.005 : 0;
      let hitAny = false;

      for (let trk = 0; trk < 6; trk++) {
        if (mutedTracks[trk] || !tracks[trk][stepIdx]) continue;
        hitAny = true;
        trackEnergy[trk] = 1.0;
        colEnergy[stepIdx] = Math.max(colEnergy[stepIdx], 0.95);
        if (trk === 0) kickPulse = 1.0;
        if (ctx) {
          if (trk === 0) SFX2.synthKick(ctx, tNow);
          else if (trk === 1) SFX2.synthSnare(ctx, tNow);
          else if (trk === 2) SFX2.synthHat(ctx, tNow);
          else if (trk === 3) SFX2.synthCowbell(ctx, tNow, stepIdx);
          else if (trk === 4) SFX2.synthBass(ctx, tNow, stepIdx);
          else if (trk === 5) SFX2.synthArp(ctx, tNow, stepIdx);
        }
      }

      // Highlight active column in DOM pad grid without rebuilding DOM
      const pads = rt.controlsEl.querySelectorAll('.tlab-seq-pad');
      for (let i = 0; i < pads.length; i++) {
        const s = Number(pads[i].dataset.step);
        pads[i].classList.toggle('is-playing', s === stepIdx);
      }

      if (stepIdx === 15 && customEdits >= 3 && hitAny) {
        barsPlayedAfterEdit++;
        if (barsPlayedAfterEdit >= 1 && !rt.solved) {
          rt.markSolved(100, tr('lab.synth-beat-lab.win', 'Original Game Beat Dropped ({bpm} BPM)!', { bpm }));
        }
      }
    }

    function renderControls() {
      const rowsHtml = TRACK_META.map((tm, trk) => {
        const label = tr(tm.key, tm.fallback);
        const pads = [];
        for (let s = 0; s < 16; s++) {
          const act = tracks[trk][s] ? 'is-active' : '';
          const play = s === currentStep ? 'is-playing' : '';
          const grp = s % 4 === 0 ? 'beat-start' : '';
          pads.push(`<button type="button" class="tlab-seq-pad ${act} ${play} ${grp}" data-track="${trk}" data-step="${s}" aria-label="${esc(label)} step ${s + 1}"></button>`);
        }
        return `
          <div class="tlab-seq-row">
            <button type="button" class="tlab-seq-label ${mutedTracks[trk] ? 'muted' : ''}" data-mute-track="${trk}">
              <span class="tlab-seq-dot" style="background:${tm.color}"></span>
              <span>${esc(label)}</span>
            </button>
            ${pads.join('')}
          </div>
        `;
      }).join('');

      rt.controlsEl.innerHTML = `
        <div class="tlab-seq-head">
          <div class="tlab-actions">
            <button type="button" class="tlab-gm-play-btn ${playing ? 'is-playing' : ''}" data-seq-act="toggle-play">
              ${playing ? esc(tr('lab.synth-beat-lab.stop', '⏸ Stop')) : esc(tr('lab.synth-beat-lab.play', '▶ Play Beat'))}
            </button>
            <button type="button" class="tlab-btn ${activePreset === 'boss' ? 'tlab-btn-amber' : ''}" data-seq-preset="boss">${esc(tr('lab.synth-beat-lab.preset_boss', '⚔️ Boss Battle'))}</button>
            <button type="button" class="tlab-btn ${activePreset === 'chill' ? 'tlab-btn-amber' : ''}" data-seq-preset="chill">${esc(tr('lab.synth-beat-lab.preset_chill', '🌲 Minecraft Chill'))}</button>
            <button type="button" class="tlab-btn ${activePreset === 'phonk' ? 'tlab-btn-amber' : ''}" data-seq-preset="phonk">${esc(tr('lab.synth-beat-lab.preset_phonk', '🏎️ Cyber Phonk'))}</button>
          </div>
          <div class="tlab-seq-bpm-wrap">
            <span class="tlab-slider-val" data-role="bpm-val">${bpm} BPM</span>
            <input type="range" class="tlab-range" min="75" max="180" step="1" value="${bpm}" data-role="bpm-slider">
          </div>
        </div>
        <div class="tlab-seq-scroll">
          <div class="tlab-seq-grid">${rowsHtml}</div>
        </div>
        <div class="tlab-actions">
          <button type="button" class="tlab-btn tlab-btn-amber" data-seq-act="export-seed">${esc(tr('lab.synth-beat-lab.export_seed', '🔗 Export Beat Seed'))}</button>
          <button type="button" class="tlab-btn" data-seq-act="toggle-seed">${esc(tr('lab.synth-beat-lab.load_seed', '📥 Load Beat'))}</button>
          <button type="button" class="tlab-btn" data-seq-act="randomize">${esc(tr('lab.synth-beat-lab.randomize', '🎲 Remix'))}</button>
          <button type="button" class="tlab-btn" data-seq-act="clear">${esc(tr('lab.synth-beat-lab.clear', '🧹 Clear'))}</button>
        </div>
        <div class="tlab-remix-drawer" data-role="beat-drawer" ${seedDrawerOpen ? '' : 'hidden'}>
          <div class="tlab-remix-row">
            <input type="text" class="tlab-remix-input" data-role="beat-input" value="${esc(encodeRemixSeed({ type: 'beat', bpm, preset: activePreset, tracks, name: 'Trana Beat' }))}" placeholder="${esc(tr('lab.synth-beat-lab.seed_placeholder', 'Paste TRANA-BEAT1-... beat seed here'))}">
            <button type="button" class="tlab-btn tlab-btn-amber" data-seq-act="apply-seed">${esc(tr('btn.apply_seed', 'Load Into Lab'))}</button>
          </div>
          ${seedMsg ? `<div class="tlab-remix-status ${seedErr ? 'is-error' : ''}">${esc(seedMsg)}</div>` : ''}
        </div>
        <div class="tlab-formula-bar">${esc(tr('lab.synth-beat-lab.hint', 'Tap pads to program 16 steps · Tap track names to mute · Load presets or export your Beat Seed!'))}</div>
      `;
    }

    rt.controlsEl.addEventListener('input', (ev) => {
      if (ev.target && ev.target.dataset && ev.target.dataset.role === 'bpm-slider') {
        bpm = clamp(Number(ev.target.value) || 134, 75, 180);
        const bv = rt.controlsEl.querySelector('[data-role="bpm-val"]');
        if (bv) bv.textContent = `${bpm} BPM`;
      }
    });

    rt.controlsEl.addEventListener('click', (ev) => {
      const pad = ev.target.closest('.tlab-seq-pad');
      if (pad) {
        const trk = Number(pad.dataset.track);
        const stp = Number(pad.dataset.step);
        tracks[trk][stp] = tracks[trk][stp] ? 0 : 1;
        pad.classList.toggle('is-active', Boolean(tracks[trk][stp]));
        customEdits++;
        if (tracks[trk][stp]) {
          trackEnergy[trk] = 0.85;
          const ctx = getAudioCtx();
          if (ctx) {
            const tNow = ctx.currentTime;
            if (trk === 0) SFX2.synthKick(ctx, tNow);
            else if (trk === 1) SFX2.synthSnare(ctx, tNow);
            else if (trk === 2) SFX2.synthHat(ctx, tNow);
            else if (trk === 3) SFX2.synthCowbell(ctx, tNow, stp);
            else if (trk === 4) SFX2.synthBass(ctx, tNow, stp);
            else if (trk === 5) SFX2.synthArp(ctx, tNow, stp);
          }
        }
        return;
      }

      const muteLbl = ev.target.closest('[data-mute-track]');
      if (muteLbl) {
        const trk = Number(muteLbl.dataset.muteTrack);
        mutedTracks[trk] = !mutedTracks[trk];
        muteLbl.classList.toggle('muted', mutedTracks[trk]);
        SFX2.tap();
        return;
      }

      const presetBtn = ev.target.closest('[data-seq-preset]');
      if (presetBtn) {
        SFX2.tap();
        loadPreset(presetBtn.dataset.seqPreset);
        if (!playing) { playing = true; currentStep = -1; stepAcc = 0.5; renderControls(); }
        return;
      }

      const actBtn = ev.target.closest('[data-seq-act]');
      if (!actBtn) return;
      const act = actBtn.dataset.seqAct;
      if (act === 'toggle-play') {
        playing = !playing;
        if (playing) { currentStep = -1; stepAcc = 1; }
        renderControls();
      } else if (act === 'randomize') {
        SFX2.tap();
        activePreset = 'remix';
        for (let t = 0; t < 6; t++) {
          const density = t === 2 ? 0.65 : t === 0 ? 0.35 : t === 1 ? 0.2 : 0.38;
          for (let s = 0; s < 16; s++) {
            tracks[t][s] = Math.random() < density ? 1 : 0;
          }
        }
        tracks[0][0] = 1; tracks[1][4] = 1; tracks[1][12] = 1;
        customEdits += 4;
        renderControls();
      } else if (act === 'clear') {
        SFX2.tap();
        tracks = Array.from({ length: 6 }, () => new Array(16).fill(0));
        renderControls();
      } else if (act === 'export-seed') {
        const seed = encodeRemixSeed({ type: 'beat', bpm, preset: activePreset, tracks, name: 'My Trana Beat' });
        seedDrawerOpen = true;
        seedErr = false;
        seedMsg = tr('lab.synth-beat-lab.seed_copied', 'Beat Seed copied! Share your track with friends!');
        SFX2.coin();
        copyTextToClipboard(seed);
        showMiniToast(`🎵 ${seedMsg}`);
        safeCall(callbacks.onRemix, seed, { labId: 'synth-beat-lab', kind: 'beat', bpm, preset: activePreset });
        if (!rt.solved) {
          rt.markSolved(100, tr('lab.synth-beat-lab.win', 'Original Game Beat Dropped ({bpm} BPM)!', { bpm }));
        }
        renderControls();
      } else if (act === 'toggle-seed') {
        SFX2.tap();
        seedDrawerOpen = !seedDrawerOpen;
        seedMsg = '';
        renderControls();
      } else if (act === 'apply-seed') {
        const inp = rt.controlsEl.querySelector('[data-role="beat-input"]');
        const decoded = decodeRemixSeed(inp ? inp.value : '');
        if (!decoded || decoded.type !== 'beat') {
          seedErr = true;
          seedMsg = tr('lab.synth-beat-lab.seed_invalid', 'Invalid beat seed — check the full TRANA-BEAT1 code.');
          renderControls();
          return;
        }
        bpm = decoded.bpm;
        activePreset = decoded.preset || 'remix';
        tracks = decoded.tracks.map((r) => r.slice());
        seedErr = false;
        seedMsg = tr('lab.synth-beat-lab.seed_loaded', 'Loaded remix beat ({bpm} BPM)! Press Play!', { bpm });
        playing = true;
        currentStep = -1;
        stepAcc = 1;
        SFX2.win();
        showMiniToast(`🎵 ${seedMsg}`);
        renderControls();
      }
    });

    rt.canvas.addEventListener('pointerdown', () => {
      playing = !playing;
      if (playing) { currentStep = -1; stepAcc = 1; }
      renderControls();
    });

    rt.onReset(() => {
      playing = false;
      currentStep = -1;
      customEdits = 0;
      barsPlayedAfterEdit = 0;
      mutedTracks = [false, false, false, false, false, false];
      loadPreset('phonk');
    });
    rt.onLangChange(renderControls);
    renderControls();

    rt.onFrame((ctx, w, h, dt, t) => {
      // Advance 16th-note clock cleanly
      if (playing) {
        const stepDur = 60 / bpm / 4;
        stepAcc += dt;
        if (stepAcc >= stepDur) {
          stepAcc -= stepDur;
          triggerStep((currentStep + 1) % 16);
        }
      }

      // Decay visualizer energies smoothly
      kickPulse = Math.max(0, kickPulse - dt * 3.8);
      for (let i = 0; i < 6; i++) trackEnergy[i] = Math.max(0, trackEnergy[i] - dt * 3.4);
      for (let s = 0; s < 16; s++) colEnergy[s] = Math.max(0, colEnergy[s] - dt * 2.6);
      wavePhase += dt * (playing ? bpm * 0.14 : 3.5);

      // Dark synth studio backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070910');
      bg.addColorStop(1, '#100c18');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 16 glowing step columns
      const padX = 18;
      const colW = (w - padX * 2) / 16;
      for (let s = 0; s < 16; s++) {
        const x = padX + s * colW;
        const isPlay = s === currentStep && playing;
        const activeCount = tracks.reduce((acc, row, trk) => acc + (!mutedTracks[trk] && row[s] ? 1 : 0), 0);
        const barH = (activeCount / 6) * (h * 0.42) + colEnergy[s] * 38;
        ctx.fillStyle = isPlay ? 'rgba(245, 165, 36, 0.24)' : 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(x + 2, h - 18 - barH, colW - 4, barH);
        if (isPlay) {
          ctx.fillStyle = '#f5a524';
          ctx.fillRect(x + 2, h - 14, colW - 4, 4);
        }
      }

      // Central 808 + Cowbell Pulse Orb
      const cx = w * 0.5;
      const cy = h * 0.46;
      const orbR = 34 + kickPulse * 24 + trackEnergy[3] * 14;
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, orbR * 2.2);
      glow.addColorStop(0, trackEnergy[3] > 0.3 ? 'rgba(167,139,250,0.65)' : 'rgba(245,165,36,0.58)');
      glow.addColorStop(0.55, 'rgba(56,189,248,0.18)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = trackEnergy[3] > 0.25 ? '#a78bfa' : '#f5a524';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.stroke();

      // Live glowing oscilloscope waveform ribbon across full canvas
      const totalAmp = trackEnergy.reduce((a, b) => a + b, 0);
      ctx.save();
      ctx.strokeStyle = '#9bd16b';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#9bd16b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 5) {
        const nx = x / w;
        const env = Math.sin(nx * Math.PI);
        const y =
          cy +
          Math.sin(nx * 18 + wavePhase) * (10 + totalAmp * 18) * env +
          Math.sin(nx * 42 - wavePhase * 1.8) * (4 + trackEnergy[3] * 20 + trackEnergy[5] * 14) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Track energy pills on top-center
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = playing ? '#fde047' : '#9aa097';
      ctx.fillText(
        playing ? `● PLAYING · STEP ${currentStep + 1}/16 · ${bpm} BPM` : `⏸ TAP CANVAS OR PLAY · ${bpm} BPM`,
        cx,
        h - 26
      );

      rt.setHudLeft(
        `PRESET: ${activePreset.toUpperCase()} · ${bpm} BPM\n` +
        `STEP: ${playing ? currentStep + 1 : '-'}/16 · EDITS: ${customEdits}`
      );
    });
  }

  // --------------------------------------------------------------------------
  // V2 Factory Dispatch & Seamless window.TranaLabs Plugin Attachment
  // --------------------------------------------------------------------------
  const V2_BUILDERS = {
    'tnt-voxel-arena': initTntVoxelArena,
    'fpv-drone-race': initFpvDroneRace,
    'game-maker-studio': initGameMakerStudio,
    'synth-beat-lab': initSynthBeatLab,
  };

  function v2List() {
    return V2_LABS_BASE.map(localizedLabMeta);
  }

  function v2GetById(labId) {
    const found = V2_LABS_BASE.find((m) => m.id === labId);
    return found ? localizedLabMeta(found) : null;
  }

  function v2Unmount(containerEl) {
    if (!containerEl) return;
    const prev = v2MountedHandles.get(containerEl);
    if (prev) prev.unmount();
  }

  function v2Mount(containerEl, labId, callbacks = {}) {
    if (!containerEl || typeof containerEl !== 'object') {
      throw new Error('TranaLabsV2.mount requires a valid DOM container element');
    }
    const baseMeta = V2_LABS_BASE.find((m) => m.id === labId);
    const builder = V2_BUILDERS[labId];
    if (!baseMeta || !builder) {
      throw new Error(`TranaLabsV2.mount: unknown v2 labId "${labId}"`);
    }
    v2Unmount(containerEl);
    const rt = createV2Runtime(containerEl, baseMeta, callbacks || {});
    v2MountedHandles.set(containerEl, rt.handle);
    builder(rt, callbacks || {});
    rt.start();
    return rt.handle;
  }

  function getCinemaExtraByCode(codeOrInput) {
    let code = '';
    if (typeof codeOrInput === 'string') {
      code = codeOrInput.replace(/^cinema-/, '').padStart(2, '0');
    } else if (codeOrInput && typeof codeOrInput === 'object') {
      code = String(codeOrInput.code || (codeOrInput.media_id || '').replace(/^cinema-/, '') || '').padStart(2, '0');
    }
    const found = CINEMA_CATALOG_EXTRA.find((ep) => ep.code === code);
    return found ? localizedCinemaExtra(found) : null;
  }

  function attachToTranaLabs(target) {
    const host = target || (typeof window !== 'undefined' ? window.TranaLabs : null);
    if (!host) {
      // Standalone creation if feed_labs.js is not loaded yet
      if (typeof window !== 'undefined') {
        window.TranaLabs = {
          version: '2.0.0',
          __v2Patched: true,
          list: v2List,
          getById: v2GetById,
          mount: v2Mount,
          unmount: v2Unmount,
          setMuted: setAudioMuted,
          isMuted: isAudioMuted,
          cinemaCatalog: () => CINEMA_CATALOG_EXTRA.map(localizedCinemaExtra),
          openCinemaTheater: () => null,
          closeCinemaTheater: () => {},
          encodeRemixSeed,
          decodeRemixSeed,
          v2: TranaLabsV2,
        };
      }
      return;
    }
    if (host.__v2Patched) return;

    const baseList = typeof host.list === 'function' ? host.list.bind(host) : () => [];
    const baseGetById = typeof host.getById === 'function' ? host.getById.bind(host) : () => null;
    const baseMount = typeof host.mount === 'function' ? host.mount.bind(host) : null;
    const baseUnmount = typeof host.unmount === 'function' ? host.unmount.bind(host) : () => {};
    const baseCinemaCatalog = typeof host.cinemaCatalog === 'function' ? host.cinemaCatalog.bind(host) : () => [];
    const baseOpenCinema = typeof host.openCinemaTheater === 'function' ? host.openCinemaTheater.bind(host) : null;

    host.version = '2.0.0';
    host.__v2Patched = true;

    host.list = function () {
      const seen = new Set();
      const out = [];
      const baseItems = baseList();
      for (let i = 0; i < baseItems.length; i++) {
        const item = { ...baseItems[i] };
        // Apply bilingual translation seamlessly to base 6 labs too!
        item.title = tr(`lab.${item.id}.title`, item.title);
        item.shortTitle = tr(`lab.${item.id}.short`, item.shortTitle);
        item.subtitle = tr(`lab.${item.id}.hook`, item.subtitle);
        seen.add(item.id);
        out.push(item);
      }
      const extras = v2List();
      for (let j = 0; j < extras.length; j++) {
        if (!seen.has(extras[j].id)) out.push(extras[j]);
      }
      return out;
    };

    host.getById = function (labId) {
      if (V2_BUILDERS[labId]) return v2GetById(labId);
      const base = baseGetById(labId);
      if (!base) return null;
      return {
        ...base,
        title: tr(`lab.${base.id}.title`, base.title),
        shortTitle: tr(`lab.${base.id}.short`, base.shortTitle),
        subtitle: tr(`lab.${base.id}.hook`, base.subtitle),
      };
    };

    host.unmount = function (containerEl) {
      v2Unmount(containerEl);
      baseUnmount(containerEl);
    };

    host.mount = function (containerEl, labId, callbacks) {
      if (V2_BUILDERS[labId]) {
        baseUnmount(containerEl);
        return v2Mount(containerEl, labId, callbacks);
      }
      v2Unmount(containerEl);
      if (!baseMount) throw new Error(`TranaLabs.mount: unknown labId "${labId}"`);
      return baseMount(containerEl, labId, callbacks);
    };

    host.cinemaCatalog = function () {
      const byCode = new Map();
      const baseEps = baseCinemaCatalog();
      for (let i = 0; i < baseEps.length; i++) {
        const ep = { ...baseEps[i], sv_dub_available: true };
        ep.title = tr(`cinema.${ep.code}.title`, ep.title);
        ep.hook = tr(`cinema.${ep.code}.hook`, ep.hook || ep.description);
        byCode.set(String(ep.code).padStart(2, '0'), ep);
      }
      for (let j = 0; j < CINEMA_CATALOG_EXTRA.length; j++) {
        const ep = localizedCinemaExtra(CINEMA_CATALOG_EXTRA[j]);
        byCode.set(ep.code, ep);
      }
      return Array.from(byCode.values()).sort((a, b) => Number(a.code) - Number(b.code));
    };

    host.openCinemaTheater = function (epInput, callbacks) {
      const extra = getCinemaExtraByCode(epInput);
      const merged = extra
        ? (typeof epInput === 'object' && epInput ? { ...extra, ...epInput, title: epInput.title || extra.title, chapters: (epInput.chapters && epInput.chapters.length) ? epInput.chapters : extra.chapters } : extra)
        : epInput;
      return baseOpenCinema ? baseOpenCinema(merged, callbacks) : null;
    };

    host.encodeRemixSeed = encodeRemixSeed;
    host.decodeRemixSeed = decodeRemixSeed;
    host.v2 = TranaLabsV2;
  }

  const TranaLabsV2 = {
    version: '2.0.0',
    labs: V2_LABS_BASE.map((m) => ({ ...m })),
    list: v2List,
    getById: v2GetById,
    mount: v2Mount,
    unmount: v2Unmount,
    encodeRemixSeed,
    decodeRemixSeed,
    cinemaCatalogExtra: CINEMA_CATALOG_EXTRA.map((ep) => ({ ...ep })),
    getCinemaExtra: getCinemaExtraByCode,
    attachToTranaLabs,
  };

  if (typeof window !== 'undefined') {
    window.TranaLabsV2 = TranaLabsV2;
    attachToTranaLabs(window.TranaLabs);
    // Guard against reverse script load order (feed_labs_v2.js loaded before feed_labs.js)
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => attachToTranaLabs(window.TranaLabs), { once: true });
    }
  } else if (typeof globalThis !== 'undefined') {
    globalThis.TranaLabsV2 = TranaLabsV2;
  }
})();
