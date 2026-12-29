/* ==========================================================================
   window.TranaLabs — 6 Interactive 60 FPS Playable Mini-Labs + 3D Cinema Theater
   Zero external dependencies · Pure ES2020 + HTML5 Canvas + Web Audio API
   Auto-pauses off-screen via IntersectionObserver · Desktop + Mobile Touch
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_MUTE_KEY = 'trana.labs.sfx.muted';
  const mountedHandles = new WeakMap();
  const muteListeners = new Set();

  // --------------------------------------------------------------------------
  // Utilities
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

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function safeCall(fn, ...args) {
    if (typeof fn === 'function') {
      try {
        return fn(...args);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[TranaLabs] callback error:', err);
        }
      }
    }
    return undefined;
  }

  // --------------------------------------------------------------------------
  // Web Audio API Synthesized Game SFX Engine (zero external assets)
  // --------------------------------------------------------------------------
  let audioCtx = null;
  let sfxMuted = false;
  try {
    sfxMuted = localStorage.getItem(STORAGE_MUTE_KEY) === '1';
  } catch (_) {}

  function ensureAudio() {
    if (sfxMuted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function setMuted(val) {
    sfxMuted = Boolean(val);
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, sfxMuted ? '1' : '0');
    } catch (_) {}
    muteListeners.forEach((fn) => safeCall(fn, sfxMuted));
    return sfxMuted;
  }

  function isMuted() {
    return sfxMuted;
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoise(duration, cutoff = 900, gainPeak = 0.16, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    g.gain.setValueAtTime(gainPeak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  const SFX = {
    tap() {
      playTone(460, 620, 0.07, 'triangle', 0.11);
    },
    drop(speed = 1) {
      const f = clamp(120 + speed * 14, 110, 260);
      playTone(f, 58, 0.08, 'sine', clamp(0.04 + speed * 0.015, 0.04, 0.13));
    },
    smash() {
      playTone(170, 38, 0.34, 'sawtooth', 0.18);
      playNoise(0.28, 1200, 0.19);
    },
    ignite() {
      playTone(95, 220, 0.32, 'sawtooth', 0.13);
      playNoise(0.45, 750, 0.16);
    },
    stage() {
      playTone(300, 140, 0.12, 'square', 0.11);
      playTone(620, 880, 0.16, 'triangle', 0.12, 0.06);
    },
    spark() {
      playNoise(0.22, 3400, 0.2);
      playTone(880, 120, 0.2, 'sawtooth', 0.16);
    },
    tick() {
      playTone(540, 420, 0.04, 'triangle', 0.07);
    },
    cash() {
      playTone(880, 880, 0.07, 'sine', 0.11, 0);
      playTone(1318, 1318, 0.13, 'triangle', 0.13, 0.06);
    },
    jump(strength = 1) {
      const top = clamp(320 + strength * 220, 320, 860);
      playTone(190, top, 0.18, 'sine', 0.14);
    },
    land() {
      playTone(125, 55, 0.09, 'triangle', 0.12);
    },
    win() {
      playTone(523.25, 523.25, 0.14, 'triangle', 0.14, 0.0);
      playTone(659.25, 659.25, 0.14, 'triangle', 0.14, 0.09);
      playTone(783.99, 783.99, 0.16, 'triangle', 0.14, 0.18);
      playTone(1174.66, 1174.66, 0.34, 'triangle', 0.17, 0.27);
    },
    fail() {
      playTone(300, 180, 0.18, 'sawtooth', 0.11, 0);
      playTone(180, 110, 0.25, 'sawtooth', 0.1, 0.14);
    },
  };

  // --------------------------------------------------------------------------
  // Reusable Particle, Shockwave & Floating-Text FX System
  // --------------------------------------------------------------------------
  function createFX() {
    const particles = [];
    const rings = [];
    const popups = [];
    let shake = 0;

    function addShake(amount) {
      shake = Math.min(18, Math.max(shake, amount));
    }

    function burst(x, y, count, colors, opts = {}) {
      const minSpd = opts.minSpeed ?? 50;
      const maxSpd = opts.maxSpeed ?? 240;
      const grav = opts.gravity ?? 260;
      const lifeMin = opts.lifeMin ?? 0.4;
      const lifeMax = opts.lifeMax ?? 0.95;
      const sizeMin = opts.sizeMin ?? 2.5;
      const sizeMax = opts.sizeMax ?? 6;
      const angleBase = opts.angleBase ?? 0;
      const spread = opts.spread ?? Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const ang = angleBase + (Math.random() - 0.5) * spread;
        const spd = lerp(minSpd, maxSpd, Math.random());
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          g: grav,
          life: lerp(lifeMin, lifeMax, Math.random()),
          maxLife: 1,
          size: lerp(sizeMin, sizeMax, Math.random()),
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
          shape: opts.shape || 'rect',
        });
        particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
      }
      if (particles.length > 360) particles.splice(0, particles.length - 360);
    }

    function confetti(w, h) {
      const palette = ['#f5a524', '#9bd16b', '#5c9ef5', '#f06565', '#c084fc', '#fde047'];
      burst(w * 0.28, h * 0.35, 34, palette, { minSpeed: 90, maxSpeed: 290, gravity: 280, lifeMin: 0.9, lifeMax: 1.7, sizeMin: 4, sizeMax: 8 });
      burst(w * 0.72, h * 0.35, 34, palette, { minSpeed: 90, maxSpeed: 290, gravity: 280, lifeMin: 0.9, lifeMax: 1.7, sizeMin: 4, sizeMax: 8 });
    }

    function ring(x, y, maxR, color = '#f5a524') {
      rings.push({ x, y, r: 8, maxR, color, life: 0.45, maxLife: 0.45 });
    }

    function popup(x, y, text, color = '#f5a524') {
      popups.push({ x, y, text, color, life: 1.25, maxLife: 1.25, vy: -34 });
    }

    function update(dt) {
      if (shake > 0) shake = Math.max(0, shake - dt * 36);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        r.r = lerp(r.maxR, 8, r.life / r.maxLife);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const m = popups[i];
        m.life -= dt;
        if (m.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        m.y += m.vy * dt;
      }
    }

    function applyShake(ctx) {
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }
    }

    function draw(ctx) {
      for (const r of rings) {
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
      for (const p of particles) {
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
      for (const m of popups) {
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
  // Lab Metadata Catalog (6 Playable 60 FPS Labs)
  // --------------------------------------------------------------------------
  const LABS_META = [
    {
      id: 'voxel-physics',
      title: 'Smash a 3D-Style Voxel Tower — Live 60 FPS Physics',
      shortTitle: 'Voxel Physics Smash',
      subtitle: 'Tap to drop glowing 2.5D voxels, warp gravity from Zero-G to Jupiter, and trigger a shockwave smash.',
      topic: 'Build Games',
      badge: '60 FPS PHYSICS LAB',
      xp: 80,
      accent: 'amber',
      difficulty: 'Hands-On',
      durationLabel: '2 min sandbox',
      winGoal: 'Drop 3+ blocks & trigger Shockwave Smash',
      controlsHint: 'Tap canvas to drop voxels · Drag Gravity & Bounce · Smash!',
      kindlyPrompt: 'How do 3D games like Minecraft compute gravity, collisions, and shockwaves at 60 frames per second?',
      foremanPrompt: 'Build a custom 3D voxel physics mini-game on ce://trana',
      relatedCinema: '07',
    },
    {
      id: 'rocket-orbit',
      title: 'Escape Earth Gravity — Rocket Thrust Lab',
      shortTitle: 'Rocket Orbit Lab',
      subtitle: 'Balance thrust, fuel mass, and rocket staging to break past the 100 km Kármán line into 200 km orbit.',
      topic: 'AI & Math',
      badge: 'ORBITAL MECHANICS',
      xp: 100,
      accent: 'cobalt',
      difficulty: 'Challenge',
      durationLabel: '3 min mission',
      winGoal: 'Reach 200 km stable orbit',
      controlsHint: 'Tune Thrust, Fuel & Stage Split · Hit LAUNCH',
      kindlyPrompt: 'Why do real rockets drop empty booster stages mid-flight, and what does Thrust-to-Weight Ratio (TWR) mean?',
      foremanPrompt: 'Build an interactive orbital rocket mission simulator on ce://',
      relatedCinema: '08',
    },
    {
      id: 'robot-pwm',
      title: 'Overclock a Robot Wheel Without Blowing the Fuse',
      shortTitle: 'Robot PWM Overclock',
      subtitle: 'Dial Voltage, Resistance, and PWM Duty on a live oscilloscope to hit 220+ RPM without tripping the 3.0 A fuse.',
      topic: 'Robotics & Electronics',
      badge: 'ELECTRONICS BENCH',
      xp: 75,
      accent: 'live',
      difficulty: 'Hands-On',
      durationLabel: '2 min circuit',
      winGoal: 'Hit >= 220 RPM while keeping I <= 2.5 A',
      controlsHint: 'Watch Ohm’s Law I = V/R and the live PWM wave',
      kindlyPrompt: 'How does Pulse-Width Modulation (PWM) control robot motor speed cleanly without wasting energy as heat?',
      foremanPrompt: 'Design a real low-cost COTS robot rover controller using PWM & KiCad',
      relatedCinema: '07',
    },
    {
      id: 'weekend-biz',
      title: '$0 to First $500 Weekend Business Simulator',
      shortTitle: 'Weekend Business Sim',
      subtitle: 'Pick a real starter venture, tune price vs. craft quality, and run a 7-day launch with live customer reactions.',
      topic: 'Start a Business',
      badge: 'STARTUP SIMULATOR',
      xp: 120,
      accent: 'amber',
      difficulty: 'Builder',
      durationLabel: '3 min launch',
      winGoal: 'Clear $250+ net profit in a 7-day launch',
      controlsHint: 'Pick venture · Balance price & quality · Launch 7-day test',
      kindlyPrompt: 'How do I validate a real weekend business idea and get my first 10 paying customers safely?',
      foremanPrompt: 'Launch a real weekend micro-business storefront on ce://',
      relatedCinema: '11',
    },
    {
      id: 'ai-gradient',
      title: 'Train an AI Brain Live — Gradient Descent',
      shortTitle: 'AI Gradient Descent',
      subtitle: 'Drop an AI weight marble onto a neural loss landscape and tune learning rate to reach the global minimum.',
      topic: 'AI & Math',
      badge: 'LIVE AI TRAINING',
      xp: 90,
      accent: 'violet',
      difficulty: 'Visual Math',
      durationLabel: '2 min training',
      winGoal: 'Converge AI marble to Global Minimum (Loss < 0.08)',
      controlsHint: 'Tap curve to drop marble · Tune Learning Rate · Auto-Train!',
      kindlyPrompt: 'How does gradient descent actually train modern AI brains, and why does too high a learning rate explode?',
      foremanPrompt: 'Build a visual neural-network playground in Blood & Canvas on ce://',
      relatedCinema: '08',
    },
    {
      id: 'planet-gravity',
      title: 'How High Can You Jump on All 8 Planets?',
      shortTitle: '8-Planet Gravity Jump',
      subtitle: 'Jump across Mercury, Mars, Earth, Jupiter, Saturn, Uranus, and Neptune with real gravitational physics.',
      topic: 'AI & Math',
      badge: 'SOLAR SYSTEM LAB',
      xp: 75,
      accent: 'cobalt',
      difficulty: 'Explorer',
      durationLabel: '2 min explore',
      winGoal: 'Jump & compare heights on 3+ planets',
      controlsHint: 'Pick a planet · Tap JUMP or Spacebar · Compare arcs!',
      kindlyPrompt: 'Why is gravity 2.5x stronger on Jupiter than Earth, and what would it feel like to play sports on Mars?',
      foremanPrompt: 'Create an 8-planet interactive physics explorer linked to Cinema Ep 12',
      relatedCinema: '12',
    },
  ];

  // Fallback catalog for Cinema Episodes 07..12 (merges seamlessly with server state.media)
  const CINEMA_CATALOG = {
    '07': {
      code: '07',
      title: '1 Human vs 1,000,000 Robots in 24 Hours',
      description: 'Interactive 3D cinema episode 07 — one shovel, one flipped map, a million machines, and the power of verified decisions.',
      duration_s: 865,
      xp: 120,
      chapters: [
        { start_s: 0, title: 'The Yellow Bucket' },
        { start_s: 241, title: 'The First Minute' },
        { start_s: 459, title: 'A Better Mistake' },
        { start_s: 624, title: 'One Answer' },
        { start_s: 762, title: 'The Last Street' },
      ],
    },
    '08': {
      code: '08',
      title: 'From a Tiny House to a Machine Bigger Than the Sun',
      description: 'Interactive 3D cinema episode 08 — Dyson swarms, orbital mechanics, megastructures, and civilizational energy scale.',
      duration_s: 973,
      xp: 120,
      chapters: [
        { start_s: 0, title: '1. Dyson Swarm Basics' },
        { start_s: 340, title: '2. Orbital Mechanics & Materials' },
        { start_s: 710, title: '3. Energy Abundance for Humanity' },
      ],
    },
    '09': {
      code: '09',
      title: 'What If All 8 Billion of Us Lived in ONE Building?',
      description: 'Interactive 3D cinema episode 09 — megastructure architecture, elevators, cooling, and human-scale design.',
      duration_s: 920,
      xp: 120,
      chapters: [
        { start_s: 0, title: '1. The Cube That Holds Everyone' },
        { start_s: 310, title: '2. Elevators, Heat & Sunlight' },
        { start_s: 640, title: '3. Cities Built for Humans' },
      ],
    },
    '10': {
      code: '10',
      title: '1,000 Years With Humans vs 1,000 Years Without Us',
      description: 'Interactive 3D cinema episode 10 — deep time, entropy, ecosystems, and what endures across a millennium.',
      duration_s: 960,
      xp: 120,
      chapters: [
        { start_s: 0, title: '1. The First Century' },
        { start_s: 340, title: '2. Rewilding & Memory' },
        { start_s: 680, title: '3. A 1,000-Year Horizon' },
      ],
    },
    '11': {
      code: '11',
      title: 'What Could 8 Billion People Build in 24 Hours?',
      description: 'Interactive 3D cinema episode 11 — coordination, bottlenecks, open tools, and what humanity can accomplish together.',
      duration_s: 910,
      xp: 120,
      chapters: [
        { start_s: 0, title: '1. The 24-Hour Coordination Problem' },
        { start_s: 320, title: '2. Multiplying Builders With Tools' },
        { start_s: 630, title: '3. Shipping Together' },
      ],
    },
    '12': {
      code: '12',
      title: 'What Would a City Look Like on Every Planet?',
      description: 'Interactive 3D cinema episode 12 — planetary engineering, gravity, pressure domes, and cloud cities across all 8 planets.',
      duration_s: 1028,
      xp: 120,
      chapters: [
        { start_s: 0, title: '1. Mercury to Mars: Gravity & Thermal Loads' },
        { start_s: 480, title: '2. Gas Giant Cloud Cities' },
        { start_s: 810, title: '3. Designing Habitats From First Principles' },
      ],
    },
  };

  // --------------------------------------------------------------------------
  // Shared Lab Host Shell Builder + Auto-Pause rAF Loop
  // --------------------------------------------------------------------------
  function createLabRuntime(containerEl, meta, callbacks) {
    const cleanups = [];
    const fx = createFX();

    containerEl.innerHTML = `
      <div class="tlab-shell" data-lab-id="${esc(meta.id)}" tabindex="0">
        <div class="tlab-head">
          <div class="tlab-title-group">
            <div class="tlab-eyebrow-row">
              <span class="tlab-badge">${esc(meta.badge)}</span>
              <span class="tlab-badge tlab-badge-live">+${meta.xp} XP</span>
              <span class="tlab-badge tlab-badge-muted" data-role="fps-pill">60 FPS</span>
            </div>
            <h3 class="tlab-title">${esc(meta.title)}</h3>
          </div>
          <div class="tlab-head-actions">
            <button type="button" class="tlab-icon-btn" data-role="mute-btn" title="Toggle synthesized game sound">${sfxMuted ? '🔇 Muted' : '🔊 SFX'}</button>
            <button type="button" class="tlab-icon-btn" data-role="reset-btn" title="Reset sandbox">↺ Reset</button>
            <button type="button" class="tlab-icon-btn tlab-btn-kindly" data-role="kindly-btn" title="Ask Kindly AI how this works">✨ Ask Kindly</button>
          </div>
        </div>
        <div class="tlab-win-banner" data-role="win-banner">
          <div class="tlab-win-text">
            <span class="tlab-xp-chip" data-role="win-xp">+${meta.xp} XP</span>
            <span data-role="win-msg">Challenge Complete!</span>
          </div>
          <span class="tlab-badge tlab-badge-live">MASTERED ✓</span>
        </div>
        <div class="tlab-stage" data-role="stage">
          <canvas class="tlab-canvas" data-role="canvas"></canvas>
          <div class="tlab-stage-hud">
            <div class="tlab-hud-box" data-role="hud-left"></div>
            <div class="tlab-hud-mission" data-role="hud-mission">${esc(meta.winGoal)}</div>
          </div>
          <div class="tlab-pause-chip" data-role="pause-chip" hidden>PAUSED</div>
        </div>
        <div class="tlab-controls" data-role="controls"></div>
      </div>
    `;

    const shell = containerEl.querySelector('.tlab-shell');
    const stage = shell.querySelector('[data-role="stage"]');
    const canvas = shell.querySelector('[data-role="canvas"]');
    const ctx = canvas.getContext('2d');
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
    let height = 320;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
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

    function syncMuteLabel(mutedNow) {
      muteBtn.textContent = mutedNow ? '🔇 Muted' : '🔊 SFX';
    }
    muteListeners.add(syncMuteLabel);
    cleanups.push(() => muteListeners.delete(syncMuteLabel));

    muteBtn.addEventListener('click', () => {
      const next = !isMuted();
      setMuted(next);
      if (!next) SFX.tap();
    });

    kindlyBtn.addEventListener('click', () => {
      SFX.tap();
      safeCall(callbacks.onAskKindly, {
        labId: meta.id,
        topic: meta.topic,
        title: meta.title,
        question: meta.kindlyPrompt,
      });
    });

    resetBtn.addEventListener('click', () => {
      SFX.tap();
      fx.clear();
      safeCall(onResetCb);
    });

    function resize() {
      const rect = stage.getBoundingClientRect();
      const nextW = Math.max(260, Math.round(rect.width || 640));
      const nextH = Math.max(220, Math.round(rect.height || 320));
      dpr = Math.min(2, window.devicePixelRatio || 1);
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
    } else {
      window.addEventListener('resize', resize);
      cleanups.push(() => window.removeEventListener('resize', resize));
    }

    function shouldRun() {
      return !destroyed && !manualPaused && visible && !document.hidden && containerEl.isConnected;
    }

    function kickLoop() {
      if (rafId || !shouldRun()) return;
      pauseChip.hidden = true;
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!destroyed) {
        pauseChip.hidden = false;
        fpsPill.textContent = 'IDLE';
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
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.applyShake(ctx);
      if (onFrameCb) onFrameCb(ctx, width, height, dt, ts / 1000);
      fx.draw(ctx);
      ctx.restore();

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

    function onVisChange() {
      if (document.hidden) stopLoop();
      else kickLoop();
    }
    document.addEventListener('visibilitychange', onVisChange);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVisChange));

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
      fx.popup(width * 0.5, height * 0.36, `+${xp} XP!`, '#9bd16b');
      SFX.win();
      safeCall(callbacks.onSolve, xp, message);
    }

    function getCanvasPoint(ev) {
      const rect = canvas.getBoundingClientRect();
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * width,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * height,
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
      if (mountedHandles.get(containerEl) === handle) {
        mountedHandles.delete(containerEl);
      }
    }

    const handle = {
      labId: meta.id,
      unmount,
      pause() {
        manualPaused = true;
        stopLoop();
      },
      resume() {
        manualPaused = false;
        kickLoop();
      },
      reset() {
        fx.clear();
        safeCall(onResetCb);
      },
      isSolved() {
        return solved;
      },
    };

    const rt = {
      shell,
      stage,
      canvas,
      ctx,
      hudLeft,
      hudMission,
      controlsEl,
      fx,
      handle,
      get width() { return width; },
      get height() { return height; },
      get solved() { return solved; },
      setHudLeft(text) { hudLeft.textContent = text; },
      setMission(text) { if (!solved) hudMission.textContent = text; },
      markSolved,
      getCanvasPoint,
      addCleanup,
      onFrame(fn) { onFrameCb = fn; kickLoop(); },
      onResize(fn) { onResizeCb = fn; },
      onReset(fn) { onResetCb = fn; },
      start() { kickLoop(); },
    };

    return rt;
  }

  // ==========================================================================
  // LAB 1: voxel-physics — Smash a 3D-Style Voxel Tower (Live 60 FPS Physics)
  // ==========================================================================
  function initVoxelPhysics(rt) {
    const MATERIALS = [
      { id: 'stone', name: 'Stone', top: '#a7b2bf', front: '#7c8794', side: '#55606d', glow: '#cbd5e1', mass: 1.25 },
      { id: 'amber', name: 'Amber', top: '#ffd06b', front: '#f5a524', side: '#b87209', glow: '#fde047', mass: 1.0 },
      { id: 'emerald', name: 'Emerald', top: '#9be79c', front: '#4dc96d', side: '#238241', glow: '#9bd16b', mass: 0.95 },
      { id: 'obsidian', name: 'Obsidian', top: '#b79cff', front: '#7255c7', side: '#402c80', glow: '#c4b5fd', mass: 1.45 },
    ];

    let gravity = 9.8;
    let bounce = 0.48;
    let selectedMat = -1; // -1 = auto cycle
    let matCycle = 0;
    let blocks = [];
    let droppedCount = 0;
    let smashCount = 0;
    let collisionCount = 0;
    let maxSpeed = 0;
    let towerPeakM = 0;

    const BLOCK_SIZE = 32;
    const DEPTH = 10;
    const PX_PER_M = 34;

    function groundY() {
      return rt.height - 34;
    }

    function createBlock(x, y, matIdx, vx = 0, vy = 0) {
      const mat = MATERIALS[matIdx % MATERIALS.length];
      return {
        x,
        y,
        vx,
        vy,
        size: BLOCK_SIZE,
        rot: 0,
        vr: 0,
        mat,
        trail: [],
        flash: 0,
      };
    }

    function buildTower() {
      blocks = [];
      const cx = rt.width * 0.5;
      const gY = groundY();
      const s = BLOCK_SIZE;
      const rows = [5, 4, 3, 2, 1];
      let idx = 0;
      for (let r = 0; r < rows.length; r++) {
        const count = rows[r];
        const rowW = count * (s + 2);
        const startX = cx - rowW * 0.5 + s * 0.5 + 1;
        const y = gY - s * 0.5 - r * (s + 1);
        for (let c = 0; c < count; c++) {
          blocks.push(createBlock(startX + c * (s + 2), y, (idx + r) % MATERIALS.length));
          idx++;
        }
      }
      collisionCount = 0;
      rt.fx.popup(cx, gY - rows.length * s - 14, 'TOWER READY!', '#f5a524');
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-formula-bar" data-role="formula"></div>
      <div class="tlab-sliders">
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Gravity (g)</span><span class="tlab-slider-val" data-role="g-val">9.8 m/s² (Earth)</span></span>
          <input class="tlab-range" type="range" min="0" max="25" step="0.2" value="9.8" data-role="g-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Bounce (e)</span><span class="tlab-slider-val" data-role="b-val">0.48</span></span>
          <input class="tlab-range" type="range" min="0.1" max="0.95" step="0.01" value="0.48" data-role="b-slider">
        </label>
      </div>
      <div class="tlab-pill-row" data-role="mat-pills">
        <button type="button" class="tlab-choice-pill active" data-mat="-1">🎲 Auto Mix</button>
        ${MATERIALS.map((m, i) => `<button type="button" class="tlab-choice-pill" data-mat="${i}"><span class="tlab-swatch" style="background:${m.front}"></span>${m.name}</button>`).join('')}
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-primary" data-role="smash-btn">💥 Shockwave Smash</button>
        <button type="button" class="tlab-btn" data-role="drop-btn">🧱 Drop Voxel</button>
        <button type="button" class="tlab-btn" data-role="rebuild-btn">🏗 Rebuild Tower</button>
      </div>
    `;

    const formulaEl = rt.controlsEl.querySelector('[data-role="formula"]');
    const gSlider = rt.controlsEl.querySelector('[data-role="g-slider"]');
    const gVal = rt.controlsEl.querySelector('[data-role="g-val"]');
    const bSlider = rt.controlsEl.querySelector('[data-role="b-slider"]');
    const bVal = rt.controlsEl.querySelector('[data-role="b-val"]');
    const smashBtn = rt.controlsEl.querySelector('[data-role="smash-btn"]');
    const dropBtn = rt.controlsEl.querySelector('[data-role="drop-btn"]');
    const rebuildBtn = rt.controlsEl.querySelector('[data-role="rebuild-btn"]');

    function gravityTag(g) {
      if (g <= 0.3) return 'Zero-G!';
      if (g < 2.2) return 'Moon';
      if (g < 5.0) return 'Mars';
      if (g < 12.5) return 'Earth';
      if (g < 19.0) return 'Heavy';
      return 'Jupiter!';
    }

    function updateMissionText() {
      if (rt.solved) return;
      rt.setMission(`Mission: Drop ${Math.min(3, droppedCount)}/3 voxels · Smash ${Math.min(1, smashCount)}/1`);
    }

    function checkWin() {
      if (!rt.solved && droppedCount >= 3 && (smashCount >= 1 || towerPeakM >= 5.5)) {
        rt.markSolved(80, 'Mastered 60 FPS Physics Loop!');
      }
    }

    function dropAt(x, y) {
      const matIdx = selectedMat >= 0 ? selectedMat : matCycle++;
      const clampedX = clamp(x, 24, rt.width - 24);
      const clampedY = clamp(y, 24, groundY() - 22);
      const b = createBlock(clampedX, clampedY, matIdx, (Math.random() - 0.5) * 35, gravity < 0.5 ? 60 : 0);
      b.flash = 1;
      blocks.push(b);
      if (blocks.length > 42) blocks.shift();
      droppedCount++;
      SFX.tap();
      rt.fx.burst(clampedX, clampedY, 8, [b.mat.top, b.mat.glow, '#ffffff'], { minSpeed: 30, maxSpeed: 110, gravity: 90, lifeMin: 0.2, lifeMax: 0.45, sizeMin: 2, sizeMax: 4 });
      updateMissionText();
      checkWin();
    }

    function triggerSmash(originX, originY) {
      const cx = originX ?? rt.width * 0.5;
      const cy = originY ?? groundY() - 26;
      smashCount++;
      SFX.smash();
      rt.fx.addShake(11);
      rt.fx.ring(cx, cy, Math.max(rt.width, rt.height) * 0.55, '#f5a524');
      rt.fx.ring(cx, cy, Math.max(rt.width, rt.height) * 0.34, '#9bd16b');
      rt.fx.burst(cx, cy, 42, ['#f5a524', '#fde047', '#f06565', '#9bd16b', '#ffffff'], {
        minSpeed: 110,
        maxSpeed: 380,
        gravity: 220,
        lifeMin: 0.35,
        lifeMax: 0.85,
        sizeMin: 3,
        sizeMax: 6,
      });
      rt.fx.popup(cx, cy - 28, '💥 SHOCKWAVE!', '#fde047');

      for (const b of blocks) {
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.max(24, Math.hypot(dx, dy));
        const power = clamp(180000 / (dist + 70), 210, 680) / b.mat.mass;
        const nx = dx / dist;
        const ny = dy / dist;
        b.vx += nx * power + (Math.random() - 0.5) * 90;
        b.vy += ny * power - 230;
        b.vr += (Math.random() - 0.5) * 14;
        b.flash = 1;
      }
      updateMissionText();
      checkWin();
    }

    gSlider.addEventListener('input', () => {
      gravity = Number(gSlider.value);
      gVal.textContent = `${gravity.toFixed(1)} m/s² (${gravityTag(gravity)})`;
      if (gravity < 0.3) {
        for (const b of blocks) {
          b.vy -= 25 + Math.random() * 45;
          b.vx += (Math.random() - 0.5) * 40;
        }
      }
    });

    bSlider.addEventListener('input', () => {
      bounce = Number(bSlider.value);
      bVal.textContent = bounce.toFixed(2);
    });

    rt.controlsEl.querySelector('[data-role="mat-pills"]').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mat]');
      if (!btn) return;
      selectedMat = Number(btn.dataset.mat);
      rt.controlsEl.querySelectorAll('[data-mat]').forEach((b) => b.classList.toggle('active', b === btn));
      SFX.tick();
    });

    smashBtn.addEventListener('click', () => triggerSmash());
    dropBtn.addEventListener('click', () => dropAt(rt.width * (0.28 + Math.random() * 0.44), 48));
    rebuildBtn.addEventListener('click', () => {
      SFX.tap();
      buildTower();
    });

    function onPointerDown(ev) {
      ev.preventDefault();
      const pt = rt.getCanvasPoint(ev);
      dropAt(pt.x, pt.y);
    }
    rt.canvas.addEventListener('pointerdown', onPointerDown);
    rt.addCleanup(() => rt.canvas.removeEventListener('pointerdown', onPointerDown));

    function onKey(ev) {
      if (ev.code === 'Space' && rt.shell.contains(document.activeElement)) {
        ev.preventDefault();
        triggerSmash();
      }
    }
    rt.shell.addEventListener('keydown', onKey);
    rt.addCleanup(() => rt.shell.removeEventListener('keydown', onKey));

    rt.onReset(() => {
      gravity = 9.8;
      bounce = 0.48;
      gSlider.value = '9.8';
      bSlider.value = '0.48';
      gVal.textContent = '9.8 m/s² (Earth)';
      bVal.textContent = '0.48';
      buildTower();
    });

    buildTower();
    updateMissionText();

    function drawVoxel(ctx, b) {
      const half = b.size * 0.5;
      const dx = DEPTH * 0.85;
      const dy = -DEPTH * 0.65;

      // Velocity trail
      if (b.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i];
          const a = (i / b.trail.length) * 0.35;
          ctx.fillStyle = b.mat.glow;
          ctx.globalAlpha = a;
          const sz = 4 + (i / b.trail.length) * 7;
          ctx.fillRect(t.x - sz * 0.5, t.y - sz * 0.5, sz, sz);
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);

      // Top face (2.5D extrusion)
      ctx.fillStyle = b.mat.top;
      ctx.beginPath();
      ctx.moveTo(-half, -half);
      ctx.lineTo(-half + dx, -half + dy);
      ctx.lineTo(half + dx, -half + dy);
      ctx.lineTo(half, -half);
      ctx.closePath();
      ctx.fill();

      // Right side face
      ctx.fillStyle = b.mat.side;
      ctx.beginPath();
      ctx.moveTo(half, -half);
      ctx.lineTo(half + dx, -half + dy);
      ctx.lineTo(half + dx, half + dy);
      ctx.lineTo(half, half);
      ctx.closePath();
      ctx.fill();

      // Front face
      ctx.fillStyle = b.mat.front;
      ctx.fillRect(-half, -half, b.size, b.size);

      // Pixel sheen & crisp bevel
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-half + 3, -half + 3, b.size - 6, 4);
      ctx.fillRect(-half + 3, -half + 3, 4, b.size - 6);

      ctx.strokeStyle = b.flash > 0.05 ? '#ffffff' : 'rgba(9, 12, 10, 0.65)';
      ctx.lineWidth = b.flash > 0.05 ? 2 : 1.1;
      ctx.strokeRect(-half, -half, b.size, b.size);

      if (b.flash > 0.05) {
        ctx.fillStyle = `rgba(255,255,255,${b.flash * 0.45})`;
        ctx.fillRect(-half, -half, b.size, b.size);
      }
      ctx.restore();
    }

    rt.onFrame((ctx, w, h, dt, t) => {
      const gY = h - 34;
      const gPx = gravity * PX_PER_M;

      // Physics integration (2 substeps for crisp stacking!)
      const subSteps = 2;
      const sdt = dt / subSteps;
      let peakPx = 0;
      maxSpeed = 0;

      for (let step = 0; step < subSteps; step++) {
        for (const b of blocks) {
          b.vy += gPx * sdt;
          b.vx *= 1 - 0.08 * sdt;
          b.vy *= 1 - 0.03 * sdt;
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;
          b.rot += b.vr * sdt;
          b.vr *= 1 - 2.2 * sdt;
          if (Math.abs(b.vy) < 12 && Math.abs(gY - (b.y + b.size * 0.5)) < 4) {
            b.rot = lerp(b.rot, Math.round(b.rot / (Math.PI * 0.5)) * (Math.PI * 0.5), 10 * sdt);
          }

          const half = b.size * 0.5;
          if (b.y + half > gY) {
            b.y = gY - half;
            if (Math.abs(b.vy) > 65 && step === 0) {
              SFX.drop(Math.abs(b.vy) / 140);
              collisionCount++;
              rt.fx.burst(b.x, gY, 4, [b.mat.top, '#9bd16b'], { minSpeed: 20, maxSpeed: 90, gravity: 240, lifeMin: 0.15, lifeMax: 0.35, sizeMin: 2, sizeMax: 3.5 });
            }
            b.vy = -b.vy * bounce;
            if (Math.abs(b.vy) < 18) b.vy = 0;
            b.vx *= 0.86;
          }
          if (b.y - half < 8) {
            b.y = 8 + half;
            b.vy = Math.abs(b.vy) * bounce;
          }
          if (b.x - half < 10) {
            b.x = 10 + half;
            b.vx = Math.abs(b.vx) * bounce;
          }
          if (b.x + half > w - 16) {
            b.x = w - 16 - half;
            b.vx = -Math.abs(b.vx) * bounce;
          }
        }

        // Pairwise AABB block collisions
        for (let i = 0; i < blocks.length; i++) {
          for (let j = i + 1; j < blocks.length; j++) {
            const a = blocks[i];
            const b = blocks[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minD = (a.size + b.size) * 0.5;
            const ox = minD - Math.abs(dx);
            const oy = minD - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              const totalM = a.mat.mass + b.mat.mass;
              const wa = b.mat.mass / totalM;
              const wb = a.mat.mass / totalM;
              if (oy <= ox) {
                const sy = dy >= 0 ? 1 : -1;
                a.y -= sy * oy * wa;
                b.y += sy * oy * wb;
                const rvy = (b.vy - a.vy) * sy;
                if (rvy < 0) {
                  const imp = -(1 + bounce * 0.72) * rvy;
                  a.vy -= imp * sy * wa;
                  b.vy += imp * sy * wb;
                  const f = (b.vx - a.vx) * 0.22;
                  a.vx += f * wa;
                  b.vx -= f * wb;
                  if (Math.abs(rvy) > 90 && step === 0) collisionCount++;
                }
              } else {
                const sx = dx >= 0 ? 1 : -1;
                a.x -= sx * ox * wa;
                b.x += sx * ox * wb;
                const rvx = (b.vx - a.vx) * sx;
                if (rvx < 0) {
                  const imp = -(1 + bounce * 0.72) * rvx;
                  a.vx -= imp * sx * wa;
                  b.vx += imp * sx * wb;
                  if (Math.abs(rvx) > 90 && step === 0) collisionCount++;
                }
              }
            }
          }
        }
      }

      for (const b of blocks) {
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > maxSpeed) maxSpeed = spd;
        const altPx = Math.max(0, gY - (b.y - b.size * 0.5));
        if (altPx > peakPx) peakPx = altPx;
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.5);
        if (spd > 130) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 7) b.trail.shift();
        } else if (b.trail.length) {
          b.trail.shift();
        }
      }
      towerPeakM = peakPx / PX_PER_M;

      // Render atmospheric sky & glowing voxel grid
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#070c13');
      sky.addColorStop(0.65, '#0d1518');
      sky.addColorStop(1, '#121a14');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle star dots
      ctx.fillStyle = 'rgba(238, 240, 236, 0.35)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 97 + 19) % 100) * 0.01 * w;
        const sy = ((i * 53 + 11) % 58) * 0.01 * h;
        const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
        ctx.globalAlpha = tw * 0.5;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;

      // Perspective horizon grid
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.09)';
      ctx.lineWidth = 1;
      for (let y = 40; y < gY; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 20; x < w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, gY);
        ctx.stroke();
      }

      // Ground platform (2.5D obsidian/moss slab)
      ctx.fillStyle = '#1b261d';
      ctx.fillRect(0, gY, w, h - gY);
      ctx.fillStyle = '#4a8f49';
      ctx.fillRect(0, gY, w, 5);
      ctx.fillStyle = '#9bd16b';
      ctx.fillRect(0, gY, w, 1.5);

      // Tap hint watermark when idle
      ctx.fillStyle = 'rgba(238,240,236,0.22)';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TAP ANYWHERE TO DROP VOXEL BLOCKS', w * 0.5, gY + 21);

      // Draw blocks back-to-front by Y for natural 2.5D overlap
      const sorted = blocks.slice().sort((a, b) => a.y - b.y || a.x - b.x);
      for (const b of sorted) drawVoxel(ctx, b);

      // Update live 3-line physics formula HUD & bar
      const vMs = (maxSpeed / PX_PER_M).toFixed(1);
      const hudCode =
        `v += g * dt;       // g=${gravity.toFixed(1)} m/s² |v|=${vMs} m/s\n` +
        `y += v * dt;       // blocks=${blocks.length} peak=${towerPeakM.toFixed(1)}m\n` +
        `collide(e=${bounce.toFixed(2)});  // hits=${collisionCount} smashes=${smashCount}`;
      rt.setHudLeft(hudCode);
      formulaEl.textContent = hudCode;
    });
  }

  // ==========================================================================
  // LAB 2: rocket-orbit — Escape Earth Gravity (Rocket Thrust Lab)
  // ==========================================================================
  function initRocketOrbit(rt) {
    const DRY_UPPER_T = 20;
    const BOOSTER_SHELL_T = 24;
    const VE = 2400; // m/s exhaust velocity
    const TARGET_ORBIT_KM = 200;

    let thrustKN = 1450;
    let fuelMaxT = 85;
    let stageSplitPct = 0; // 0 = single stage, 30..70 = drop empty booster at % fuel remaining

    let phase = 'ready'; // ready | flying | orbit | failed
    let altKm = 0;
    let velMs = 0;
    let fuelT = fuelMaxT;
    let staged = false;
    let passedKarman = false;
    let flightT = 0;
    let maxAltKm = 0;
    let statusLine = 'Tune Thrust, Fuel & Stage Split, then hit LAUNCH!';
    let boosterDebris = null;
    let orbitAngle = 0;
    let exhaustTimer = 0;

    const stars = Array.from({ length: 60 }, (_, i) => ({
      x: ((i * 73 + 17) % 100) / 100,
      y: ((i * 41 + 29) % 100) / 100,
      r: 0.9 + (i % 3) * 0.6,
      p: i * 0.7,
    }));

    function currentMassT() {
      return DRY_UPPER_T + (staged ? 0 : BOOSTER_SHELL_T) + fuelT;
    }

    function computeTWR(tKN, fT, isStaged) {
      const m = DRY_UPPER_T + (isStaged ? 0 : BOOSTER_SHELL_T) + fT;
      return tKN / (m * 9.81);
    }

    function resetFlight(keepSliders = true) {
      if (!keepSliders) {
        thrustKN = 1450;
        fuelMaxT = 85;
        stageSplitPct = 0;
        tSlider.value = String(thrustKN);
        fSlider.value = String(fuelMaxT);
        sSlider.value = String(stageSplitPct);
      }
      phase = 'ready';
      altKm = 0;
      velMs = 0;
      fuelT = fuelMaxT;
      staged = false;
      passedKarman = false;
      flightT = 0;
      maxAltKm = 0;
      boosterDebris = null;
      orbitAngle = 0;
      statusLine = 'Ready on Pad · Aim for TWR >= 1.25 & try Stage Split!';
      launchBtn.textContent = '🚀 LAUNCH ROCKET';
      launchBtn.disabled = false;
      stageNowBtn.hidden = true;
      updateSliderLabels();
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-formula-bar" data-role="formula"></div>
      <div class="tlab-sliders">
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Thrust (F)</span><span class="tlab-slider-val" data-role="t-val">1450 kN</span></span>
          <input class="tlab-range" type="range" min="700" max="2800" step="25" value="1450" data-role="t-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Fuel Mass</span><span class="tlab-slider-val" data-role="f-val">85 t</span></span>
          <input class="tlab-range" type="range" min="40" max="180" step="5" value="85" data-role="f-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Stage Split</span><span class="tlab-slider-val" data-role="s-val">OFF (1-Stage)</span></span>
          <input class="tlab-range" type="range" min="0" max="70" step="5" value="0" data-role="s-slider">
        </label>
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-primary" data-role="launch-btn">🚀 LAUNCH ROCKET</button>
        <button type="button" class="tlab-btn tlab-btn-live" data-role="stage-now-btn" hidden>✂ DROP BOOSTER NOW</button>
        <button type="button" class="tlab-btn" data-role="preset-btn">💡 Hint: Optimal 2-Stage</button>
      </div>
    `;

    const formulaEl = rt.controlsEl.querySelector('[data-role="formula"]');
    const tSlider = rt.controlsEl.querySelector('[data-role="t-slider"]');
    const fSlider = rt.controlsEl.querySelector('[data-role="f-slider"]');
    const sSlider = rt.controlsEl.querySelector('[data-role="s-slider"]');
    const tVal = rt.controlsEl.querySelector('[data-role="t-val"]');
    const fVal = rt.controlsEl.querySelector('[data-role="f-val"]');
    const sVal = rt.controlsEl.querySelector('[data-role="s-val"]');
    const launchBtn = rt.controlsEl.querySelector('[data-role="launch-btn"]');
    const stageNowBtn = rt.controlsEl.querySelector('[data-role="stage-now-btn"]');
    const presetBtn = rt.controlsEl.querySelector('[data-role="preset-btn"]');

    function updateSliderLabels() {
      tVal.textContent = `${thrustKN} kN`;
      fVal.textContent = `${fuelMaxT} t`;
      sVal.textContent = stageSplitPct === 0 ? 'OFF (1-Stage)' : `Drop @ ${stageSplitPct}% fuel`;
      const twr = computeTWR(thrustKN, phase === 'ready' ? fuelMaxT : fuelT, staged);
      const mdot = (thrustKN * 1000) / VE;
      const twrTag = twr < 1.0 ? 'TOO HEAVY!' : twr < 1.25 ? 'LOW' : 'GO!';
      formulaEl.textContent =
        `F = ṁ·vₑ  |  ṁ = ${mdot.toFixed(0)} kg/s · vₑ = ${VE} m/s  |  TWR = ${twr.toFixed(2)} (${twrTag})\n` +
        statusLine;
    }

    function detachBooster(rocketX, rocketY) {
      if (staged) return;
      staged = true;
      stageNowBtn.hidden = true;
      SFX.stage();
      rt.fx.addShake(6);
      rt.fx.burst(rocketX, rocketY + 26, 22, ['#f5a524', '#eef0ec', '#5c9ef5'], {
        minSpeed: 40,
        maxSpeed: 160,
        gravity: 140,
        lifeMin: 0.35,
        lifeMax: 0.8,
      });
      rt.fx.popup(rocketX + 46, rocketY + 12, '✂ STAGE SEP! -24t', '#9bd16b');
      boosterDebris = { x: rocketX, y: rocketY + 24, vx: -28, vy: 55, rot: 0, vr: -1.8, life: 3.5 };
      statusLine = 'Booster dropped (-24t dead mass)! Upper stage accelerating hard!';
    }

    function launch() {
      if (phase === 'flying') {
        resetFlight(true);
        return;
      }
      resetFlight(true);
      const twr = computeTWR(thrustKN, fuelMaxT, false);
      if (twr <= 1.01) {
        phase = 'failed';
        SFX.fail();
        rt.fx.addShake(6);
        rt.fx.burst(rt.width * 0.5, rt.height - 40, 26, ['#f5a524', '#f06565', '#9aa097'], {
          minSpeed: 50,
          maxSpeed: 160,
          gravity: 110,
          lifeMin: 0.4,
          lifeMax: 0.85,
        });
        rt.fx.popup(rt.width * 0.5, rt.height - 90, `TWR ${twr.toFixed(2)} < 1.0!`, '#f06565');
        statusLine = 'TWR <= 1.0! Rocket is too heavy to lift off. Raise Thrust or lower Fuel Mass!';
        launchBtn.textContent = '🔄 RETRY LAUNCH';
        updateSliderLabels();
        return;
      }
      phase = 'flying';
      SFX.ignite();
      rt.fx.addShake(9);
      rt.fx.popup(rt.width * 0.5, rt.height - 100, '🔥 LIFTOFF!', '#f5a524');
      statusLine = 'Liftoff! Punching through atmosphere toward 100 km Kármán Line...';
      launchBtn.textContent = '↺ ABORT / RESET';
      stageNowBtn.hidden = false;
      updateSliderLabels();
    }

    tSlider.addEventListener('input', () => {
      thrustKN = Number(tSlider.value);
      if (phase !== 'flying') resetFlight(true);
      else updateSliderLabels();
    });
    fSlider.addEventListener('input', () => {
      fuelMaxT = Number(fSlider.value);
      if (phase !== 'flying') resetFlight(true);
      else updateSliderLabels();
    });
    sSlider.addEventListener('input', () => {
      stageSplitPct = Number(sSlider.value);
      updateSliderLabels();
    });
    launchBtn.addEventListener('click', launch);
    stageNowBtn.addEventListener('click', () => detachBooster(rt.width * 0.5, rt.height * 0.54));
    presetBtn.addEventListener('click', () => {
      SFX.tick();
      thrustKN = 2150;
      fuelMaxT = 125;
      stageSplitPct = 45;
      tSlider.value = '2150';
      fSlider.value = '125';
      sSlider.value = '45';
      resetFlight(true);
      statusLine = 'Loaded 2-Stage config (TWR 1.38) — hit 🚀 LAUNCH to test!';
      updateSliderLabels();
    });

    rt.onReset(() => resetFlight(false));
    resetFlight(true);

    rt.onFrame((ctx, w, h, dt, t) => {
      const cx = w * 0.5;
      const rocketScreenY = phase === 'ready' ? h - 68 : phase === 'orbit' ? h * 0.42 : lerp(h - 68, h * 0.48, clamp(altKm / 18, 0, 1));

      if (phase === 'flying') {
        // Accelerated simulation timescale (1s real = 16s rocket flight) for thrilling ~10s launches
        const simDt = dt * 16.0;
        flightT += simDt;
        const massKg = currentMassT() * 1000;
        const mdot = (thrustKN * 1000) / VE; // kg/s
        let forceN = 0;

        if (fuelT > 0) {
          const burnedT = Math.min(fuelT, (mdot * simDt) / 1000);
          fuelT = Math.max(0, fuelT - burnedT);
          forceN = thrustKN * 1000;
          if (altKm < 12) rt.fx.addShake(3.2);
          exhaustTimer += dt;
          if (exhaustTimer > 0.025) {
            exhaustTimer = 0;
            rt.fx.burst(cx, rocketScreenY + 34, 4, ['#ffffff', '#fde047', '#f5a524', '#f06565'], {
              angleBase: Math.PI * 0.5,
              spread: 0.42,
              minSpeed: 120,
              maxSpeed: 260,
              gravity: 40,
              lifeMin: 0.16,
              lifeMax: 0.36,
              sizeMin: 3,
              sizeMax: 7,
              shape: 'circle',
            });
          }
          const pctLeft = (fuelT / Math.max(1, fuelMaxT)) * 100;
          if (!staged && stageSplitPct > 0 && pctLeft <= stageSplitPct) {
            detachBooster(cx, rocketScreenY);
          }
        }

        const gLocal = 9.81 * Math.pow(6371 / (6371 + Math.max(0, altKm)), 2);
        const airDensity = Math.exp(-Math.max(0, altKm) / 18);
        const dragN = 0.5 * airDensity * 2.2 * velMs * Math.abs(velMs);
        const acc = (forceN - dragN) / massKg - gLocal;

        velMs += acc * simDt;
        altKm += (velMs * simDt) / 1000;
        if (altKm > maxAltKm) maxAltKm = altKm;

        if (!passedKarman && altKm >= 100) {
          passedKarman = true;
          SFX.stage();
          rt.fx.popup(cx, rocketScreenY - 46, '★ 100 km KÁRMÁN LINE!', '#5c9ef5');
          statusLine = 'Crossed 100 km Kármán Line — you are in SPACE! Keep climbing to 200 km!';
        }

        if (altKm >= TARGET_ORBIT_KM) {
          altKm = TARGET_ORBIT_KM;
          phase = 'orbit';
          stageNowBtn.hidden = true;
          launchBtn.textContent = '🚀 LAUNCH AGAIN';
          statusLine = `ORBIT ACHIEVED at ${TARGET_ORBIT_KM} km! Peak velocity ${Math.round(velMs)} m/s!`;
          rt.markSolved(100, 'Reached Stable Orbit!');
        } else if (fuelT <= 0 && velMs < 0 && altKm <= maxAltKm - 1.5) {
          if (altKm <= 0 || velMs < -220) {
            altKm = Math.max(0, altKm);
            velMs = 0;
            phase = 'failed';
            stageNowBtn.hidden = true;
            launchBtn.textContent = '🔄 RETRY LAUNCH';
            SFX.fail();
            rt.fx.addShake(8);
            rt.fx.popup(cx, h * 0.45, `PEAK: ${maxAltKm.toFixed(0)} km / 200 km`, '#f06565');
            statusLine = `Peaked at ${maxAltKm.toFixed(0)} km and fell back! Raise Thrust/Fuel or enable Stage Split!`;
          } else {
            statusLine = `Fuel empty — falling back from ${maxAltKm.toFixed(0)} km peak...`;
          }
        }
        updateSliderLabels();
      } else if (phase === 'orbit') {
        orbitAngle += dt * 0.65;
      }

      if (boosterDebris) {
        boosterDebris.life -= dt;
        boosterDebris.x += boosterDebris.vx * dt;
        boosterDebris.y += boosterDebris.vy * dt;
        boosterDebris.vy += 120 * dt;
        boosterDebris.rot += boosterDebris.vr * dt;
        if (boosterDebris.life <= 0) boosterDebris = null;
      }

      // Dynamic sky gradient by altitude (0 km -> 200 km)
      const spaceFrac = clamp(altKm / 120, 0, 1);
      const skyTop = `rgb(${Math.round(lerp(18, 4, spaceFrac))}, ${Math.round(lerp(42, 7, spaceFrac))}, ${Math.round(lerp(76, 16, spaceFrac))})`;
      const skyBot = `rgb(${Math.round(lerp(36, 9, spaceFrac))}, ${Math.round(lerp(78, 16, spaceFrac))}, ${Math.round(lerp(110, 32, spaceFrac))})`;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(1, skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Stars fade in with altitude
      const starVis = clamp(0.18 + spaceFrac * 0.85, 0, 1);
      for (const s of stars) {
        const yOff = (s.y * h + altKm * 2.4) % h;
        ctx.fillStyle = `rgba(238, 244, 255, ${starVis * (0.45 + 0.55 * Math.sin(t * 2.2 + s.p))})`;
        ctx.beginPath();
        ctx.arc(s.x * w, yOff, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Curved Earth glow when high up
      if (altKm > 45) {
        const eFrac = clamp((altKm - 45) / 140, 0, 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, h + 210 - eFrac * 70, 260, Math.PI * 1.1, Math.PI * 1.9);
        ctx.fillStyle = '#14385c';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(92, 188, 255, 0.72)';
        ctx.stroke();
        ctx.restore();
      }

      // Launchpad gantry near ground
      if (altKm < 14) {
        const padShift = altKm * 22;
        const gY = h - 28 + padShift;
        ctx.fillStyle = '#1c241d';
        ctx.fillRect(0, gY, w, 60);
        ctx.fillStyle = '#526152';
        ctx.fillRect(cx - 56, gY - 8, 112, 10);
        ctx.strokeStyle = '#6f7c6f';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 46, gY - 76, 16, 68);
        ctx.beginPath();
        ctx.moveTo(cx - 30, gY - 58);
        ctx.lineTo(cx - 10, gY - 58);
        ctx.stroke();
      }

      // Orbit track ring when in orbit
      if (phase === 'orbit') {
        ctx.save();
        ctx.strokeStyle = 'rgba(155, 209, 107, 0.55)';
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, h * 0.42, Math.min(180, w * 0.34), 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Right-hand Altitude Gauge (0 km -> 100 km Karman -> 200 km Orbit)
      const gX = w - 34;
      const gTop = 58;
      const gBot = h - 24;
      const gH = gBot - gTop;
      ctx.fillStyle = 'rgba(7, 10, 9, 0.72)';
      ctx.fillRect(gX - 8, gTop - 6, 30, gH + 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.strokeRect(gX - 8, gTop - 6, 30, gH + 12);

      // Orbit zone & Karman marker
      const karmanY = gBot - gH * 0.5;
      ctx.fillStyle = 'rgba(155, 209, 107, 0.25)';
      ctx.fillRect(gX - 6, gTop, 26, 12);
      ctx.strokeStyle = '#5c9ef5';
      ctx.beginPath();
      ctx.moveTo(gX - 10, karmanY);
      ctx.lineTo(gX + 22, karmanY);
      ctx.stroke();

      const altFill = clamp(altKm / TARGET_ORBIT_KM, 0, 1) * gH;
      ctx.fillStyle = phase === 'orbit' ? '#9bd16b' : '#f5a524';
      ctx.fillRect(gX + 2, gBot - altFill, 10, altFill);

      ctx.fillStyle = '#d4dcd2';
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('200km', gX - 12, gTop + 6);
      ctx.fillStyle = '#5c9ef5';
      ctx.fillText('100km', gX - 12, karmanY + 3);
      ctx.fillStyle = '#9aa097';
      ctx.fillText('0km', gX - 12, gBot);

      // Draw tumbling detached booster
      if (boosterDebris) {
        ctx.save();
        ctx.translate(boosterDebris.x, boosterDebris.y);
        ctx.rotate(boosterDebris.rot);
        ctx.fillStyle = '#9aa4b0';
        ctx.fillRect(-7, -14, 14, 28);
        ctx.fillStyle = '#f5a524';
        ctx.fillRect(-7, -4, 14, 5);
        ctx.restore();
      }

      // Draw Rocket
      const rx = phase === 'orbit' ? cx + Math.cos(orbitAngle) * Math.min(140, w * 0.26) : cx;
      const ry = phase === 'orbit' ? h * 0.42 + Math.sin(orbitAngle) * 18 : rocketScreenY;
      ctx.save();
      ctx.translate(rx, ry);
      if (phase === 'orbit') {
        ctx.rotate(Math.PI * 0.5);
        // Deployed solar wings in orbit!
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(-38, -4, 26, 8);
        ctx.fillRect(12, -4, 26, 8);
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1;
        ctx.strokeRect(-38, -4, 26, 8);
        ctx.strokeRect(12, -4, 26, 8);
      } else if (phase === 'flying' && velMs < -20) {
        ctx.rotate(Math.PI);
      }

      // Exhaust glow cone when burning
      if (phase === 'flying' && fuelT > 0) {
        const flH = 22 + (thrustKN / 2800) * 34 + Math.random() * 14;
        const fl = ctx.createLinearGradient(0, 20, 0, 20 + flH);
        fl.addColorStop(0, '#ffffff');
        fl.addColorStop(0.35, '#fde047');
        fl.addColorStop(0.75, '#f5a524');
        fl.addColorStop(1, 'rgba(240,101,101,0)');
        ctx.fillStyle = fl;
        ctx.beginPath();
        ctx.moveTo(-7, staged ? 12 : 28);
        ctx.lineTo(7, staged ? 12 : 28);
        ctx.lineTo(0, (staged ? 12 : 28) + flH);
        ctx.closePath();
        ctx.fill();
      }

      // Lower booster stage (if not dropped)
      if (!staged) {
        ctx.fillStyle = '#cdd6df';
        ctx.fillRect(-9, 6, 18, 22);
        ctx.fillStyle = '#f5a524';
        ctx.fillRect(-9, 14, 18, 4);
        // Fins
        ctx.fillStyle = '#e05757';
        ctx.beginPath();
        ctx.moveTo(-9, 16);
        ctx.lineTo(-18, 29);
        ctx.lineTo(-9, 28);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(9, 16);
        ctx.lineTo(18, 29);
        ctx.lineTo(9, 28);
        ctx.closePath();
        ctx.fill();
      }

      // Upper stage capsule + nosecone
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(-8, -14, 16, 22);
      ctx.fillStyle = '#f5a524';
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.lineTo(0, -32);
      ctx.lineTo(8, -14);
      ctx.closePath();
      ctx.fill();
      // Porthole window
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const fuelPct = Math.round((fuelT / Math.max(1, fuelMaxT)) * 100);
      rt.setHudLeft(
        `ALT:  ${altKm.toFixed(1)} / 200.0 km\n` +
        `VEL:  ${Math.round(velMs)} m/s\n` +
        `FUEL: ${fuelPct}% (${fuelT.toFixed(0)}t) · MASS: ${currentMassT().toFixed(0)}t`
      );
      if (!rt.solved) {
        rt.setMission(`Goal: Reach 200 km Orbit (Peak: ${maxAltKm.toFixed(0)} km)`);
      }
    });
  }

  // ==========================================================================
  // LAB 3: robot-pwm — Overclock a Robot Wheel Without Blowing the Fuse
  // ==========================================================================
  function initRobotPwm(rt) {
    let voltage = 9;
    let resistance = 12;
    let duty = 55;
    let fuseBlown = false;
    let wheelAngle = 0;
    let wheelRpm = 0;
    let sweetHold = 0;
    let wavePhase = 0;
    let heat = 0;

    const FUSE_LIMIT_A = 3.0;
    const TARGET_RPM = 220;
    const SAFE_MAX_A = 2.5;

    function calcStats() {
      const iPeak = voltage / resistance;
      const iAvg = iPeak * (duty / 100);
      const targetRpm = fuseBlown ? 0 : 16.5 * voltage * (duty / 100);
      return { iPeak, iAvg, targetRpm };
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-formula-bar" data-role="formula"></div>
      <div class="tlab-sliders">
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Voltage (V)</span><span class="tlab-slider-val" data-role="v-val">9.0 V</span></span>
          <input class="tlab-range" type="range" min="3" max="24" step="0.5" value="9" data-role="v-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Resistance (R)</span><span class="tlab-slider-val" data-role="r-val">12 Ω</span></span>
          <input class="tlab-range" type="range" min="4" max="40" step="1" value="12" data-role="r-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>PWM Duty Cycle</span><span class="tlab-slider-val" data-role="d-val">55%</span></span>
          <input class="tlab-range" type="range" min="0" max="100" step="1" value="55" data-role="d-slider">
        </label>
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-danger" data-role="fuse-btn" disabled>⚡ FUSE INTACT (3.0A)</button>
        <button type="button" class="tlab-btn" data-role="safe-btn">🔧 Reset Circuit</button>
      </div>
    `;

    const formulaEl = rt.controlsEl.querySelector('[data-role="formula"]');
    const vSlider = rt.controlsEl.querySelector('[data-role="v-slider"]');
    const rSlider = rt.controlsEl.querySelector('[data-role="r-slider"]');
    const dSlider = rt.controlsEl.querySelector('[data-role="d-slider"]');
    const vVal = rt.controlsEl.querySelector('[data-role="v-val"]');
    const rVal = rt.controlsEl.querySelector('[data-role="r-val"]');
    const dVal = rt.controlsEl.querySelector('[data-role="d-val"]');
    const fuseBtn = rt.controlsEl.querySelector('[data-role="fuse-btn"]');
    const safeBtn = rt.controlsEl.querySelector('[data-role="safe-btn"]');

    function syncLabels() {
      vVal.textContent = `${voltage.toFixed(1)} V`;
      rVal.textContent = `${resistance} Ω`;
      dVal.textContent = `${duty}%`;
      const { iPeak, iAvg } = calcStats();
      const status = fuseBlown
        ? '💥 FUSE BLOWN (> 3.0 A)! Lower V or raise R, then click RESET FUSE!'
        : (wheelRpm >= TARGET_RPM && iAvg <= SAFE_MAX_A)
          ? '🟢 TURBO SWEET SPOT! Hold steady to lock in!'
          : `Target: RPM >= ${TARGET_RPM} while keeping I <= ${SAFE_MAX_A.toFixed(1)} A`;
      formulaEl.textContent =
        `I = (V / R) × Duty = (${voltage.toFixed(1)}V / ${resistance}Ω) × ${duty}% = ${iAvg.toFixed(2)} A  (Peak ${iPeak.toFixed(2)} A)\n` +
        status;
    }

    function blowFuse() {
      if (fuseBlown) return;
      fuseBlown = true;
      sweetHold = 0;
      SFX.spark();
      rt.fx.addShake(10);
      const fxX = rt.width * 0.25;
      const fxY = rt.height - 46;
      rt.fx.burst(fxX, fxY, 32, ['#fde047', '#f06565', '#ffffff', '#f5a524'], {
        minSpeed: 80,
        maxSpeed: 280,
        gravity: 220,
        lifeMin: 0.25,
        lifeMax: 0.7,
        sizeMin: 2.5,
        sizeMax: 5,
      });
      rt.fx.popup(fxX, fxY - 26, '⚡ FUSE BLOWN!', '#f06565');
      fuseBtn.disabled = false;
      fuseBtn.classList.add('tlab-btn-pulse');
      fuseBtn.textContent = '⚡ RESET FUSE';
      syncLabels();
    }

    function resetFuse(resetParams = false) {
      if (resetParams) {
        voltage = 9;
        resistance = 12;
        duty = 55;
        vSlider.value = '9';
        rSlider.value = '12';
        dSlider.value = '55';
      } else {
        // Ensure circuit doesn't re-blow instantly if user forgot to lower V
        if ((voltage / resistance) * (duty / 100) > FUSE_LIMIT_A) {
          voltage = 12;
          vSlider.value = '12';
        }
      }
      fuseBlown = false;
      heat = 0;
      sweetHold = 0;
      fuseBtn.disabled = true;
      fuseBtn.classList.remove('tlab-btn-pulse');
      fuseBtn.textContent = '⚡ FUSE INTACT (3.0A)';
      SFX.tap();
      rt.fx.popup(rt.width * 0.25, rt.height - 72, 'FUSE RESTORED ✓', '#9bd16b');
      syncLabels();
    }

    vSlider.addEventListener('input', () => { voltage = Number(vSlider.value); syncLabels(); });
    rSlider.addEventListener('input', () => { resistance = Number(rSlider.value); syncLabels(); });
    dSlider.addEventListener('input', () => { duty = Number(dSlider.value); syncLabels(); });
    fuseBtn.addEventListener('click', () => resetFuse(false));
    safeBtn.addEventListener('click', () => resetFuse(true));
    rt.onReset(() => resetFuse(true));
    syncLabels();

    rt.onFrame((ctx, w, h, dt) => {
      const { iAvg, targetRpm } = calcStats();
      if (!fuseBlown && iAvg > FUSE_LIMIT_A) {
        blowFuse();
      }

      wheelRpm = lerp(wheelRpm, fuseBlown ? 0 : targetRpm, clamp(dt * 7, 0, 1));
      wheelAngle += (wheelRpm / 60) * Math.PI * 2 * dt;
      wavePhase += dt * 120;
      heat = lerp(heat, fuseBlown ? 0 : clamp(iAvg / FUSE_LIMIT_A, 0, 1), dt * 6);

      const inSweet = !fuseBlown && wheelRpm >= TARGET_RPM && iAvg <= SAFE_MAX_A;
      if (inSweet) {
        sweetHold = Math.min(1, sweetHold + dt * 1.45);
        if (Math.random() < 0.28) {
          rt.fx.burst(w * 0.26, h * 0.44, 1, ['#9bd16b', '#fde047'], {
            minSpeed: 40,
            maxSpeed: 120,
            gravity: 60,
            lifeMin: 0.2,
            lifeMax: 0.4,
            sizeMin: 2,
            sizeMax: 3.5,
          });
        }
        if (sweetHold >= 1 && !rt.solved) {
          rt.markSolved(75, 'Tuned Robot PWM Turbo Sweet Spot!');
        }
      } else {
        sweetHold = Math.max(0, sweetHold - dt * 2.2);
      }

      // Workbench dark PCB backdrop
      ctx.fillStyle = '#090d0b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 24) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 24) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // LEFT HALF: Animated Robot Wheel + Glowing LED + 3.0A Glass Fuse
      const wx = w * 0.25;
      const wy = h * 0.48;
      const wr = Math.min(64, h * 0.22, w * 0.14);

      // Sweet-spot lock ring around wheel
      if (sweetHold > 0.02 || rt.solved) {
        ctx.save();
        ctx.strokeStyle = '#9bd16b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wx, wy, wr + 10, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (rt.solved ? 1 : sweetHold));
        ctx.stroke();
        ctx.restore();
      }

      // Wheel tire & treads
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(wheelAngle);
      ctx.fillStyle = '#1d2220';
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = inSweet ? '#9bd16b' : fuseBlown ? '#554444' : '#f5a524';
      ctx.stroke();

      // Tire lugs & machined spokes
      const spokes = 6;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = '#2d3531';
        ctx.fillRect(wr - 5, -5, 9, 10);
        ctx.strokeStyle = '#a8b5ac';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(wr - 8, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#0f1411';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inSweet ? '#9bd16b' : '#f5a524';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wheel RPM label
      ctx.fillStyle = inSweet ? '#9bd16b' : '#eef0ec';
      ctx.font = '800 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(wheelRpm)} RPM`, wx, wy + wr + 22);

      // Status LED next to wheel
      const ledX = wx + wr + 24;
      const ledY = wy - wr + 10;
      const ledBright = fuseBlown ? 0 : clamp((duty / 100) * (voltage / 18), 0.1, 1);
      if (ledBright > 0.05) {
        const glow = ctx.createRadialGradient(ledX, ledY, 2, ledX, ledY, 24);
        glow.addColorStop(0, inSweet ? `rgba(155,209,107,${ledBright})` : `rgba(245,165,36,${ledBright})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ledX, ledY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = fuseBlown ? '#323632' : inSweet ? '#9bd16b' : '#f5a524';
      ctx.beginPath();
      ctx.arc(ledX, ledY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9aa097';
      ctx.font = '600 9.5px ui-monospace, monospace';
      ctx.fillText('LED', ledX, ledY + 17);

      // 3.0A Glass Fuse below wheel
      const fX = wx;
      const fY = h - 28;
      ctx.fillStyle = '#6f7973';
      ctx.fillRect(fX - 42, fY - 8, 12, 16);
      ctx.fillRect(fX + 30, fY - 8, 12, 16);
      ctx.fillStyle = 'rgba(200, 230, 220, 0.12)';
      ctx.fillRect(fX - 30, fY - 7, 60, 14);
      ctx.strokeStyle = fuseBlown ? '#f06565' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(fX - 30, fY - 7, 60, 14);

      if (!fuseBlown) {
        ctx.strokeStyle = heat > 0.8 ? '#f06565' : heat > 0.55 ? '#f5a524' : '#9bd16b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(fX - 30, fY);
        ctx.lineTo(fX + 30, fY);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#f06565';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fX - 30, fY);
        ctx.lineTo(fX - 8, fY - 3);
        ctx.moveTo(fX + 8, fY + 3);
        ctx.lineTo(fX + 30, fY);
        ctx.stroke();
      }
      ctx.fillStyle = fuseBlown ? '#f06565' : '#9aa097';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText(fuseBlown ? 'FUSE BLOWN!' : '3.0A FUSE', fX, fY + 20);

      // RIGHT TOP: Ammeter Gauge (0A - 4.0A)
      const rx = w * 0.52;
      const rw = w * 0.45;
      const gCx = rx + rw * 0.5;
      const gCy = h * 0.42;
      const gR = Math.min(54, rw * 0.34, h * 0.21);

      const drawArc = (a0, a1, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(gCx, gCy, gR, a0, a1);
        ctx.stroke();
      };
      drawArc(Math.PI, Math.PI + Math.PI * (2.5 / 4.0), '#9bd16b');
      drawArc(Math.PI + Math.PI * (2.5 / 4.0), Math.PI + Math.PI * (3.0 / 4.0), '#f5a524');
      drawArc(Math.PI + Math.PI * (3.0 / 4.0), Math.PI * 2, '#f06565');

      const curShow = fuseBlown ? 0 : iAvg;
      const needleAng = Math.PI + clamp(curShow / 4.0, 0, 1) * Math.PI;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gCx, gCy);
      ctx.lineTo(gCx + Math.cos(needleAng) * (gR - 6), gCy + Math.sin(needleAng) * (gR - 6));
      ctx.stroke();
      ctx.fillStyle = '#f5a524';
      ctx.beginPath();
      ctx.arc(gCx, gCy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = curShow > SAFE_MAX_A ? '#f06565' : '#eef0ec';
      ctx.font = '800 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${curShow.toFixed(2)} A`, gCx, gCy + 17);
      ctx.fillStyle = '#9aa097';
      ctx.font = '600 9.5px ui-monospace, monospace';
      ctx.fillText('AMMETER (MAX 3.0A)', gCx, gCy + 30);

      // RIGHT BOTTOM: Live PWM Square-Wave Oscilloscope
      const scX = rx;
      const scY = h * 0.58;
      const scW = rw;
      const scH = h * 0.34;
      ctx.fillStyle = '#06110b';
      ctx.fillRect(scX, scY, scW, scH);
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(scX, scY, scW, scH);

      ctx.fillStyle = '#9bd16b';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`PWM SCOPE · ${duty}% DUTY · ${voltage.toFixed(0)}V`, scX + 8, scY + 14);

      const periodPx = Math.max(36, scW / 4.2);
      const yLow = scY + scH - 12;
      const yHigh = scY + 24 + (1 - voltage / 24) * (scH - 42);
      ctx.strokeStyle = fuseBlown ? '#f06565' : '#9bd16b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let px = 0; px <= scW - 12; px += 2) {
        const x = scX + 6 + px;
        const cyc = ((px + (fuseBlown ? 0 : wavePhase)) % periodPx) / periodPx;
        const high = !fuseBlown && duty > 0 && cyc < duty / 100;
        const y = high ? yHigh : yLow;
        if (px === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rt.setHudLeft(
        `RPM: ${Math.round(wheelRpm)} (need >=${TARGET_RPM})\n` +
        `I:   ${curShow.toFixed(2)} A (safe <=${SAFE_MAX_A} A)`
      );
      if (!rt.solved) {
        rt.setMission(inSweet ? `Locking Turbo... ${Math.round(sweetHold * 100)}%` : `Goal: >=220 RPM & I <= 2.5A`);
      }
    });
  }

  // ==========================================================================
  // LAB 4: weekend-biz — $0 to First $500 Weekend Business Simulator
  // ==========================================================================
  function initWeekendBiz(rt, callbacks) {
    const VENTURES = [
      {
        id: 'keycaps',
        icon: '⌨️',
        name: '3D-Printed Keycaps',
        kind: 'Business',
        baseCost: 2.2,
        qualCostSlope: 0.48,
        minPrice: 4,
        maxPrice: 36,
        defPrice: 12,
        idealPrice: 18,
        baseDailyDemand: 3.4,
        goodQuotes: ['"That custom artisan keycap is FIRE 🔥 bought 2!"', '"My whole Discord wants a set!"', '"10/10 crisp print quality!"'],
        priceyQuotes: ['"Cool keycap, but $PRICE feels steep..."', '"Love it, waiting for a sale!"'],
        cheapQuotes: ['"Edges feel a bit rough, maybe boost quality?"', '"Super cheap, hope you make money on this!"'],
      },
      {
        id: 'gamepack',
        icon: '🎮',
        name: 'Indie Mini-Game Pack',
        kind: 'Game',
        baseCost: 0.6,
        qualCostSlope: 0.25,
        minPrice: 2,
        maxPrice: 24,
        defPrice: 7,
        idealPrice: 11,
        baseDailyDemand: 5.4,
        goodQuotes: ['"Way better than scrolling videos — my brother is hooked!"', '"Instant buy on ce://trana! 5 stars!"', '"The 60 FPS voxel level goes crazy!"'],
        priceyQuotes: ['"Looks awesome but $PRICE is AAA territory..."', '"Maybe $9–$12 for an indie pack?"'],
        cheapQuotes: ['"Fun prototype! Polish the juice & I’d pay 2x!"', '"Found a funny bug, still worth $PRICE!"'],
      },
      {
        id: 'stickers',
        icon: '✨',
        name: 'Custom Vinyl Stickers',
        kind: 'Business',
        baseCost: 1.1,
        qualCostSlope: 0.28,
        minPrice: 2,
        maxPrice: 20,
        defPrice: 6,
        idealPrice: 9,
        baseDailyDemand: 6.2,
        goodQuotes: ['"Waterproof holographic finish!! Slapped it on my laptop!"', '"Bought a pack for my entire robotics club!"', '"Best $PRICE I spent all week!"'],
        priceyQuotes: ['"$PRICE for stickers?? Wild!"', '"Love the art, little pricey though."'],
        cheapQuotes: ['"Peels a bit — upgrade vinyl quality!"', '"Cute design, want thicker laminate!"'],
      },
      {
        id: 'scans3d',
        icon: '🛸',
        name: 'Drone / 3D Scans',
        kind: 'Hardware',
        baseCost: 8.5,
        qualCostSlope: 1.6,
        minPrice: 18,
        maxPrice: 95,
        defPrice: 44,
        idealPrice: 58,
        baseDailyDemand: 1.45,
        goodQuotes: ['"Saved our bike shop hours of CAD work — worth every penny!"', '"Cleanest 3D mesh I’ve ever seen — booking another scan!"', '"Shared your ce:// link with 3 local makers!"'],
        priceyQuotes: ['"Pro quality, but $PRICE is over our weekend budget."', '"Need a starter tier under $65!"'],
        cheapQuotes: ['"Mesh has holes — spend more time on scan quality!"', '"Cheap scan, needed manual cleanup."'],
      },
    ];

    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const DAY_MULT = [0.78, 0.85, 0.92, 1.0, 1.22, 1.68, 1.55];

    let venture = VENTURES[0];
    let price = venture.defPrice;
    let quality = 5;

    let simActive = false;
    let simDone = false;
    let simTimer = 0;
    let revealedDays = 0;
    let dayBars = [];
    let barAnim = [0, 0, 0, 0, 0, 0, 0];
    let totalProfit = 0;
    let totalRevenue = 0;
    let totalUnits = 0;
    let displayProfit = 0;
    let tickerMsgs = [];

    function economics(v, p, q) {
      const unitCost = v.baseCost + q * v.qualCostSlope;
      const margin = p - unitCost;
      const marginPct = p > 0 ? (margin / p) * 100 : 0;
      const fairPrice = v.idealPrice * (0.58 + 0.068 * q);
      const ratio = p / Math.max(1, fairPrice);
      const priceFactor = ratio <= 1 ? Math.pow(1 / Math.max(0.45, ratio), 0.72) : Math.exp(-2.15 * (ratio - 1));
      const qualFactor = 0.45 + 0.115 * q;
      const dailyUnits = Math.max(0, v.baseDailyDemand * priceFactor * qualFactor);
      const estWeekProfit = dailyUnits * 8.0 * margin;
      return { unitCost, margin, marginPct, fairPrice, dailyUnits, estWeekProfit };
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-pill-row" data-role="venture-pills">
        ${VENTURES.map((v, i) => `<button type="button" class="tlab-choice-pill ${i === 0 ? 'active' : ''}" data-vid="${v.id}">${v.icon} ${esc(v.name)}</button>`).join('')}
      </div>
      <div class="tlab-metrics-row" data-role="metrics">
        <div class="tlab-metric"><span class="tlab-metric-k">Unit Cost</span><span class="tlab-metric-v" data-m="cost">$5.56</span></div>
        <div class="tlab-metric"><span class="tlab-metric-k">Margin / Unit</span><span class="tlab-metric-v good" data-m="margin">$10.44</span></div>
        <div class="tlab-metric"><span class="tlab-metric-k">Est. Demand</span><span class="tlab-metric-v" data-m="demand">6/day</span></div>
        <div class="tlab-metric"><span class="tlab-metric-k">7-Day Profit</span><span class="tlab-metric-v warn" data-m="profit">$0</span></div>
      </div>
      <div class="tlab-sliders">
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Sale Price</span><span class="tlab-slider-val" data-role="p-val">$12</span></span>
          <input class="tlab-range" type="range" min="4" max="36" step="1" value="12" data-role="p-slider">
        </label>
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Craft Quality</span><span class="tlab-slider-val" data-role="q-val">5 / 10</span></span>
          <input class="tlab-range" type="range" min="1" max="10" step="1" value="5" data-role="q-slider">
        </label>
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-primary" data-role="sim-btn">▶ Simulate 7-Day Launch</button>
      </div>
      <div class="tlab-biz-ticker" data-role="ticker">
        <div class="tlab-biz-msg"><span class="tlab-biz-day">READY</span><span>Pick a venture, dial Price &amp; Craft Quality, and launch your 7-day market test!</span></div>
      </div>
      <div class="tlab-foreman-cta" data-role="foreman-cta" hidden>
        <div>
          <strong style="font-size:13.5px">Turn this winning model into a real business!</strong>
          <div class="sm muted" data-role="foreman-sub">Auto-creates milestones &amp; storefront plan in Foreman.</div>
        </div>
        <button type="button" class="tlab-btn tlab-btn-live" data-role="foreman-btn">🚀 Build This For Real With Kindly &amp; Foreman</button>
      </div>
    `;

    const pSlider = rt.controlsEl.querySelector('[data-role="p-slider"]');
    const qSlider = rt.controlsEl.querySelector('[data-role="q-slider"]');
    const pVal = rt.controlsEl.querySelector('[data-role="p-val"]');
    const qVal = rt.controlsEl.querySelector('[data-role="q-val"]');
    const simBtn = rt.controlsEl.querySelector('[data-role="sim-btn"]');
    const tickerEl = rt.controlsEl.querySelector('[data-role="ticker"]');
    const foremanCta = rt.controlsEl.querySelector('[data-role="foreman-cta"]');
    const foremanBtn = rt.controlsEl.querySelector('[data-role="foreman-btn"]');
    const foremanSub = rt.controlsEl.querySelector('[data-role="foreman-sub"]');
    const mCost = rt.controlsEl.querySelector('[data-m="cost"]');
    const mMargin = rt.controlsEl.querySelector('[data-m="margin"]');
    const mDemand = rt.controlsEl.querySelector('[data-m="demand"]');
    const mProfit = rt.controlsEl.querySelector('[data-m="profit"]');

    function refreshEconomics() {
      const ec = economics(venture, price, quality);
      pVal.textContent = `$${price}`;
      qVal.textContent = `${quality} / 10`;
      mCost.textContent = `$${ec.unitCost.toFixed(2)}`;
      mMargin.textContent = `${ec.margin >= 0 ? '+' : ''}$${ec.margin.toFixed(2)} (${Math.round(ec.marginPct)}%)`;
      mMargin.className = `tlab-metric-v ${ec.margin <= 0 ? 'bad' : ec.marginPct < 30 ? 'warn' : 'good'}`;
      mDemand.textContent = `${ec.dailyUnits.toFixed(1)}/day`;
      if (!simActive && !simDone) {
        mProfit.textContent = `~$${Math.round(ec.estWeekProfit)}`;
        mProfit.className = `tlab-metric-v ${ec.estWeekProfit >= 250 ? 'good' : ec.estWeekProfit > 0 ? 'warn' : 'bad'}`;
      }
    }

    function renderTicker() {
      tickerEl.innerHTML = tickerMsgs
        .slice(-5)
        .reverse()
        .map((m) => `<div class="tlab-biz-msg"><span class="tlab-biz-day">${esc(m.day)}</span><span>${esc(m.text)}</span></div>`)
        .join('');
    }

    function startSim() {
      const ec = economics(venture, price, quality);
      dayBars = [];
      barAnim = [0, 0, 0, 0, 0, 0, 0];
      totalProfit = 0;
      totalRevenue = 0;
      totalUnits = 0;
      displayProfit = 0;
      revealedDays = 0;
      simTimer = 0;
      simActive = true;
      simDone = false;
      tickerMsgs = [{ day: 'LAUNCH', text: `Opened ${venture.name} at $${price} (Quality ${quality}/10)...` }];
      renderTicker();

      for (let d = 0; d < 7; d++) {
        const jitter = 0.88 + Math.random() * 0.24;
        const units = Math.max(0, Math.round(ec.dailyUnits * DAY_MULT[d] * jitter));
        const rev = units * price;
        const prof = units * ec.margin;
        let quote;
        if (ec.margin <= 0) {
          quote = `Sold ${units}, but cost ($${ec.unitCost.toFixed(2)}) > price ($${price})! Losing money!`;
        } else if (price > ec.fairPrice * 1.28) {
          quote = venture.priceyQuotes[d % venture.priceyQuotes.length].replace('$PRICE', `$${price}`);
        } else if (quality <= 4) {
          quote = venture.cheapQuotes[d % venture.cheapQuotes.length].replace('$PRICE', `$${price}`);
        } else {
          quote = venture.goodQuotes[d % venture.goodQuotes.length].replace('$PRICE', `$${price}`);
        }
        dayBars.push({ day: DAYS[d], units, rev, prof, quote });
      }
      simBtn.textContent = '⏳ Launching 7-Day Test...';
      simBtn.disabled = true;
      SFX.tap();
    }

    rt.controlsEl.querySelector('[data-role="venture-pills"]').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vid]');
      if (!btn) return;
      const found = VENTURES.find((v) => v.id === btn.dataset.vid);
      if (!found) return;
      venture = found;
      price = venture.defPrice;
      pSlider.min = String(venture.minPrice);
      pSlider.max = String(venture.maxPrice);
      pSlider.value = String(price);
      rt.controlsEl.querySelectorAll('[data-vid]').forEach((b) => b.classList.toggle('active', b === btn));
      simActive = false;
      simDone = false;
      dayBars = [];
      simBtn.disabled = false;
      simBtn.textContent = '▶ Simulate 7-Day Launch';
      SFX.tick();
      refreshEconomics();
    });

    pSlider.addEventListener('input', () => {
      price = Number(pSlider.value);
      if (!simActive) { simDone = false; }
      refreshEconomics();
    });
    qSlider.addEventListener('input', () => {
      quality = Number(qSlider.value);
      if (!simActive) { simDone = false; }
      refreshEconomics();
    });
    simBtn.addEventListener('click', startSim);

    foremanBtn.addEventListener('click', () => {
      const ec = economics(venture, price, quality);
      SFX.win();
      safeCall(callbacks.onBuildForeman, {
        labId: 'weekend-biz',
        ventureId: venture.id,
        ventureName: venture.name,
        kind: venture.kind,
        title: `${venture.name} ($${price} Launch)`,
        price,
        quality,
        unitCost: Number(ec.unitCost.toFixed(2)),
        netProfit: Math.round(totalProfit),
        totalSales: totalUnits,
        vision: `Launch ${venture.name} at $${price} (craft quality ${quality}/10, unit cost $${ec.unitCost.toFixed(2)}). Simulated 7-day net profit: $${Math.round(totalProfit)} across ${totalUnits} orders.`,
      });
    });

    rt.onReset(() => {
      simActive = false;
      simDone = false;
      dayBars = [];
      totalProfit = 0;
      displayProfit = 0;
      simBtn.disabled = false;
      simBtn.textContent = '▶ Simulate 7-Day Launch';
      refreshEconomics();
    });

    refreshEconomics();

    rt.onFrame((ctx, w, h, dt) => {
      if (simActive) {
        simTimer += dt;
        const nextReveal = Math.min(7, Math.floor(simTimer / 0.42) + 1);
        while (revealedDays < nextReveal) {
          const d = dayBars[revealedDays];
          totalUnits += d.units;
          totalRevenue += d.rev;
          totalProfit += d.prof;
          tickerMsgs.push({ day: d.day.toUpperCase(), text: `${d.units} sold (${d.prof >= 0 ? '+' : '-'}$${Math.abs(Math.round(d.prof))}) — ${d.quote}` });
          renderTicker();
          const barX = 46 + (revealedDays + 0.5) * ((w - 72) / 7);
          if (d.prof > 0) {
            SFX.cash();
            rt.fx.popup(barX, h * 0.4, `+$${Math.round(d.prof)}`, '#9bd16b');
          } else {
            SFX.fail();
            rt.fx.popup(barX, h * 0.48, `-$${Math.abs(Math.round(d.prof))}`, '#f06565');
          }
          revealedDays++;
        }
        for (let i = 0; i < revealedDays; i++) {
          barAnim[i] = Math.min(1, barAnim[i] + dt * 4.5);
        }
        displayProfit = lerp(displayProfit, totalProfit, clamp(dt * 8, 0, 1));
        mProfit.textContent = `${totalProfit >= 0 ? '+' : '-'}$${Math.abs(Math.round(displayProfit))}`;
        mProfit.className = `tlab-metric-v ${totalProfit >= 250 ? 'good' : totalProfit > 0 ? 'warn' : 'bad'}`;

        if (revealedDays >= 7 && barAnim[6] >= 0.99) {
          simActive = false;
          simDone = true;
          displayProfit = totalProfit;
          simBtn.disabled = false;
          simBtn.textContent = '▶ Run Another 7-Day Launch';
          if (totalProfit >= 250) {
            foremanCta.hidden = false;
            foremanSub.textContent = `${venture.name} cleared $${Math.round(totalProfit)} net profit (${totalUnits} orders)!`;
            rt.markSolved(120, 'Profitable Weekend Business Model!');
          } else {
            SFX.fail();
            tickerMsgs.push({ day: 'TIP', text: `Cleared $${Math.round(totalProfit)} (goal $250+). Try raising Craft Quality or tuning Price!` });
            renderTicker();
          }
        }
      }

      // Draw Canvas Background
      ctx.fillStyle = '#090d0b';
      ctx.fillRect(0, 0, w, h);

      if (dayBars.length === 0) {
        // Pre-launch: Live Demand & Profit Curve preview!
        const padL = 44;
        const padR = 24;
        const padT = 62;
        const padB = 34;
        const gw = w - padL - padR;
        const gh = h - padT - padB;

        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = padT + (gh * i) / 4;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + gw, y); ctx.stroke();
        }

        // Compute curve across price range
        const pts = [];
        let maxP = 300;
        for (let i = 0; i <= 40; i++) {
          const p = lerp(venture.minPrice, venture.maxPrice, i / 40);
          const ec = economics(venture, p, quality);
          if (ec.estWeekProfit > maxP) maxP = ec.estWeekProfit;
          pts.push({ p, prof: ec.estWeekProfit, dem: ec.dailyUnits });
        }
        const yForProf = (v) => padT + gh - clamp(v / (maxP * 1.15), -0.1, 1) * gh;

        // $250 target line
        const y250 = yForProf(250);
        ctx.save();
        ctx.strokeStyle = 'rgba(155, 209, 107, 0.5)';
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(padL, y250); ctx.lineTo(padL + gw, y250); ctx.stroke();
        ctx.fillStyle = '#9bd16b';
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText('$250 GOAL', padL + gw, y250 - 5);
        ctx.restore();

        // Profit curve fill & stroke
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const x = padL + (idx / 40) * gw;
          const y = yForProf(pt.prof);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = '#f5a524';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Current price dot
        const curEc = economics(venture, price, quality);
        const curX = padL + ((price - venture.minPrice) / Math.max(1, venture.maxPrice - venture.minPrice)) * gw;
        const curY = yForProf(curEc.estWeekProfit);
        ctx.fillStyle = curEc.estWeekProfit >= 250 ? '#9bd16b' : '#f5a524';
        ctx.beginPath();
        ctx.arc(curX, curY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090a09';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#eef0ec';
        ctx.font = '700 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`$${price} → ~$${Math.round(curEc.estWeekProfit)}`, clamp(curX, padL + 54, w - 66), Math.max(padT + 14, curY - 12));

        ctx.fillStyle = '#9aa097';
        ctx.font = '600 10px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`PRICE $${venture.minPrice}`, padL, h - 12);
        ctx.textAlign = 'right';
        ctx.fillText(`PRICE $${venture.maxPrice}`, padL + gw, h - 12);
        ctx.textAlign = 'center';
        ctx.fillText('7-DAY PROFIT VS. PRICE CURVE', padL + gw * 0.5, h - 12);

        rt.setHudLeft(`${venture.icon} ${venture.name}\nEst. Profit: ~$${Math.round(curEc.estWeekProfit)}`);
      } else {
        // 7-Day Animated Bar Chart!
        const padL = 36;
        const padR = 24;
        const padT = 66;
        const padB = 34;
        const gw = w - padL - padR;
        const gh = h - padT - padB;
        const maxBar = Math.max(90, ...dayBars.map((d) => Math.abs(d.prof) * 1.2));
        const slotW = gw / 7;
        const barW = Math.min(48, slotW * 0.64);
        const baseY = padT + gh;

        // Baseline
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(padL, baseY); ctx.lineTo(padL + gw, baseY); ctx.stroke();

        for (let i = 0; i < 7; i++) {
          const d = dayBars[i];
          const bx = padL + i * slotW + (slotW - barW) * 0.5;
          if (i < revealedDays) {
            const frac = barAnim[i];
            const bh = clamp((Math.abs(d.prof) / maxBar) * gh, 4, gh) * frac;
            const col = d.prof < 0 ? '#f06565' : i >= 5 ? '#9bd16b' : '#f5a524';
            ctx.fillStyle = col;
            ctx.fillRect(bx, baseY - bh, barW, bh);
            ctx.fillStyle = '#eef0ec';
            ctx.font = '700 10.5px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${d.prof >= 0 ? '+' : '-'}$${Math.abs(Math.round(d.prof))}`, bx + barW * 0.5, baseY - bh - 6);
          }
          ctx.fillStyle = i >= 5 ? '#9bd16b' : '#9aa097';
          ctx.font = '700 11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(DAYS[i], bx + barW * 0.5, h - 12);
        }

        // Big cash counter readout
        ctx.fillStyle = totalProfit >= 250 ? '#9bd16b' : totalProfit >= 0 ? '#f5a524' : '#f06565';
        ctx.font = '800 18px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`NET PROFIT: ${totalProfit >= 0 ? '+' : '-'}$${Math.abs(Math.round(displayProfit))}`, w * 0.5, 52);

        rt.setHudLeft(
          `DAY ${revealedDays}/7 · ORDERS: ${totalUnits}\n` +
          `REV: $${Math.round(totalRevenue)} · NET: $${Math.round(displayProfit)}`
        );
      }

      if (!rt.solved) {
        rt.setMission(`Goal: Clear $250+ net profit`);
      }
    });
  }

  // ==========================================================================
  // LAB 5: ai-gradient — Train an AI Brain Live (Gradient Descent)
  // ==========================================================================
  function initAiGradient(rt) {
    // Classic Double-Well Neural Loss Landscape:
    // Local Minimum trap at w ≈ -0.94 (L ≈ 0.453), central ridge at w ≈ -0.12 (L ≈ 0.71),
    // deep Global Minimum valley at w ≈ +1.06 (L ≈ 0.014).
    // lr = 0.02 creeps like a snail; lr = 0.15–0.35 converges smoothly; lr >= 0.95 EXPLODES!
    const W_MIN = -1.68;
    const W_MAX = 1.68;

    function lossAt(w) {
      return 0.46 * Math.pow(w * w - 1, 2) - 0.22 * w + 0.24;
    }

    function gradAt(w) {
      return 1.84 * w * (w * w - 1) - 0.22;
    }

    let lr = 0.22;
    let wPos = 0.15;
    let visW = wPos;
    let epoch = 0;
    let autoTrain = false;
    let autoAcc = 0;
    let exploded = false;
    let trail = [];
    let lossHistory = [];
    let statusNote = 'Tap curve or hit Step / Auto-Train to roll into the Global Minimum!';

    function dropMarble(startW) {
      const starts = [0.15, 1.52, -0.45, 0.28, -1.42];
      wPos = startW !== undefined ? clamp(startW, W_MIN + 0.05, W_MAX - 0.05) : starts[Math.floor(Math.random() * starts.length)];
      visW = wPos;
      epoch = 0;
      exploded = false;
      trail = [{ w: wPos, l: lossAt(wPos) }];
      lossHistory = [lossAt(wPos)];
      statusNote = 'Marble dropped! Hit ⏭ Step or ▶ Auto-Train.';
      updateFormula();
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-formula-bar" data-role="formula"></div>
      <div class="tlab-sliders">
        <label class="tlab-slider-field">
          <span class="tlab-slider-head"><span>Learning Rate (lr)</span><span class="tlab-slider-val" data-role="lr-val">0.22 (Sweet Spot)</span></span>
          <input class="tlab-range" type="range" min="0.02" max="1.20" step="0.01" value="0.22" data-role="lr-slider">
        </label>
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-primary" data-role="auto-btn">▶ Auto-Train</button>
        <button type="button" class="tlab-btn" data-role="step-btn">⏭ Step</button>
        <button type="button" class="tlab-btn" data-role="drop-btn">🎯 Drop Marble</button>
      </div>
    `;

    const formulaEl = rt.controlsEl.querySelector('[data-role="formula"]');
    const lrSlider = rt.controlsEl.querySelector('[data-role="lr-slider"]');
    const lrVal = rt.controlsEl.querySelector('[data-role="lr-val"]');
    const autoBtn = rt.controlsEl.querySelector('[data-role="auto-btn"]');
    const stepBtn = rt.controlsEl.querySelector('[data-role="step-btn"]');
    const dropBtn = rt.controlsEl.querySelector('[data-role="drop-btn"]');

    function lrTag(v) {
      if (v <= 0.06) return 'Snail 🐌';
      if (v <= 0.42) return 'Sweet Spot';
      if (v <= 0.80) return 'Bouncy';
      return 'Explodes! 💥';
    }

    function updateFormula() {
      const l = lossAt(wPos);
      const g = gradAt(wPos);
      lrVal.textContent = `${lr.toFixed(2)} (${lrTag(lr)})`;
      formulaEl.textContent =
        `w = w - lr × ∇L(w)  |  w = ${wPos.toFixed(3)} · ∇L = ${g.toFixed(3)} · Loss = ${l.toFixed(3)} · Epoch ${epoch}\n` +
        statusNote;
    }

    function stepOnce() {
      if (exploded) {
        dropMarble(0.15);
      }
      const g = gradAt(wPos);
      const nextW = wPos - lr * g;
      epoch++;

      if (Math.abs(nextW) > 2.35 || !Number.isFinite(nextW)) {
        exploded = true;
        autoTrain = false;
        autoBtn.textContent = '▶ Auto-Train';
        wPos = clamp(nextW, W_MIN, W_MAX);
        SFX.spark();
        rt.fx.addShake(9);
        rt.fx.popup(rt.width * 0.5, rt.height * 0.36, '💥 GRADIENT EXPLODED!', '#f06565');
        statusNote = `Learning rate (${lr.toFixed(2)}) is too high — weights overshot and exploded! Lower lr and Drop Marble.`;
        updateFormula();
        return;
      }

      wPos = nextW;
      const curL = lossAt(wPos);
      trail.push({ w: wPos, l: curL });
      if (trail.length > 24) trail.shift();
      lossHistory.push(curL);
      if (lossHistory.length > 40) lossHistory.shift();

      SFX.tick();

      if (curL < 0.08) {
        autoTrain = false;
        autoBtn.textContent = '▶ Auto-Train';
        statusNote = `Converged to Global Minimum (Loss ${curL.toFixed(3)} < 0.08) in ${epoch} epochs!`;
        rt.markSolved(90, 'Trained AI to Global Minimum!');
      } else if (Math.abs(g) < 0.06 && curL >= 0.25) {
        autoTrain = false;
        autoBtn.textContent = '▶ Auto-Train';
        statusNote = '🪤 Trapped in a Local Minimum! Tap the right side of the curve or raise lr to escape!';
        rt.fx.popup(rt.width * 0.36, rt.height * 0.45, 'LOCAL MINIMUM TRAP!', '#f5a524');
      } else if (lr <= 0.05) {
        statusNote = '🐌 Learning rate is super small — creeping slowly! Try ~0.20–0.35.';
      } else if (lr >= 0.84) {
        statusNote = '⚠️ High learning rate oscillating wildly across the valley!';
      } else {
        statusNote = `Descending gradient (step Δw = ${(-lr * g).toFixed(3)})...`;
      }
      updateFormula();
    }

    lrSlider.addEventListener('input', () => {
      lr = Number(lrSlider.value);
      updateFormula();
    });

    stepBtn.addEventListener('click', stepOnce);
    dropBtn.addEventListener('click', () => {
      autoTrain = false;
      autoBtn.textContent = '▶ Auto-Train';
      SFX.tap();
      dropMarble();
    });
    autoBtn.addEventListener('click', () => {
      if (exploded || lossAt(wPos) < 0.08) dropMarble(0.15);
      autoTrain = !autoTrain;
      autoAcc = 0;
      autoBtn.textContent = autoTrain ? '⏸ Pause Training' : '▶ Auto-Train';
      SFX.tap();
    });

    function onPointerDown(ev) {
      ev.preventDefault();
      const pt = rt.getCanvasPoint(ev);
      const padL = 34;
      const padR = 24;
      const frac = clamp((pt.x - padL) / Math.max(1, rt.width - padL - padR), 0, 1);
      autoTrain = false;
      autoBtn.textContent = '▶ Auto-Train';
      SFX.tap();
      dropMarble(lerp(W_MIN, W_MAX, frac));
    }
    rt.canvas.addEventListener('pointerdown', onPointerDown);
    rt.addCleanup(() => rt.canvas.removeEventListener('pointerdown', onPointerDown));

    rt.onReset(() => {
      autoTrain = false;
      autoBtn.textContent = '▶ Auto-Train';
      lr = 0.22;
      lrSlider.value = '0.22';
      dropMarble(0.15);
    });

    dropMarble(0.15);

    rt.onFrame((ctx, w, h, dt) => {
      if (autoTrain) {
        autoAcc += dt;
        if (autoAcc >= 0.22) {
          autoAcc = 0;
          stepOnce();
        }
      }
      visW = lerp(visW, wPos, clamp(dt * 12, 0, 1));

      const padL = 34;
      const padR = 24;
      const padT = 56;
      const padB = 30;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const xForW = (wv) => padL + ((wv - W_MIN) / (W_MAX - W_MIN)) * gw;
      const yForL = (lv) => padT + gh - clamp(lv / 1.45, 0, 1) * gh;

      // Dark neural canvas
      ctx.fillStyle = '#070a10';
      ctx.fillRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gy = padT + (gh * i) / 4;
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + gw, gy); ctx.stroke();
      }

      // Global Minimum Target Band (Loss < 0.08)
      const yGoal = yForL(0.08);
      ctx.fillStyle = 'rgba(155, 209, 107, 0.14)';
      ctx.fillRect(padL, yGoal, gw, padT + gh - yGoal);
      ctx.strokeStyle = 'rgba(155, 209, 107, 0.55)';
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(padL, yGoal); ctx.lineTo(padL + gw, yGoal); ctx.stroke();
      ctx.setLineDash([]);

      // Filled gradient under curve
      ctx.beginPath();
      const samples = 140;
      for (let i = 0; i <= samples; i++) {
        const wv = lerp(W_MIN, W_MAX, i / samples);
        const x = xForW(wv);
        const y = yForL(lossAt(wv));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const fillGrad = ctx.createLinearGradient(0, padT, 0, padT + gh);
      fillGrad.addColorStop(0, 'rgba(167, 139, 250, 0.25)');
      fillGrad.addColorStop(1, 'rgba(92, 158, 245, 0.02)');
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineTo(padL + gw, padT + gh);
      ctx.lineTo(padL, padT + gh);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Callout labels for Local Min & Global Min
      const locX = xForW(-0.94);
      const locY = yForL(lossAt(-0.94));
      ctx.fillStyle = '#f5a524';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOCAL DIP', locX, locY + 18);

      const globX = xForW(1.06);
      const globY = yForL(lossAt(1.06));
      ctx.fillStyle = '#9bd16b';
      ctx.fillText('★ GLOBAL MIN', globX, globY - 12);

      // Step jump trail
      if (trail.length > 1) {
        ctx.strokeStyle = 'rgba(245, 165, 36, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        trail.forEach((pt, idx) => {
          const tx = xForW(pt.w);
          const ty = yForL(pt.l);
          if (idx === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        });
        ctx.stroke();
        for (let i = 0; i < trail.length - 1; i++) {
          ctx.fillStyle = 'rgba(245, 165, 36, 0.65)';
          ctx.beginPath();
          ctx.arc(xForW(trail[i].w), yForL(trail[i].l), 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Tangent slope line at marble
      const mx = xForW(visW);
      const curL = lossAt(visW);
      const my = yForL(curL);
      const g = gradAt(visW);
      const dw = 0.22;
      ctx.strokeStyle = 'rgba(92, 158, 245, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(xForW(visW - dw), yForL(curL - g * dw));
      ctx.lineTo(xForW(visW + dw), yForL(curL + g * dw));
      ctx.stroke();

      // Glowing AI Weight Marble
      const mColor = exploded ? '#f06565' : curL < 0.08 ? '#9bd16b' : '#f5a524';
      const glow = ctx.createRadialGradient(mx, my, 2, mx, my, 20);
      glow.addColorStop(0, mColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = mColor;
      ctx.beginPath();
      ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090a09';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mini Loss Sparkline (bottom-left)
      if (lossHistory.length > 1) {
        const sx = padL + 6;
        const sy = h - 76;
        const sw = 88;
        const sh = 38;
        ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.strokeRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#9bd16b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        lossHistory.forEach((lv, i) => {
          const px = sx + 4 + (i / Math.max(1, lossHistory.length - 1)) * (sw - 8);
          const py = sy + sh - 4 - clamp(lv / 1.4, 0, 1) * (sh - 10);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(238,240,236,0.35)';
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TAP CURVE ANYWHERE TO DROP MARBLE', w * 0.5, h - 10);

      rt.setHudLeft(`LOSS: ${curL.toFixed(3)} (target < 0.08)\nLR: ${lr.toFixed(2)} · EPOCH: ${epoch}`);
      if (!rt.solved) {
        rt.setMission(`Goal: Reach Global Min (Loss < 0.08)`);
      }
    });
  }

  // ==========================================================================
  // LAB 6: planet-gravity — How High Can You Jump on All 8 Planets?
  // ==========================================================================
  function initPlanetGravity(rt) {
    const PLANETS = [
      { id: 'mercury', name: 'Mercury', g: 3.70, skyTop: '#05060a', skyBot: '#1d1c24', ground: '#8c867d', accent: '#cbd5e1', ring: false, fact: 'Airless craters & blazing sun — 2.6× Earth jump!' },
      { id: 'venus', name: 'Venus', g: 8.87, skyTop: '#3d2409', skyBot: '#b67422', ground: '#784212', accent: '#fcd34d', ring: false, fact: 'Crushing golden clouds, almost Earth-like gravity.' },
      { id: 'earth', name: 'Earth', g: 9.81, skyTop: '#0d2645', skyBot: '#29658a', ground: '#2e693b', accent: '#9bd16b', ring: false, fact: 'Home baseline: 9.81 m/s²!' },
      { id: 'mars', name: 'Mars', g: 3.71, skyTop: '#2b0f0a', skyBot: '#8f3922', ground: '#a64b2a', accent: '#fb923c', ring: false, fact: 'Red dust & 38% Earth gravity — slam-dunk paradise!' },
      { id: 'jupiter', name: 'Jupiter', g: 24.79, skyTop: '#2b1b12', skyBot: '#94623d', ground: '#c48f65', accent: '#f5a524', ring: false, fact: '2.5× Earth gravity — feels like wearing a car on your back!' },
      { id: 'saturn', name: 'Saturn', g: 10.44, skyTop: '#161421', skyBot: '#73623e', ground: '#bfa771', accent: '#fde047', ring: true, fact: 'Giant gas world with dazzling ice rings — nearly 1.06g!' },
      { id: 'uranus', name: 'Uranus', g: 8.69, skyTop: '#0a222b', skyBot: '#2d7a8a', ground: '#56b5c4', accent: '#67e8f9', ring: true, fact: 'Sideways ice giant — surprisingly lighter than Earth!' },
      { id: 'neptune', name: 'Neptune', g: 11.15, skyTop: '#070f2b', skyBot: '#1d408f', ground: '#2c5bc9', accent: '#60a5fa', ring: false, fact: 'Supersonic cobalt storms at 1.14× Earth gravity!' },
    ];

    const V0 = 5.0; // m/s athletic upward launch velocity
    let activePlanet = PLANETS[2]; // Earth default
    const tested = new Map(); // id -> { name, heightM, color }
    let astroY = 0; // meters above surface
    let astroVy = 0;
    let jumping = false;
    let crouch = 0;
    let arcPts = [];
    let currentPeakM = 0;
    let hangTimeS = 0;

    function theoreticalH(g) {
      return (V0 * V0) / (2 * g);
    }

    rt.controlsEl.innerHTML = `
      <div class="tlab-formula-bar" data-role="formula"></div>
      <div class="tlab-pill-row" data-role="planet-pills">
        ${PLANETS.map((p) => `<button type="button" class="tlab-choice-pill ${p.id === activePlanet.id ? 'active' : ''}" data-pid="${p.id}"><span class="tlab-swatch" style="background:${p.accent}"></span>${p.name}</button>`).join('')}
      </div>
      <div class="tlab-actions">
        <button type="button" class="tlab-btn tlab-btn-primary" data-role="jump-btn">⬆ JUMP ON EARTH</button>
      </div>
    `;

    const formulaEl = rt.controlsEl.querySelector('[data-role="formula"]');
    const jumpBtn = rt.controlsEl.querySelector('[data-role="jump-btn"]');
    const pillsWrap = rt.controlsEl.querySelector('[data-role="planet-pills"]');

    function syncUI() {
      const hMax = theoreticalH(activePlanet.g);
      const tHang = (2 * V0) / activePlanet.g;
      jumpBtn.textContent = `⬆ JUMP ON ${activePlanet.name.toUpperCase()}`;
      formulaEl.textContent =
        `h = v₀² / (2g) = ${V0.toFixed(1)}² / (2 × ${activePlanet.g.toFixed(2)}) = ${hMax.toFixed(2)} m  |  Hang Time = ${tHang.toFixed(2)} s\n` +
        `${activePlanet.name}: ${activePlanet.fact}`;
      pillsWrap.querySelectorAll('[data-pid]').forEach((b) => {
        const id = b.dataset.pid;
        b.classList.toggle('active', id === activePlanet.id);
        b.classList.toggle('visited', tested.has(id));
      });
      if (!rt.solved) {
        rt.setMission(`Compare ${Math.min(3, tested.size)}/3 planets (jump to record!)`);
      }
    }

    function doJump() {
      astroY = 0;
      astroVy = V0;
      jumping = true;
      crouch = 1;
      arcPts = [];
      currentPeakM = 0;
      hangTimeS = 0;
      const hEst = theoreticalH(activePlanet.g);
      SFX.jump(hEst / 2.5);
      rt.fx.burst(rt.width * 0.45, rt.height - 40, 14, [activePlanet.accent, '#eef0ec'], {
        angleBase: -Math.PI * 0.5,
        spread: 1.8,
        minSpeed: 30,
        maxSpeed: 120,
        gravity: 160,
        lifeMin: 0.25,
        lifeMax: 0.55,
      });
      if (!tested.has(activePlanet.id)) {
        tested.set(activePlanet.id, { name: activePlanet.name, heightM: hEst, color: activePlanet.accent });
        syncUI();
        if (tested.size >= 3 && !rt.solved) {
          rt.markSolved(75, 'Explored Gravity Across Planets!');
        }
      }
    }

    pillsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pid]');
      if (!btn) return;
      const found = PLANETS.find((p) => p.id === btn.dataset.pid);
      if (!found) return;
      activePlanet = found;
      jumping = false;
      astroY = 0;
      astroVy = 0;
      arcPts = [];
      SFX.tick();
      syncUI();
    });

    jumpBtn.addEventListener('click', doJump);

    function onPointerDown(ev) {
      ev.preventDefault();
      doJump();
    }
    rt.canvas.addEventListener('pointerdown', onPointerDown);
    rt.addCleanup(() => rt.canvas.removeEventListener('pointerdown', onPointerDown));

    function onKey(ev) {
      if (ev.code === 'Space' && rt.shell.contains(document.activeElement)) {
        ev.preventDefault();
        doJump();
      }
    }
    rt.shell.addEventListener('keydown', onKey);
    rt.addCleanup(() => rt.shell.removeEventListener('keydown', onKey));

    rt.onReset(() => {
      tested.clear();
      activePlanet = PLANETS[2];
      jumping = false;
      astroY = 0;
      astroVy = 0;
      arcPts = [];
      syncUI();
    });

    syncUI();

    rt.onFrame((ctx, w, h, dt, t) => {
      if (crouch > 0) crouch = Math.max(0, crouch - dt * 5);
      if (jumping) {
        hangTimeS += dt;
        astroVy -= activePlanet.g * dt;
        astroY += astroVy * dt;
        if (astroY > currentPeakM) currentPeakM = astroY;
        arcPts.push({ t: hangTimeS, y: Math.max(0, astroY) });
        if (astroY <= 0) {
          astroY = 0;
          astroVy = 0;
          jumping = false;
          SFX.land();
          rt.fx.popup(w * 0.45, h - 85, `PEAK: ${currentPeakM.toFixed(2)} m!`, activePlanet.accent);
        }
      }

      const groundY = h - 38;
      const maxScaleM = 4.0;
      const pxPerM = (groundY - 58) / maxScaleM;
      const yForM = (m) => groundY - clamp(m, 0, maxScaleM) * pxPerM;

      // Planet Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, activePlanet.skyTop);
      sky.addColorStop(1, activePlanet.skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 89 + 13) % 100) * 0.01 * w;
        const sy = ((i * 47 + 7) % 52) * 0.01 * h;
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;

      // Planetary Ring for Saturn / Uranus
      if (activePlanet.ring) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(w * 0.25, h * 0.25, 190, 32, activePlanet.id === 'uranus' ? 1.35 : -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ground horizon with craters / cloud deck
      ctx.fillStyle = activePlanet.ground;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let cx = 24; cx < w; cx += 92) {
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 14, 24, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Left Altitude Ruler (0m -> 4m)
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let m = 1; m <= 4; m++) {
        const ry = yForM(m);
        ctx.beginPath(); ctx.moveTo(28, ry); ctx.lineTo(w - 118, ry); ctx.stroke();
        ctx.fillStyle = 'rgba(238,240,236,0.55)';
        ctx.font = '600 10px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${m}m`, 6, ry + 3);
      }

      // Right Side: Compared Planets Peak Markers!
      const compX = w - 110;
      ctx.fillStyle = 'rgba(7, 10, 9, 0.62)';
      ctx.fillRect(compX, 52, 102, groundY - 54);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeRect(compX, 52, 102, groundY - 54);
      ctx.fillStyle = '#9aa097';
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('JUMP PEAKS', compX + 51, 65);

      let rowIdx = 0;
      tested.forEach((entry) => {
        const py = yForM(entry.heightM);
        ctx.strokeStyle = entry.color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(32, py); ctx.lineTo(compX, py); ctx.stroke();
        ctx.setLineDash([]);
        const ly = 80 + rowIdx * 15;
        ctx.fillStyle = entry.color;
        ctx.textAlign = 'left';
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillText(`${entry.name.slice(0, 4)} ${entry.heightM.toFixed(2)}m`, compX + 7, ly);
        rowIdx++;
      });

      // Jump arc trail
      const ax = w * 0.42;
      if (arcPts.length > 1) {
        ctx.strokeStyle = activePlanet.accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        const span = Math.max(1.2, (2 * V0) / activePlanet.g);
        arcPts.forEach((pt, idx) => {
          const px = ax - 60 + (pt.t / span) * 120;
          const py = yForM(pt.y) - 18;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw Astronaut
      const ay = yForM(astroY);
      const shadowScale = clamp(1 - astroY / 4.2, 0.28, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(ax, groundY + 3, 16 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(ax, ay + crouch * 4);
      // Backpack
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(-13, -34, 7, 17);
      // Legs
      ctx.fillStyle = '#dfe5ec';
      const legSpread = jumping ? 4 : 0;
      ctx.fillRect(-7 - legSpread * 0.4, -15, 5.5, 15);
      ctx.fillRect(1.5 + legSpread * 0.4, -15, 5.5, 15);
      // Torso
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(-8.5, -34, 17, 20);
      ctx.fillStyle = activePlanet.accent;
      ctx.fillRect(-5, -28, 10, 6);
      // Arms
      ctx.strokeStyle = '#eef2f5';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -30);
      ctx.lineTo(-15, jumping ? -41 : -20);
      ctx.moveTo(8, -30);
      ctx.lineTo(15, jumping ? -41 : -20);
      ctx.stroke();
      // Helmet & gold visor
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -43, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5a524';
      ctx.beginPath();
      ctx.ellipse(2.5, -43, 6.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(2, -46, 3.5, 2);
      ctx.restore();

      rt.setHudLeft(
        `PLANET: ${activePlanet.name} (g = ${activePlanet.g.toFixed(2)} m/s²)\n` +
        `ALT: ${astroY.toFixed(2)} m · MAX: ${theoreticalH(activePlanet.g).toFixed(2)} m`
      );
    });
  }

  // --------------------------------------------------------------------------
  // Lab Factory Dispatch
  // --------------------------------------------------------------------------
  const LAB_BUILDERS = {
    'voxel-physics': initVoxelPhysics,
    'rocket-orbit': initRocketOrbit,
    'robot-pwm': initRobotPwm,
    'weekend-biz': initWeekendBiz,
    'ai-gradient': initAiGradient,
    'planet-gravity': initPlanetGravity,
  };

  function list() {
    return LABS_META.map((m) => ({ ...m }));
  }

  function getById(labId) {
    const found = LABS_META.find((m) => m.id === labId);
    return found ? { ...found } : null;
  }

  function unmount(containerEl) {
    if (!containerEl) return;
    const prev = mountedHandles.get(containerEl);
    if (prev) prev.unmount();
  }

  function mount(containerEl, labId, callbacks = {}) {
    if (!containerEl || !(containerEl instanceof Element)) {
      throw new Error('TranaLabs.mount requires a valid DOM container element');
    }
    const meta = LABS_META.find((m) => m.id === labId);
    const builder = LAB_BUILDERS[labId];
    if (!meta || !builder) {
      throw new Error(`TranaLabs.mount: unknown labId "${labId}"`);
    }
    unmount(containerEl);

    const rt = createLabRuntime(containerEl, meta, callbacks || {});
    mountedHandles.set(containerEl, rt.handle);
    builder(rt, callbacks || {});
    rt.start();
    return rt.handle;
  }

  // ==========================================================================
  // Fullscreen Dark 3D Cinema Theater Overlay
  // ==========================================================================
  let activeTheater = null;

  function normalizeEpisode(epInput) {
    if (typeof epInput === 'string') {
      const code = epInput.replace(/^cinema-/, '').padStart(2, '0');
      const base = CINEMA_CATALOG[code] || { code, title: `3D Cinema Episode ${code}`, description: '', duration_s: 900, xp: 120, chapters: [] };
      return {
        ...base,
        media_id: `cinema-${code}`,
        src: `./cinema/${code}/Live.html`,
        poster: `./cinema/${code}/${code}.jpg`,
      };
    }
    const obj = epInput && typeof epInput === 'object' ? epInput : {};
    let code = obj.code || '';
    if (!code && obj.media_id && String(obj.media_id).startsWith('cinema-')) {
      code = String(obj.media_id).slice('cinema-'.length);
    }
    if (!code && (obj.src || obj.stream_url)) {
      const m = String(obj.src || obj.stream_url).match(/\/cinema\/([^/]+)\/Live\.html/);
      if (m) code = m[1];
    }
    code = (code || '07').padStart(2, '0');
    const fallback = CINEMA_CATALOG[code] || { code, title: `3D Cinema Episode ${code}`, description: '', duration_s: 900, xp: 120, chapters: [] };
    return {
      ...fallback,
      ...obj,
      code,
      media_id: obj.media_id || `cinema-${code}`,
      title: obj.title || fallback.title,
      description: obj.description || fallback.description,
      duration_s: obj.duration_s || fallback.duration_s,
      xp: Number(obj.xp || fallback.xp || 120),
      chapters: Array.isArray(obj.chapters) && obj.chapters.length ? obj.chapters : fallback.chapters,
      src: obj.src || `./cinema/${code}/Live.html`,
      poster: obj.poster || `./cinema/${code}/${code}.jpg`,
    };
  }

  function closeCinemaTheater() {
    if (!activeTheater) return;
    const ref = activeTheater;
    activeTheater = null;
    if (ref.onKey) document.removeEventListener('keydown', ref.onKey);
    if (ref.iframe) {
      try {
        const audio = ref.iframe.contentDocument && ref.iframe.contentDocument.querySelector('audio');
        if (audio) audio.pause();
      } catch (_) {}
      ref.iframe.src = 'about:blank';
    }
    if (ref.backdrop && ref.backdrop.parentNode) {
      ref.backdrop.parentNode.removeChild(ref.backdrop);
    }
    document.body.style.overflow = ref.prevOverflow || '';
    safeCall(ref.onClose);
  }

  function openCinemaTheater(episodeInput, callbacks = {}) {
    closeCinemaTheater();
    const ep = normalizeEpisode(episodeInput);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let watched = false;
    let chapters = ep.chapters.slice();

    const backdrop = document.createElement('div');
    backdrop.id = 'tlab-cinema-overlay';
    backdrop.className = 'tlab-theater-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', ep.title);

    backdrop.innerHTML = `
      <div class="tlab-theater-modal">
        <div class="tlab-theater-header">
          <div class="tlab-theater-cover">
            <img class="tlab-theater-thumb" src="${esc(ep.poster)}" alt="${esc(ep.title)}" onerror="this.style.display='none'">
            <div class="tlab-theater-meta">
              <div class="tlab-theater-eyebrow">3D INTERACTIVE CINEMA · EP ${esc(ep.code)} · ${Math.round((ep.duration_s || 900) / 60)} MIN</div>
              <h2 class="tlab-theater-title">${esc(ep.title)}</h2>
              <p class="tlab-theater-sub">${esc(ep.description)}</p>
            </div>
          </div>
          <div class="tlab-theater-head-btns">
            <a class="tlab-theater-btn" href="${esc(ep.src)}" target="_blank" rel="noopener">Open Tab ↗</a>
            <button type="button" class="tlab-theater-btn" data-role="close-btn" aria-label="Close cinema theater">✕ Close</button>
          </div>
        </div>
        <div class="tlab-theater-stage">
          <iframe class="tlab-theater-iframe" src="${esc(ep.src)}" title="${esc(ep.title)}" allow="fullscreen; autoplay"></iframe>
        </div>
        <div class="tlab-theater-chapters" data-role="chapters-bar"></div>
        <div class="tlab-theater-footer">
          <div class="tlab-actions">
            <button type="button" class="tlab-theater-btn tlab-theater-btn-live" data-role="watched-btn">✓ Mark Watched (+${ep.xp} XP)</button>
            <button type="button" class="tlab-theater-btn tlab-theater-btn-amber" data-role="kindly-btn">✨ Ask Kindly About This Film</button>
          </div>
          <span class="mono sm muted">Self-hosted Three.js Cinema · ce://trana/cinema/${esc(ep.code)}/Live.html</span>
        </div>
      </div>
    `;

    const iframe = backdrop.querySelector('.tlab-theater-iframe');
    const chaptersBar = backdrop.querySelector('[data-role="chapters-bar"]');
    const watchedBtn = backdrop.querySelector('[data-role="watched-btn"]');
    const kindlyBtn = backdrop.querySelector('[data-role="kindly-btn"]');
    const closeBtn = backdrop.querySelector('[data-role="close-btn"]');

    function seekTo(startSec, btnEl) {
      SFX.tick();
      chaptersBar.querySelectorAll('.tlab-chapter-badge').forEach((b) => b.classList.toggle('active', b === btnEl));
      let sought = false;
      try {
        const doc = iframe.contentDocument;
        const audio = doc && doc.querySelector('audio');
        if (audio) {
          audio.currentTime = Math.max(0, Number(startSec) || 0);
          audio.play().catch(() => {});
          sought = true;
        }
      } catch (_) {}
      if (!sought) {
        iframe.src = `${ep.src}#${Math.max(0, Math.floor(Number(startSec) || 0))}`;
      }
    }

    function renderChapters(listArr) {
      if (!listArr || !listArr.length) {
        chaptersBar.style.display = 'none';
        return;
      }
      chaptersBar.style.display = 'flex';
      chaptersBar.innerHTML =
        '<span class="tlab-chapter-label">Chapters</span>' +
        listArr
          .map(
            (ch, idx) =>
              `<button type="button" class="tlab-chapter-badge ${idx === 0 ? 'active' : ''}" data-start="${Number(ch.start_s || 0)}"><span class="tlab-chapter-time">${fmtTime(ch.start_s)}</span><span>${esc(ch.title)}</span></button>`
          )
          .join('');
    }

    renderChapters(chapters);

    chaptersBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.tlab-chapter-badge');
      if (!btn) return;
      seekTo(Number(btn.dataset.start || 0), btn);
    });

    // If the same-origin Live.html has richer native chapters inside #chapters, upgrade chapter pills cleanly
    iframe.addEventListener('load', () => {
      try {
        const sel = iframe.contentDocument && iframe.contentDocument.querySelector('#chapters');
        if (sel && sel.options && sel.options.length >= chapters.length) {
          const nativeCh = Array.from(sel.options).map((opt) => ({
            start_s: Math.round(Number(opt.value) || 0),
            title: opt.textContent || 'Chapter',
          }));
          if (nativeCh.length) {
            chapters = nativeCh;
            renderChapters(chapters);
          }
        }
      } catch (_) {}
    });

    watchedBtn.addEventListener('click', () => {
      if (watched) return;
      watched = true;
      watchedBtn.textContent = `★ Watched (+${ep.xp} XP Claimed!)`;
      watchedBtn.disabled = true;
      SFX.win();
      safeCall(callbacks.onComplete, ep, ep.xp);
    });

    kindlyBtn.addEventListener('click', () => {
      SFX.tap();
      safeCall(callbacks.onAskKindly, {
        episode: ep,
        code: ep.code,
        title: ep.title,
        topic: ep.code === '12' ? 'AI & Math' : ep.code === '07' ? 'Robotics & Electronics' : 'Start a Business',
        question: `Explain the biggest science & engineering ideas in "${ep.title}" and how I can build something inspired by it!`,
      });
    });

    closeBtn.addEventListener('click', () => {
      SFX.tick();
      closeCinemaTheater();
    });

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeCinemaTheater();
    });

    function onKey(e) {
      if (e.key === 'Escape') closeCinemaTheater();
    }
    document.addEventListener('keydown', onKey);

    document.body.appendChild(backdrop);
    activeTheater = { backdrop, iframe, onKey, prevOverflow, onClose: callbacks.onClose };

    return {
      episode: ep,
      close: closeCinemaTheater,
      seekTo(sec) {
        seekTo(sec, null);
      },
    };
  }

  // --------------------------------------------------------------------------
  // Export Global API: window.TranaLabs
  // --------------------------------------------------------------------------
  window.TranaLabs = {
    version: '1.0.0',
    list,
    getById,
    mount,
    unmount,
    openCinemaTheater,
    closeCinemaTheater,
    setMuted,
    isMuted,
    cinemaCatalog() {
      return Object.values(CINEMA_CATALOG)
        .sort((a, b) => Number(a.code) - Number(b.code))
        .map((c) => ({ ...c, src: `./cinema/${c.code}/Live.html`, poster: `./cinema/${c.code}/${c.code}.jpg` }));
    },
  };
})();
