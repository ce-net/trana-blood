/* ==========================================================================
   Trana Universal iPad / All-Devices Engine (`window.TranaDevice`) +
   Real Educational "Talk to Kindly AI — Physics, Chemistry & STEM" Tutor
   (`window.TranaTutor`) — Powered by Qwen4-35B-A3B + Neural Swedish Voice
   Works identically on https://app.trana.app/ AND ce://trana (zero auth wall)
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_LEARNER = 'trana.tutor.learner_id';
  const STORAGE_LANG = 'trana.tutor.lang';
  const STORAGE_LEVEL = 'trana.tutor.level';
  const STORAGE_HISTORY = 'trana.tutor.history.v2';
  const STORAGE_PWA_DISMISSED = 'trana.pwa.banner.dismissed';
  const STORAGE_PROFILE = 'trana.builder.profile';

  // Built-in 12 rigorous bilingual STEM & Economics topics (ZERO brainrot!)
  const DEFAULT_TOPICS = [
    { topic_id: 'physics-newton-energy', emoji: '⚖️', title_sv: 'Fysik: Newton & Energi', title_en: 'Physics: Newton & Energy', starter_sv: 'Förklara Newtons andra lag (F = m·a) och hur lägesenergi omvandlas till rörelseenergi (Ek = ½mv²) med ett räkneexempel!', starter_en: 'Explain Newton\'s Second Law (F = m·a) and Conservation of Energy (Ek = ½mv²) with a real worked calculation!', linked_lab_id: 'newton-energy-lab', linked_cinema_id: 'cinema-17' },
    { topic_id: 'chemistry-atoms-bonds', emoji: '⚛️', title_sv: 'Kemi: Atomer & Bindningar', title_en: 'Chemistry: Atoms & Bonds', starter_sv: 'Hur avgör elektronskal och valenselektroner om atomer bildar jonbindning (NaCl) eller kovalent bindning (H₂O)?', starter_en: 'How do electron shells and valence electrons decide whether atoms form ionic bonds (NaCl) or covalent bonds (H₂O)?', linked_lab_id: 'atom-chemistry-lab', linked_cinema_id: 'cinema-18' },
    { topic_id: 'chemistry-reactions-ph', emoji: '🧪', title_sv: 'Kemi: Reaktioner & pH', title_en: 'Chemistry: Equations & pH', starter_sv: 'Hur balanserar man en kemisk reaktionsformel och varför betyder 1 steg på pH-skalan 10 gånger starkare syra?', starter_en: 'How do you balance a chemical equation, and why is every 1 step on the pH scale a 10× change in acidity?', linked_lab_id: 'acid-base-optics-lab', linked_cinema_id: 'cinema-18' },
    { topic_id: 'physics-electricity-ohm', emoji: '⚡', title_sv: 'Fysik: Elektricitet & Ohm', title_en: 'Physics: Electricity & Ohm', starter_sv: 'Förklara spänning (V), ström (I) och resistans (R) med Ohms lag (V = I·R) och hur man räknar ut rätt resistor till en LED!', starter_en: 'Explain Voltage (V), Current (I), and Resistance (R) using Ohm\'s Law (V = I·R) and calculate the right resistor for an LED!', linked_lab_id: 'circuit-ohm-lab', linked_cinema_id: 'cinema-17' },
    { topic_id: 'physics-optics-waves', emoji: '🔬', title_sv: 'Fysik: Optik & Ljusvågor', title_en: 'Physics: Optics & Waves', starter_sv: 'Varför bryts ljus i glas och vatten (Snells lag), och hur hänger våghastighet, frekvens och våglängd ihop (v = f·λ)?', starter_en: 'Why does light bend when entering glass or water (Snell\'s Law), and how do speed, frequency, and wavelength connect (v = f·λ)?', linked_lab_id: 'acid-base-optics-lab', linked_cinema_id: 'cinema-17' },
    { topic_id: 'physics-gravity-orbits', emoji: '🪐', title_sv: 'Astrofysik: Gravitation', title_en: 'Astrophysics: Gravity', starter_sv: 'Hur fungerar Newtons gravitationslag (F = G·m₁m₂/r²) och varför svävar astronauter i ISS fast gravitationen där är 89% av jordens?', starter_en: 'How does Newton\'s Law of Gravity (F = G·m₁m₂/r²) work, and why do astronauts float on the ISS when gravity there is still 89% of Earth\'s?', linked_lab_id: 'newton-energy-lab', linked_cinema_id: 'cinema-12' },
    { topic_id: 'math-algebra-calculus', emoji: '📐', title_sv: 'Matte: Algebra & Derivata', title_en: 'Math: Algebra & Calculus', starter_sv: 'Vad är egentligen en derivata och en integral i praktiken — hur kopplar de ihop sträcka, hastighet och acceleration?', starter_en: 'What are derivatives and integrals intuitively — and how do they connect position, velocity, and acceleration?', linked_lab_id: 'newton-energy-lab', linked_cinema_id: 'cinema-08' },
    { topic_id: 'biology-dna-cells', emoji: '🧬', title_sv: 'Biologi: Celler & DNA', title_en: 'Biology: Cells & DNA', starter_sv: 'Hur omvandlar cellens mitokondrier glukos till ATP-energi, och hur kodar DNA (A-T, C-G) ritningen för proteiner?', starter_en: 'How do mitochondria turn glucose into ATP energy, and how does DNA base-pairing (A-T, C-G) encode real proteins?', linked_lab_id: 'atom-chemistry-lab', linked_cinema_id: 'cinema-10' },
    { topic_id: 'cs-algorithms-blood', emoji: '💻', title_sv: 'Data: Algoritmer & Blood', title_en: 'CS: Algorithms & Blood', starter_sv: 'Varför hittar binärsökning O(log₂ n) 1 post bland 1 000 000 på max 20 steg, och hur garanterar Blood minnes- och effektsäkerhet?', starter_en: 'Why does Binary Search O(log₂ n) find 1 item in 1,000,000 in at most 20 steps, and how does Blood enforce effect & memory safety?', linked_lab_id: 'voxel-physics', linked_cinema_id: 'cinema-17' },
    { topic_id: 'ai-math-ml', emoji: '🧠', title_sv: 'AI-matte: Gradienter', title_en: 'AI Math: Gradients', starter_sv: 'Vilken matematik händer inne i en artificiell neuron (y = σ(w·x + b)) och hur uppdaterar backpropagation vikterna med kedjeregeln?', starter_en: 'What exact math runs inside a neuron (y = σ(w·x + b)), and how does backpropagation update weights using the chain rule?', linked_lab_id: 'ai-gradient', linked_cinema_id: 'cinema-17' },
    { topic_id: 'engineering-thermodynamics', emoji: '⚙️', title_sv: 'Teknik: Termodynamik', title_en: 'Engineering: Thermo & PID', starter_sv: 'Varför kan ingen värmemaskin nå 100% verkningsgrad (Carnot & entropi), och hur håller en PID-regulator en robot stabil?', starter_en: 'Why can no heat engine ever reach 100% efficiency (entropy & Carnot limit), and how does a PID control loop stabilize a robot?', linked_lab_id: 'circuit-ohm-lab', linked_cinema_id: 'cinema-08' },
    { topic_id: 'economics-unit-math', emoji: '📊', title_sv: 'Ekonomi: Enhetsekonomi', title_en: 'Economics: Unit Math', starter_sv: 'Hur räknar man ut bruttomarginal, nollpunkt (break-even) och exponentiell ränta-på-ränta A = P(1 + r)ᵗ med riktiga siffror?', starter_en: 'How do you calculate gross margin, break-even volume, and exponential compound growth A = P(1 + r)ᵗ with real numbers?', linked_lab_id: 'weekend-biz', linked_cinema_id: 'cinema-11' },
  ];

  // Graceful fallback lab mapping if a specialized science lab module isn't mounted yet
  const LAB_FALLBACK_MAP = {
    'newton-energy-lab': 'voxel-physics',
    'atom-chemistry-lab': 'planet-gravity',
    'circuit-ohm-lab': 'robot-pwm',
    'acid-base-optics-lab': 'planet-gravity',
  };

  const UI_COPY = {
    sv: {
      fab: 'Prata med AI',
      title: 'Kindly AI · Riktig Vetenskap',
      subtitle: 'Fysik, Kemi, Matte & Teknik · Qwen4-35B + Svensk röst',
      placeholder: 'Fråga om fysik, kemi, matte eller teknik! T.ex. "Förklara Ohms lag" eller "Hur bildas jonbindningar?"',
      send: 'Skicka',
      mic: 'Prata',
      listening: 'Lyssnar...',
      micUnsupported: 'Röstinmatning stöds inte här — skriv din fråga direkt nedan!',
      thinking: 'Kindly (Qwen4-35B) tänker ut en tydlig förklaring',
      listen: 'Lyssna',
      stopAudio: 'Stoppa',
      loadingAudio: 'Laddar röst...',
      launchLab: 'Öppna Vetenskapslabb',
      watchCinema: '3D-Lektion',
      buildForeman: 'Bygg i Foreman',
      quizEyebrow: 'FÖRSTÅELSEQUIZ · +25 XP',
      quizWin: 'RÄTT SVAR! +25 XP!',
      quizRetry: 'Inte riktigt — granska principen och testa igen!',
      welcomeTitle: 'Hej! Jag är Kindly AI — din personliga lärare i fysik, kemi, matte och teknik!',
      welcomeBody: 'Här lär vi oss hur världen fungerar PÅ RIKTIGT — Newtons lagar (F = m·a), energi (Ek = ½mv²), Ohms lag (V = I·R), periodiska systemet, elektronskal, kemiska reaktioner, pH, derivata, DNA och ekonomi. Välj ett ämne ovanför eller tryck 🎙 Prata!',
      engineOffline: 'Blood Socratic Offline',
      pwaBanner: 'Lägg till Trana på iPad-hemskärmen: tryck på Dela ⎋ och välj "Lägg till på hemskärmen" för helskärms-app!',
      levels: [
        { id: 'kid', label: '🧒 Grund' },
        { id: 'explorer', label: '🧭 Utforskare' },
        { id: 'builder', label: '🔧 Byggare' },
        { id: 'pro', label: '🚀 Fördjupning' },
      ],
    },
    en: {
      fab: 'Talk to AI',
      title: 'Kindly AI · Real Science Tutor',
      subtitle: 'Physics, Chemistry, Math & STEM · Qwen4-35B + Neural Voice',
      placeholder: 'Ask real Physics, Chemistry, Math, or Bio! e.g. "Explain Ohm\'s Law" or "How do ionic bonds form?"',
      send: 'Send',
      mic: 'Talk',
      listening: 'Listening...',
      micUnsupported: 'Voice mic is not available in this browser — type your question below!',
      thinking: 'Kindly (Qwen4-35B) is preparing a clear explanation',
      listen: 'Listen',
      stopAudio: 'Stop',
      loadingAudio: 'Loading voice...',
      launchLab: 'Open Science Lab',
      watchCinema: '3D Lesson',
      buildForeman: 'Build in Foreman',
      quizEyebrow: 'COMPREHENSION CHECK · +25 XP',
      quizWin: 'NAILED IT! +25 XP!',
      quizRetry: 'Not quite — check the core principle and try again!',
      welcomeTitle: 'Hey! I am Kindly AI — your first-principles Physics, Chemistry, Math & Engineering tutor!',
      welcomeBody: 'Zero fluff — real science made crystal clear: Newton\'s Laws (F = m·a), Conservation of Energy (Ek = ½mv²), Ohm\'s Law (V = I·R), Periodic Table, Electron Shells, Ionic/Covalent Bonds, pH, Calculus, DNA, and Unit Economics. Tap a topic above or hit 🎙 Talk!',
      engineOffline: 'Blood Socratic Offline',
      pwaBanner: 'Add Trana to your iPad Home Screen: tap Share ⎋ then "Add to Home Screen" for full-screen app mode!',
      levels: [
        { id: 'kid', label: '🧒 Starter' },
        { id: 'explorer', label: '🧭 Explorer' },
        { id: 'builder', label: '🔧 Builder' },
        { id: 'pro', label: '🚀 Deep Pro' },
      ],
    },
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  // XSS-safe formatter: escapes HTML first, then renders Markdown bold/code/headings & clean math symbols
  function formatReplyHtml(raw) {
    let s = esc(raw || '');
    s = s.replace(/\$\$([^$]+)\$\$/g, (_, eq) => '<div class="tutor-eq">' + cleanLatex(eq) + '</div>');
    s = s.replace(/\$([^$\n]{1,120})\$/g, (_, eq) => '<span class="tutor-eq-inline">' + cleanLatex(eq) + '</span>');
    s = s.replace(/^#{1,3}\s+(.+)$/gm, '<strong class="tutor-md-h">$1</strong>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    return s;
  }

  function cleanLatex(eq) {
    return String(eq || '')
      .replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×')
      .replace(/\\approx/g, '≈')
      .replace(/\\Omega/g, 'Ω')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\theta/g, 'θ')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\eta/g, 'η')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\partial/g, '∂')
      .replace(/\\rightarrow|\\to/g, '→')
      .replace(/\\frac\{1\}\{2\}/g, '½')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\{,\}/g, ',')
      .replace(/[{}]/g, '')
      .trim();
  }

  function normalizeLang(raw) {
    const k = String(raw || '').trim().toLowerCase();
    return k.startsWith('sv') || k === 'swe' || k === 'swedish' || k === 'svenska' ? 'sv' : 'en';
  }

  function formatEngineBadge(engineUsed, lang) {
    const raw = String(engineUsed || '').trim();
    const low = raw.toLowerCase();
    if (low.includes('35b') || low.includes('qwen4')) {
      return { live: true, label: '⚡ Qwen4-35B-A3B' };
    }
    if (low.includes('qwen3.5-4b') || low.includes('-4b')) {
      return { live: true, label: '⚡ Qwen3.5-4B' };
    }
    if (!raw || low.includes('blood') || low.includes('offline') || low.includes('socratic')) {
      return { live: false, label: '📘 ' + UI_COPY[normalizeLang(lang)].engineOffline };
    }
    return { live: true, label: '⚡ ' + raw };
  }

  function detectInitialLang() {
    try {
      if (window.TranaI18n) {
        if (typeof window.TranaI18n.getLang === 'function') return normalizeLang(window.TranaI18n.getLang());
        if (typeof window.TranaI18n.current === 'function') return normalizeLang(window.TranaI18n.current());
        if (typeof window.TranaI18n.lang === 'string') return normalizeLang(window.TranaI18n.lang);
      }
      const savedGlobal = localStorage.getItem('trana_lang') || localStorage.getItem('trana.lang') || localStorage.getItem('trana.i18n.lang');
      if (savedGlobal) return normalizeLang(savedGlobal);
      const savedTutor = localStorage.getItem(STORAGE_LANG);
      if (savedTutor) return normalizeLang(savedTutor);
      const docLang = document.documentElement.getAttribute('lang');
      if (docLang && docLang.toLowerCase().startsWith('sv')) return 'sv';
      if (navigator.language && navigator.language.toLowerCase().startsWith('sv')) return 'sv';
    } catch (_) {}
    return 'sv';
  }

  function getLearnerId() {
    try {
      const sessRaw = localStorage.getItem('trana.blood.session');
      if (sessRaw) {
        const s = JSON.parse(sessRaw);
        if (s && s.account_id && s.account_id !== 'guest') return String(s.account_id);
      }
      let lid = localStorage.getItem(STORAGE_LEARNER);
      if (!lid) {
        const rand = (window.crypto && crypto.getRandomValues)
          ? Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join('')
          : Math.random().toString(16).slice(2, 12);
        lid = 'learner-' + rand;
        localStorage.setItem(STORAGE_LEARNER, lid);
      }
      return lid;
    } catch (_) {
      return 'learner-ipad';
    }
  }

  // ==========================================================================
  // 1. TranaDevice — iPad / iPhone / Android / Desktop Universal Hardening
  // ==========================================================================
  let deviceInitialized = false;
  let sharedAudioCtx = null;
  let audioUnlocked = false;

  function detectCapabilities() {
    const ua = navigator.userAgent || '';
    const maxTouch = navigator.maxTouchPoints || 0;
    const isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && maxTouch > 1);
    const isIPhone = /iPhone|iPod/i.test(ua);
    const isIOS = isIPad || isIPhone;
    const isTouch = isIOS || maxTouch > 0 || ('ontouchstart' in window);
    const isStandalone = Boolean(
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    );
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    return { isTouch, isIOS, isIPad, isIPhone, isStandalone, isSafari };
  }

  function updateViewportVars() {
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 800;
    document.documentElement.style.setProperty('--app-dvh', (h * 0.01) + 'px');
  }

  function unlockAudio() {
    if (audioUnlocked) return sharedAudioCtx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!sharedAudioCtx) sharedAudioCtx = new AC();
        if (sharedAudioCtx.state === 'suspended') {
          sharedAudioCtx.resume().catch(() => {});
        }
        const buf = sharedAudioCtx.createBuffer(1, 1, 22050);
        const src = sharedAudioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(sharedAudioCtx.destination);
        src.start(0);
      }
      const probe = new Audio();
      probe.muted = true;
      probe.playsInline = true;
      probe.setAttribute('playsinline', '');
      probe.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = probe.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { probe.pause(); }).catch(() => {});
      }
      audioUnlocked = true;
    } catch (_) {}
    return sharedAudioCtx;
  }

  function playChime(kind) {
    try {
      if (window.TranaLabs && typeof window.TranaLabs.isMuted === 'function' && window.TranaLabs.isMuted()) {
        return;
      }
      const ctx = unlockAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = kind === 'win'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'retry'
          ? [320, 260]
          : [520, 660];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'retry' ? 'sine' : 'triangle';
        const t0 = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.11, t0 + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.25);
      });
    } catch (_) {}
  }

  function mountPwaBannerIfNeeded(caps) {
    if (!caps.isIOS || caps.isStandalone) return;
    try {
      if (localStorage.getItem(STORAGE_PWA_DISMISSED) === '1') return;
    } catch (_) {}
    if (document.getElementById('trana-pwa-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'trana-pwa-banner';
    banner.className = 'trana-pwa-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Add to Home Screen');
    const lang = tutorState.lang || detectInitialLang();
    banner.innerHTML = `
      <div class="trana-pwa-banner-text">
        <span class="trana-pwa-banner-icon" aria-hidden="true">📱</span>
        <span id="trana-pwa-banner-copy">${esc(UI_COPY[lang].pwaBanner)}</span>
      </div>
      <button type="button" class="trana-pwa-banner-close" aria-label="Dismiss">&times;</button>
    `;
    const closeBtn = banner.querySelector('.trana-pwa-banner-close');
    closeBtn.addEventListener('click', () => {
      banner.hidden = true;
      try { localStorage.setItem(STORAGE_PWA_DISMISSED, '1'); } catch (_) {}
    });
    document.body.insertBefore(banner, document.body.firstChild);
  }

  function updatePwaBannerLang(lang) {
    const copyEl = document.getElementById('trana-pwa-banner-copy');
    if (copyEl) copyEl.textContent = UI_COPY[normalizeLang(lang)].pwaBanner;
  }

  const TranaDevice = {
    info: detectCapabilities(),
    init() {
      if (deviceInitialized) return TranaDevice.info;
      deviceInitialized = true;
      const caps = detectCapabilities();
      TranaDevice.info = caps;

      const root = document.documentElement;
      if (caps.isTouch) root.classList.add('is-touch');
      if (caps.isIOS) root.classList.add('is-ios');
      if (caps.isIPad) root.classList.add('is-ipad');
      if (caps.isStandalone) root.classList.add('is-standalone');

      updateViewportVars();
      window.addEventListener('resize', updateViewportVars, { passive: true });
      window.addEventListener('orientationchange', () => setTimeout(updateViewportVars, 120), { passive: true });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', updateViewportVars, { passive: true });
      }

      // First-touch/click global audio unlock for iPad Safari
      const onFirstGesture = () => {
        unlockAudio();
        window.removeEventListener('touchstart', onFirstGesture, true);
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('click', onFirstGesture, true);
      };
      window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('click', onFirstGesture, { capture: true, passive: true });

      // Prevent accidental double-tap zoom on buttons while preserving smooth pinch/scroll
      let lastTapTime = 0;
      let lastTapTarget = null;
      document.addEventListener('touchend', (ev) => {
        const interactive = ev.target && ev.target.closest
          ? ev.target.closest('button, .btn, .chip, .nav-btn, .bnav-btn, .tutor-topic-chip, .tutor-fab, .tutor-quiz-opt, .tutor-act-btn')
          : null;
        if (!interactive) return;
        const now = Date.now();
        if (lastTapTarget === interactive && (now - lastTapTime) < 320) {
          ev.preventDefault();
          interactive.click();
        }
        lastTapTime = now;
        lastTapTarget = interactive;
      }, { passive: false });

      mountPwaBannerIfNeeded(caps);
      return caps;
    },
    unlockAudio,
    playChime,
  };

  // ==========================================================================
  // 2. TranaTutor — Deep Educational Kindly AI Tutor Engine
  // ==========================================================================
  const tutorState = {
    lang: detectInitialLang(),
    level: (function () {
      try { return localStorage.getItem(STORAGE_LEVEL) || 'explorer'; } catch (_) { return 'explorer'; }
    })(),
    topics: DEFAULT_TOPICS.slice(),
    messages: [],
    busy: false,
    drawerOpen: false,
    activeAudio: null,
    activeSpeakBtn: null,
    recognition: null,
    listening: false,
  };

  const mountedViews = new Set();
  let fabEl = null;
  let backdropEl = null;
  let drawerEl = null;
  let topicsFetched = false;

  function loadSavedHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          tutorState.messages = arr.slice(-20);
        }
      }
    } catch (_) {}
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(tutorState.messages.slice(-20)));
    } catch (_) {}
  }

  function awardQuizXp(topic, lang) {
    const bonus = 25;
    try {
      const prof = JSON.parse(localStorage.getItem(STORAGE_PROFILE) || 'null') || {
        xp: 0, level: 1, rank_title: 'Curious Explorer', streak_days: 1, completed_quests: [],
      };
      prof.xp = (Number(prof.xp) || 0) + bonus;
      const thresholds = [
        [1500, 'Mesh Architect', 6],
        [1000, 'Young Founder', 5],
        [650, 'Game Maker', 4],
        [350, '3D World Builder', 3],
        [150, 'Lab Tinkerer', 2],
        [0, 'Curious Explorer', 1],
      ];
      for (const [minXp, rank, lvl] of thresholds) {
        if (prof.xp >= minXp) {
          prof.rank_title = rank;
          prof.level = lvl;
          break;
        }
      }
      localStorage.setItem(STORAGE_PROFILE, JSON.stringify(prof));
      const xpEl = document.getElementById('hud-xp');
      const rankEl = document.getElementById('hud-rank');
      if (xpEl) xpEl.textContent = `${prof.xp} XP`;
      if (rankEl) rankEl.textContent = `${prof.rank_title} · Lv ${prof.level}`;
      const toastEl = document.getElementById('toast');
      if (toastEl) {
        toastEl.textContent = lang === 'sv'
          ? `🏆 +${bonus} XP från Kindly AI-quiz! (${prof.xp} XP)`
          : `🏆 +${bonus} XP from Kindly AI Quiz! (${prof.xp} XP)`;
        toastEl.hidden = false;
        clearTimeout(awardQuizXp._tm);
        awardQuizXp._tm = setTimeout(() => { toastEl.hidden = true; }, 3200);
      }
    } catch (_) {}

    try {
      window.dispatchEvent(new CustomEvent('trana:tutor-quiz-solved', {
        detail: { xp: bonus, topic, lang, learner_id: getLearnerId() },
      }));
    } catch (_) {}
  }

  function spawnConfetti(containerEl) {
    if (!containerEl) return;
    const colors = ['#f5a524', '#9bd16b', '#5c9ef5', '#a78bfa', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement('span');
      dot.className = 'tutor-confetti-dot';
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() * 0.35);
      const dist = 34 + Math.random() * 58;
      dot.style.left = (25 + Math.random() * 50) + '%';
      dot.style.top = (25 + Math.random() * 40) + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 20) + 'px');
      containerEl.appendChild(dot);
      setTimeout(() => dot.remove(), 950);
    }
  }

  function stopSpeaking() {
    if (tutorState.activeAudio) {
      try {
        tutorState.activeAudio.pause();
        tutorState.activeAudio.currentTime = 0;
      } catch (_) {}
      tutorState.activeAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (tutorState.activeSpeakBtn) {
      const copy = UI_COPY[tutorState.lang];
      tutorState.activeSpeakBtn.classList.remove('speaking');
      tutorState.activeSpeakBtn.textContent = '🔊 ' + copy.listen;
      tutorState.activeSpeakBtn = null;
    }
  }

  function fallbackBrowserSpeak(text, lang, btnEl) {
    const copy = UI_COPY[normalizeLang(lang)];
    if (!window.speechSynthesis) {
      if (btnEl) {
        btnEl.classList.remove('speaking');
        btnEl.textContent = '🔊 ' + copy.listen;
      }
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text || '').slice(0, 420));
      const targetCode = normalizeLang(lang) === 'sv' ? 'sv' : 'en';
      utter.lang = targetCode === 'sv' ? 'sv-SE' : 'en-US';
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const pick = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(targetCode));
      if (pick) utter.voice = pick;
      utter.rate = 1.0;
      utter.onend = () => stopSpeaking();
      utter.onerror = () => stopSpeaking();
      if (btnEl) {
        btnEl.classList.add('speaking');
        btnEl.textContent = '⏹ ' + copy.stopAudio;
        tutorState.activeSpeakBtn = btnEl;
      }
      window.speechSynthesis.speak(utter);
    } catch (_) {
      stopSpeaking();
    }
  }

  async function speakText(text, lang, btnEl) {
    const normLang = normalizeLang(lang || tutorState.lang);
    const copy = UI_COPY[normLang];
    const wasSameBtn = btnEl && tutorState.activeSpeakBtn === btnEl;
    stopSpeaking();
    if (wasSameBtn) return;

    unlockAudio();
    if (btnEl) {
      btnEl.classList.add('speaking');
      btnEl.textContent = '⏳ ' + copy.loadingAudio;
      tutorState.activeSpeakBtn = btnEl;
    }

    try {
      const payloadText = String(text || '').slice(0, 420);
      let res = await fetch('./api/public/tutor/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: payloadText, lang: normLang }),
      });
      if (res.status === 401 || res.status === 405 || res.status === 403) {
        const qs = new URLSearchParams({ text: payloadText, lang: normLang });
        res = await fetch('./api/public/tutor/speak?' + qs.toString(), { method: 'GET' });
      }
      if (res.ok) {
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        let audioSrc = '';
        let objectUrl = '';
        if (ctype.includes('audio/') || ctype.includes('octet-stream')) {
          const blob = await res.blob();
          objectUrl = URL.createObjectURL(blob);
          audioSrc = objectUrl;
        } else {
          const data = await res.json();
          if (data && data.ok && data.audio_url) {
            audioSrc = data.audio_url.startsWith('/') ? ('.' + data.audio_url) : data.audio_url;
          }
        }
        if (audioSrc) {
          const audio = new Audio(audioSrc);
          audio.playsInline = true;
          audio.setAttribute('playsinline', '');
          tutorState.activeAudio = audio;
          if (btnEl) btnEl.textContent = '⏹ ' + copy.stopAudio;
          const cleanup = () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            if (tutorState.activeAudio === audio) stopSpeaking();
          };
          audio.onended = cleanup;
          audio.onerror = () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            tutorState.activeAudio = null;
            fallbackBrowserSpeak(text, normLang, btnEl);
          };
          await audio.play();
          return;
        }
      }
    } catch (_) {}

    fallbackBrowserSpeak(text, normLang, btnEl);
  }

  function launchMatchedLab(labId) {
    if (!labId) return;
    TranaTutor.close();
    const discoverBtn = document.querySelector('[data-tab="discover"]');
    if (discoverBtn) discoverBtn.click();

    const pickBtn = document.querySelector(`[data-lab-pick="${CSS.escape(labId)}"]`);
    if (pickBtn) {
      pickBtn.click();
    } else {
      const stage = document.getElementById('featured-lab-stage');
      if (stage && window.TranaScienceLabs && typeof window.TranaScienceLabs.mount === 'function' && window.TranaScienceLabs.getById && window.TranaScienceLabs.getById(labId)) {
        window.TranaScienceLabs.mount(stage, labId, {});
      } else if (stage && window.TranaLabs && typeof window.TranaLabs.mount === 'function') {
        const hasDirect = typeof window.TranaLabs.getById === 'function' && Boolean(window.TranaLabs.getById(labId));
        const targetId = hasDirect ? labId : (LAB_FALLBACK_MAP[labId] || 'voxel-physics');
        const fallbackPick = document.querySelector(`[data-lab-pick="${CSS.escape(targetId)}"]`);
        if (fallbackPick) fallbackPick.click();
        else window.TranaLabs.mount(stage, targetId, {});
      }
    }
    const panel = document.getElementById('featured-lab-panel');
    if (panel) setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }

  function launchMatchedCinema(cinemaId) {
    if (!cinemaId) return;
    TranaTutor.close();
    const card = document.querySelector(`[data-open-cinema="${CSS.escape(cinemaId)}"]`);
    if (card) {
      card.click();
      return;
    }
    if (window.TranaLabs && typeof window.TranaLabs.openCinemaTheater === 'function') {
      window.TranaLabs.openCinemaTheater(cinemaId.replace(/^cinema-/, ''), {});
    }
  }

  function launchForemanDream(topic, promptText) {
    TranaTutor.close();
    const learnBtn = document.querySelector('[data-tab="learn"]');
    if (learnBtn) learnBtn.click();
    const titleEl = document.getElementById('dream-title');
    const visionEl = document.getElementById('dream-vision');
    const kindEl = document.getElementById('dream-kind');
    const matched = tutorState.topics.find((t) => t.topic_id === topic);
    if (titleEl) {
      titleEl.value = matched
        ? (tutorState.lang === 'sv' ? matched.title_sv : matched.title_en)
        : (tutorState.lang === 'sv' ? 'Mitt Vetenskapsprojekt' : 'My STEM Project');
    }
    if (kindEl) {
      if (topic === 'economics-unit-math') kindEl.value = 'Business';
      else if (topic === 'physics-electricity-ohm' || topic === 'engineering-thermodynamics') kindEl.value = 'Hardware';
      else if (topic === 'cs-algorithms-blood' || topic === 'ai-math-ml') kindEl.value = 'App';
      else kindEl.value = 'Science';
    }
    if (visionEl) visionEl.value = promptText || '';
    const form = document.getElementById('dream-form');
    if (form) setTimeout(() => form.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
  }

  function renderMessageNode(msg, msgIndex) {
    const lang = normalizeLang(msg.lang || tutorState.lang);
    const copy = UI_COPY[lang];
    const wrap = document.createElement('div');
    wrap.className = 'tutor-bubble ' + (msg.role === 'user' ? 'tutor-bubble-user' : 'tutor-bubble-ai');

    if (msg.role === 'user') {
      wrap.textContent = msg.text;
      return wrap;
    }

    const badge = formatEngineBadge(msg.engine_used, lang);
    const topicObj = tutorState.topics.find((t) => t.topic_id === msg.topic);
    const topicLabel = topicObj ? `${topicObj.emoji} ${lang === 'sv' ? topicObj.title_sv : topicObj.title_en}` : (msg.topic || 'Kindly AI');

    wrap.innerHTML = `
      <div class="tutor-bubble-meta">
        <span>${esc(topicLabel)}</span>
        <span class="tutor-engine-badge ${badge.live ? '' : 'fallback'}">${esc(badge.label)}</span>
      </div>
      <div class="tutor-reply-text">${formatReplyHtml(msg.text)}</div>
    `;

    // Action row: Listen + Science Lab + 3D Lesson + Foreman
    const actions = document.createElement('div');
    actions.className = 'tutor-action-row';

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'tutor-act-btn live';
    speakBtn.textContent = '🔊 ' + copy.listen;
    speakBtn.addEventListener('click', () => speakText(msg.text, lang, speakBtn));
    actions.appendChild(speakBtn);

    if (msg.recommended_lab_id) {
      const labBtn = document.createElement('button');
      labBtn.type = 'button';
      labBtn.className = 'tutor-act-btn primary';
      labBtn.textContent = '🔬 ' + copy.launchLab;
      labBtn.addEventListener('click', () => launchMatchedLab(msg.recommended_lab_id));
      actions.appendChild(labBtn);
    }

    if (msg.recommended_cinema_id) {
      const cinBtn = document.createElement('button');
      cinBtn.type = 'button';
      cinBtn.className = 'tutor-act-btn';
      cinBtn.textContent = '🎬 ' + copy.watchCinema;
      cinBtn.addEventListener('click', () => launchMatchedCinema(msg.recommended_cinema_id));
      actions.appendChild(cinBtn);
    }

    if (msg.foreman_idea_prompt) {
      const fBtn = document.createElement('button');
      fBtn.type = 'button';
      fBtn.className = 'tutor-act-btn';
      fBtn.textContent = '🔨 ' + copy.buildForeman;
      fBtn.addEventListener('click', () => launchForemanDream(msg.topic, msg.foreman_idea_prompt));
      actions.appendChild(fBtn);
    }

    wrap.appendChild(actions);

    // Interactive 3-option Comprehension Quiz Card
    if (msg.quiz && msg.quiz.question && Array.isArray(msg.quiz.options) && msg.quiz.options.length) {
      const quizCard = document.createElement('div');
      quizCard.className = 'tutor-quiz-card';
      const letters = ['A', 'B', 'C', 'D'];
      const solved = Boolean(msg.quizSolved);

      quizCard.innerHTML = `
        <div class="tutor-quiz-eyebrow">${esc(copy.quizEyebrow)}</div>
        <div class="tutor-quiz-q">${esc(msg.quiz.question)}</div>
        <div class="tutor-quiz-opts"></div>
        <div class="tutor-quiz-feedback" hidden></div>
      `;

      const optsBox = quizCard.querySelector('.tutor-quiz-opts');
      const fbBox = quizCard.querySelector('.tutor-quiz-feedback');
      const correctIdx = Number(msg.quiz.correct_index) || 0;

      msg.quiz.options.forEach((optText, idx) => {
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.className = 'tutor-quiz-opt';
        optBtn.innerHTML = `<span class="tutor-quiz-badge">${letters[idx] || idx + 1}</span><span>${esc(optText)}</span>`;
        if (solved && idx === correctIdx) {
          optBtn.classList.add('correct');
          optBtn.disabled = true;
        } else if (solved) {
          optBtn.disabled = true;
        }
        optBtn.addEventListener('click', () => {
          if (msg.quizSolved) return;
          if (idx === correctIdx) {
            msg.quizSolved = true;
            saveHistory();
            optBtn.classList.add('correct');
            optsBox.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            fbBox.hidden = false;
            fbBox.className = 'tutor-quiz-feedback ok';
            fbBox.textContent = `🎉 ${copy.quizWin} ${msg.quiz.explanation || ''}`;
            playChime('win');
            spawnConfetti(quizCard);
            awardQuizXp(msg.topic, lang);
          } else {
            optBtn.classList.add('wrong');
            fbBox.hidden = false;
            fbBox.className = 'tutor-quiz-feedback retry';
            fbBox.textContent = '💡 ' + copy.quizRetry;
            playChime('retry');
          }
        });
        optsBox.appendChild(optBtn);
      });

      if (solved) {
        fbBox.hidden = false;
        fbBox.className = 'tutor-quiz-feedback ok';
        fbBox.textContent = `✓ ${copy.quizWin} ${msg.quiz.explanation || ''}`;
      }
      wrap.appendChild(quizCard);
    }

    // 3 Clickable Deepening Follow-Up Questions
    if (Array.isArray(msg.suggested_followups) && msg.suggested_followups.length && msgIndex === tutorState.messages.length - 1) {
      const fRow = document.createElement('div');
      fRow.className = 'tutor-followups';
      msg.suggested_followups.slice(0, 3).forEach((qText) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'tutor-followup-chip';
        chip.textContent = '🔬 ' + qText;
        chip.addEventListener('click', () => TranaTutor.ask(qText, { topic_hint: msg.topic }));
        fRow.appendChild(chip);
      });
      wrap.appendChild(fRow);
    }

    return wrap;
  }

  function buildTutorView(container, isDrawer) {
    container.innerHTML = '';
    const lang = tutorState.lang;
    const copy = UI_COPY[lang];

    const head = document.createElement('div');
    head.className = 'tutor-head';
    head.innerHTML = `
      <div class="tutor-head-title">
        <h3><span aria-hidden="true">🤖</span> <span data-tut-title>${esc(copy.title)}</span></h3>
        <div class="tutor-head-sub" data-tut-sub>${esc(copy.subtitle)}</div>
      </div>
      <div class="tutor-head-actions">
        <button type="button" class="tutor-lang-toggle" data-tut-lang>${lang === 'sv' ? '🇸🇪 SV' : '🇬🇧 EN'}</button>
        ${isDrawer ? '<button type="button" class="tutor-close-btn" data-tut-close aria-label="Close">&times;</button>' : ''}
      </div>
    `;

    const levelsBar = document.createElement('div');
    levelsBar.className = 'tutor-levels';

    const topicsBar = document.createElement('div');
    topicsBar.className = 'tutor-topics-bar';

    const messagesBox = document.createElement('div');
    messagesBox.className = 'tutor-messages';

    const composer = document.createElement('form');
    composer.className = 'tutor-composer';
    composer.innerHTML = `
      <button type="button" class="tutor-mic-btn" data-tut-mic title="Voice">🎙 <span data-tut-mic-lbl>${esc(copy.mic)}</span></button>
      <textarea class="tutor-input" rows="1" data-tut-input placeholder="${esc(copy.placeholder)}"></textarea>
      <button type="submit" class="tutor-send-btn" data-tut-send>${esc(copy.send)}</button>
    `;

    container.appendChild(head);
    container.appendChild(levelsBar);
    container.appendChild(topicsBar);
    container.appendChild(messagesBox);
    container.appendChild(composer);

    const inputEl = composer.querySelector('[data-tut-input]');
    const sendBtn = composer.querySelector('[data-tut-send]');
    const micBtn = composer.querySelector('[data-tut-mic]');
    const langBtn = head.querySelector('[data-tut-lang]');
    const closeBtn = head.querySelector('[data-tut-close]');

    langBtn.addEventListener('click', () => {
      TranaTutor.setLang(tutorState.lang === 'sv' ? 'en' : 'sv');
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => TranaTutor.close());
    }

    inputEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        composer.requestSubmit ? composer.requestSubmit() : composer.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    composer.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const val = inputEl.value.trim();
      if (!val || tutorState.busy) return;
      inputEl.value = '';
      TranaTutor.ask(val);
    });

    micBtn.addEventListener('click', () => toggleVoiceMic(inputEl, micBtn));

    const viewObj = { container, head, levelsBar, topicsBar, messagesBox, inputEl, sendBtn, micBtn, isDrawer };
    mountedViews.add(viewObj);
    syncView(viewObj);
    return viewObj;
  }

  function syncView(view) {
    const lang = tutorState.lang;
    const copy = UI_COPY[lang];

    const titleSpan = view.head.querySelector('[data-tut-title]');
    const subEl = view.head.querySelector('[data-tut-sub]');
    const langBtn = view.head.querySelector('[data-tut-lang]');
    if (titleSpan) titleSpan.textContent = copy.title;
    if (subEl) subEl.textContent = copy.subtitle;
    if (langBtn) langBtn.textContent = lang === 'sv' ? '🇸🇪 SV' : '🇬🇧 EN';

    view.inputEl.placeholder = copy.placeholder;
    view.sendBtn.textContent = copy.send;
    view.sendBtn.disabled = tutorState.busy;
    const micLbl = view.micBtn.querySelector('[data-tut-mic-lbl]');
    if (micLbl) micLbl.textContent = tutorState.listening ? copy.listening : copy.mic;
    view.micBtn.classList.toggle('listening', tutorState.listening);

    // Levels
    view.levelsBar.innerHTML = '';
    copy.levels.forEach((lv) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tutor-level-pill' + (tutorState.level === lv.id ? ' active' : '');
      btn.textContent = lv.label;
      btn.addEventListener('click', () => TranaTutor.setLevel(lv.id));
      view.levelsBar.appendChild(btn);
    });

    // 12 STEM & Economics Topic Starter Chips
    view.topicsBar.innerHTML = '';
    tutorState.topics.forEach((t, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'tutor-topic-chip';
      chip.dataset.accent = String(idx % 4);
      const label = lang === 'sv' ? t.title_sv : t.title_en;
      const starter = lang === 'sv' ? t.starter_sv : t.starter_en;
      chip.textContent = `${t.emoji} ${label}`;
      chip.title = starter;
      chip.addEventListener('click', () => TranaTutor.ask(starter, { topic_hint: t.topic_id }));
      view.topicsBar.appendChild(chip);
    });

    // Messages
    view.messagesBox.innerHTML = '';
    if (!tutorState.messages.length) {
      const welcome = document.createElement('div');
      welcome.className = 'tutor-bubble tutor-bubble-ai';
      welcome.innerHTML = `
        <div class="tutor-bubble-meta">
          <span>⚛️ Kindly AI · STEM</span>
          <span class="tutor-engine-badge">⚡ Qwen4-35B-A3B</span>
        </div>
        <div class="tutor-reply-text"><strong>${esc(copy.welcomeTitle)}</strong>\n\n${esc(copy.welcomeBody)}</div>
      `;
      view.messagesBox.appendChild(welcome);
    } else {
      tutorState.messages.forEach((m, idx) => {
        view.messagesBox.appendChild(renderMessageNode(m, idx));
      });
    }

    if (tutorState.busy) {
      const think = document.createElement('div');
      think.className = 'tutor-bubble tutor-bubble-ai';
      think.innerHTML = `
        <div class="tutor-thinking">
          <span class="tutor-dots"><span></span><span></span><span></span></span>
          <span>${esc(copy.thinking)}...</span>
        </div>
      `;
      view.messagesBox.appendChild(think);
    }

    view.messagesBox.scrollTop = view.messagesBox.scrollHeight;
  }

  function syncAllViews() {
    if (fabEl) {
      const lbl = fabEl.querySelector('[data-tut-fab-lbl]');
      if (lbl) lbl.textContent = UI_COPY[tutorState.lang].fab;
      fabEl.classList.toggle('drawer-open', tutorState.drawerOpen);
    }
    updatePwaBannerLang(tutorState.lang);
    mountedViews.forEach((v) => {
      if (document.body.contains(v.container)) {
        syncView(v);
      } else {
        mountedViews.delete(v);
      }
    });
  }

  function toggleVoiceMic(inputEl, micBtn) {
    const lang = tutorState.lang;
    const copy = UI_COPY[lang];
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SR) {
      if (inputEl) {
        inputEl.focus();
        inputEl.placeholder = copy.micUnsupported;
      }
      const toastEl = document.getElementById('toast');
      if (toastEl) {
        toastEl.textContent = copy.micUnsupported;
        toastEl.hidden = false;
        setTimeout(() => { toastEl.hidden = true; }, 3500);
      }
      return;
    }

    if (tutorState.listening && tutorState.recognition) {
      try { tutorState.recognition.stop(); } catch (_) {}
      tutorState.listening = false;
      syncAllViews();
      return;
    }

    try {
      unlockAudio();
      const rec = new SR();
      rec.lang = lang === 'sv' ? 'sv-SE' : 'en-US';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      tutorState.recognition = rec;
      tutorState.listening = true;
      syncAllViews();

      let finalTranscript = '';
      rec.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const chunk = ev.results[i][0] ? ev.results[i][0].transcript : '';
          if (ev.results[i].isFinal) finalTranscript += chunk;
          else interim += chunk;
        }
        if (inputEl) inputEl.value = (finalTranscript || interim).trim();
      };
      rec.onerror = () => {
        tutorState.listening = false;
        syncAllViews();
      };
      rec.onend = () => {
        tutorState.listening = false;
        tutorState.recognition = null;
        syncAllViews();
        const spoken = (finalTranscript || (inputEl ? inputEl.value : '')).trim();
        if (spoken) {
          if (inputEl) inputEl.value = '';
          TranaTutor.ask(spoken);
        }
      };
      rec.start();
    } catch (_) {
      tutorState.listening = false;
      if (micBtn) micBtn.classList.remove('listening');
      if (inputEl) inputEl.focus();
    }
  }

  async function hydrateTopics() {
    if (topicsFetched) return;
    topicsFetched = true;
    try {
      const res = await fetch('./api/public/tutor/topics');
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data && Array.isArray(data.topics) ? data.topics : null);
      if (list && list.length) {
        tutorState.topics = list;
        syncAllViews();
      }
    } catch (_) {}
  }

  function clientOfflineFallback(message, lang, topicHint) {
    const t = tutorState.topics.find((x) => x.topic_id === topicHint) || tutorState.topics[0];
    const isSv = lang === 'sv';
    return {
      ok: true,
      session_id: 'sess:offline',
      reply: isSv
        ? `Bra vetenskapsfråga om "${message}"! Servern svarade inte just i sekunden, men öppna ${t.emoji} ${t.title_sv}-labbet direkt här i Trana eller tryck Skicka igen för full förklaring!`
        : `Great STEM question about "${message}"! The server didn't respond this second — open the ${t.emoji} ${t.title_en} lab right here or tap Send again for a full worked explanation!`,
      lang,
      level: tutorState.level,
      topic: t.topic_id,
      engine_used: 'blood-socratic-offline',
      suggested_followups: isSv
        ? [t.starter_sv, 'Förklara Newtons lagar F = m·a med siffror!', 'Hur fungerar jonbindningar i NaCl?']
        : [t.starter_en, 'Explain Newton\'s Second Law F = m·a with numbers!', 'How do ionic bonds form in NaCl?'],
      recommended_lab_id: t.linked_lab_id,
      recommended_cinema_id: t.linked_cinema_id,
      quiz: null,
      foreman_idea_prompt: isSv ? t.starter_sv : t.starter_en,
      turn_count: tutorState.messages.length + 1,
    };
  }

  function ensureFloatingDrawer() {
    if (fabEl && drawerEl && backdropEl) return;

    fabEl = document.createElement('button');
    fabEl.type = 'button';
    fabEl.id = 'trana-tutor-fab';
    fabEl.className = 'tutor-fab';
    fabEl.setAttribute('aria-label', 'Talk to Kindly AI');
    fabEl.innerHTML = `
      <span class="tutor-fab-dot" aria-hidden="true"></span>
      <span aria-hidden="true">🤖</span>
      <span data-tut-fab-lbl>${esc(UI_COPY[tutorState.lang].fab)}</span>
    `;
    fabEl.addEventListener('click', () => TranaTutor.open());

    backdropEl = document.createElement('div');
    backdropEl.id = 'trana-tutor-backdrop';
    backdropEl.className = 'tutor-backdrop';
    backdropEl.addEventListener('click', () => TranaTutor.close());

    drawerEl = document.createElement('aside');
    drawerEl.id = 'trana-tutor-drawer';
    drawerEl.className = 'tutor-drawer';
    drawerEl.setAttribute('role', 'dialog');
    drawerEl.setAttribute('aria-label', 'Kindly AI Tutor');

    document.body.appendChild(backdropEl);
    document.body.appendChild(drawerEl);
    document.body.appendChild(fabEl);

    buildTutorView(drawerEl, true);

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && tutorState.drawerOpen) TranaTutor.close();
    });
  }

  function hookExternalI18n() {
    const onLangEvent = (ev) => {
      const next = (ev && ev.detail && (ev.detail.lang || ev.detail)) ||
        (window.TranaI18n && (typeof window.TranaI18n.getLang === 'function' ? window.TranaI18n.getLang() : window.TranaI18n.lang));
      if (next) TranaTutor.setLang(next, { silentExternal: true });
    };
    window.addEventListener('trana:langchange', onLangEvent);
    window.addEventListener('trana-lang-change', onLangEvent);
    document.addEventListener('trana:langchange', onLangEvent);

    if (window.TranaI18n && typeof window.TranaI18n.onChange === 'function') {
      try {
        window.TranaI18n.onChange((lang) => TranaTutor.setLang(lang, { silentExternal: true }));
      } catch (_) {}
    }

    if (window.MutationObserver) {
      const obs = new MutationObserver(() => {
        const attr = document.documentElement.getAttribute('lang');
        if (attr) {
          const norm = normalizeLang(attr);
          if (norm !== tutorState.lang) TranaTutor.setLang(norm, { silentExternal: true });
        }
      });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  const TranaTutor = {
    mount(container) {
      if (!container) return null;
      TranaDevice.init();
      container.classList.add('tutor-embedded');
      const view = buildTutorView(container, false);
      hydrateTopics();
      return view;
    },

    open(prefillOrTopic) {
      TranaDevice.init();
      ensureFloatingDrawer();
      hydrateTopics();
      tutorState.drawerOpen = true;
      backdropEl.classList.add('open');
      drawerEl.classList.add('open');
      syncAllViews();

      if (typeof prefillOrTopic === 'string' && prefillOrTopic.trim()) {
        const trimmed = prefillOrTopic.trim();
        const topicMatch = tutorState.topics.find((t) => t.topic_id === trimmed);
        if (topicMatch) {
          const q = tutorState.lang === 'sv' ? topicMatch.starter_sv : topicMatch.starter_en;
          TranaTutor.ask(q, { topic_hint: topicMatch.topic_id });
        } else {
          const inp = drawerEl.querySelector('[data-tut-input]');
          if (inp) {
            inp.value = trimmed;
            inp.focus();
          }
        }
      }
    },

    close() {
      tutorState.drawerOpen = false;
      stopSpeaking();
      if (backdropEl) backdropEl.classList.remove('open');
      if (drawerEl) drawerEl.classList.remove('open');
      syncAllViews();
    },

    toggle() {
      if (tutorState.drawerOpen) TranaTutor.close();
      else TranaTutor.open();
    },

    setLang(nextLang, opts) {
      const norm = normalizeLang(nextLang);
      tutorState.lang = norm;
      try { localStorage.setItem(STORAGE_LANG, norm); } catch (_) {}
      if (!(opts && opts.silentExternal) && window.TranaI18n && typeof window.TranaI18n.setLang === 'function') {
        try { window.TranaI18n.setLang(norm); } catch (_) {}
      }
      syncAllViews();
    },

    setLevel(nextLevel) {
      const valid = ['kid', 'explorer', 'builder', 'pro'];
      const norm = valid.includes(nextLevel) ? nextLevel : 'explorer';
      tutorState.level = norm;
      try { localStorage.setItem(STORAGE_LEVEL, norm); } catch (_) {}
      playChime('tap');
      syncAllViews();
    },

    async ask(message, opts) {
      const clean = String(message || '').trim();
      if (!clean || tutorState.busy) return null;

      unlockAudio();
      const lang = normalizeLang((opts && opts.lang) || tutorState.lang);
      const level = (opts && opts.level) || tutorState.level;
      const topicHint = (opts && opts.topic_hint) || '';

      tutorState.messages.push({
        role: 'user',
        text: clean,
        lang,
        created_at_s: Math.floor(Date.now() / 1000),
      });
      tutorState.busy = true;
      saveHistory();
      syncAllViews();

      let respData = null;
      try {
        const bodyObj = {
          learner_id: getLearnerId(),
          message: clean,
          lang,
          level,
          topic_hint: topicHint,
          use_live_llm: true,
        };
        let res = await fetch('./api/public/tutor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyObj),
        });
        if (res.status === 401 || res.status === 405 || res.status === 403) {
          const qs = new URLSearchParams({
            learner_id: bodyObj.learner_id,
            q: clean.slice(0, 1200),
            lang,
            level,
            topic_hint: topicHint || '',
            use_live_llm: 'true',
          });
          res = await fetch('./api/public/tutor/chat?' + qs.toString(), { method: 'GET' });
        }
        if (res.ok) {
          const parsed = await res.json();
          if (parsed && parsed.ok && parsed.reply) {
            respData = parsed;
          }
        }
      } catch (_) {}

      if (!respData) {
        respData = clientOfflineFallback(clean, lang, topicHint);
      }

      tutorState.busy = false;
      tutorState.messages.push({
        role: 'assistant',
        text: respData.reply,
        lang: normalizeLang(respData.lang || lang),
        level: respData.level || level,
        topic: respData.topic || topicHint || 'physics-newton-energy',
        engine_used: respData.engine_used || 'blood-socratic-offline',
        suggested_followups: respData.suggested_followups || [],
        recommended_lab_id: respData.recommended_lab_id || '',
        recommended_cinema_id: respData.recommended_cinema_id || '',
        quiz: respData.quiz || null,
        foreman_idea_prompt: respData.foreman_idea_prompt || '',
        quizSolved: false,
      });
      tutorState.messages = tutorState.messages.slice(-24);
      saveHistory();
      syncAllViews();
      return respData;
    },

    speak: speakText,
    stopSpeaking,
    getTopics() { return tutorState.topics.slice(); },
    getLang() { return tutorState.lang; },
    getLevel() { return tutorState.level; },
  };

  function boot() {
    loadSavedHistory();
    TranaDevice.init();
    ensureFloatingDrawer();
    hookExternalI18n();
    hydrateTopics();
  }

  window.TranaDevice = TranaDevice;
  window.TranaTutor = TranaTutor;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
