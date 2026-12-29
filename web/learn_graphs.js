/* ==========================================================================
   Trana Learn v2.5.0 — Conversational Qwen4-35B-A3B Observatory,
   Interactive Concept Knowledge Graph, Live Scientific Function Grapher,
   Learner Mastery Radar & Two-Way AI-to-Team Feature Request Bridge
   Zero external dependencies · Works on iPad Safari, iPhone & Desktop
   ========================================================================== */
(function () {
  if (window.__tranaLearnGraphsInit) return;
  window.__tranaLearnGraphsInit = true;

  var DOMAIN_COLORS = {
    physics: '#f5a524',
    chemistry: '#9bd16b',
    math_ai: '#5c9ef5',
    builder: '#a78bfa'
  };

  var PLOT_PRESETS = {
    projectile: {
      id: 'projectile',
      titleEn: 'Projectile Trajectory',
      titleSv: 'Kastparabel (Fysik)',
      eq: 'y(x) = x·tan(θ) − g·x² / (2·v₀²·cos²(θ))',
      p1: { labelEn: 'Angle θ (°)', labelSv: 'Vinkel θ (°)', min: 15, max: 80, step: 1, val: 45, unit: '°' },
      p2: { labelEn: 'Launch v₀ (m/s)', labelSv: 'Fart v₀ (m/s)', min: 10, max: 50, step: 1, val: 28, unit: ' m/s' },
      xLabel: 'x (m)', yLabel: 'y (m)',
      xMax: 260, yMax: 130,
      color: '#f5a524',
      fn: function (x, a, v) {
        var rad = a * Math.PI / 180;
        var g = 9.81;
        var c = Math.cos(rad);
        var y = x * Math.tan(rad) - (g * x * x) / (2 * v * v * c * c);
        return y >= 0 ? y : null;
      },
      summary: function (a, v, sv) {
        var rad = a * Math.PI / 180;
        var g = 9.81;
        var range = (v * v * Math.sin(2 * rad)) / g;
        var hmax = (v * v * Math.sin(rad) * Math.sin(rad)) / (2 * g);
        var t = (2 * v * Math.sin(rad)) / g;
        return sv
          ? 'Räckvidd: ' + range.toFixed(1) + ' m · Maxhöjd: ' + hmax.toFixed(1) + ' m · Flygtid: ' + t.toFixed(2) + ' s'
          : 'Range: ' + range.toFixed(1) + ' m · Max height: ' + hmax.toFixed(1) + ' m · Flight: ' + t.toFixed(2) + ' s';
      }
    },
    ohm: {
      id: 'ohm',
      titleEn: "Ohm's Law & Power",
      titleSv: 'Ohms Lag & Effekt',
      eq: 'I(V) = V / R   ·   P(V) = V² / R',
      p1: { labelEn: 'Resistance R (Ω)', labelSv: 'Resistans R (Ω)', min: 10, max: 500, step: 10, val: 100, unit: ' Ω' },
      p2: { labelEn: 'Supply V (V)', labelSv: 'Spänning V (V)', min: 1, max: 24, step: 1, val: 12, unit: ' V' },
      xLabel: 'V (Volts)', yLabel: 'I (mA) / P (W)',
      xMax: 24, yMax: 450,
      color: '#5c9ef5',
      fn: function (x, r) { return (x / r) * 1000; },
      fn2: function (x, r) { return (x * x / r) * 100; },
      summary: function (r, v, sv) {
        var iMa = (v / r) * 1000;
        var pW = (v * v) / r;
        return sv
          ? 'Vid ' + v + ' V & ' + r + ' Ω → Ström I = ' + iMa.toFixed(1) + ' mA · Effekt P = ' + pW.toFixed(2) + ' W'
          : 'At ' + v + ' V & ' + r + ' Ω → Current I = ' + iMa.toFixed(1) + ' mA · Power P = ' + pW.toFixed(2) + ' W';
      }
    },
    titration: {
      id: 'titration',
      titleEn: 'Acid-Base pH Titration',
      titleSv: 'Syra-Bas pH-Titrering',
      eq: 'HCl + NaOH → NaCl + H₂O   ·   pH = −log₁₀[H⁺]',
      p1: { labelEn: 'Acid [HCl] (M)', labelSv: 'Syra [HCl] (M)', min: 0.05, max: 0.30, step: 0.01, val: 0.10, unit: ' M' },
      p2: { labelEn: 'Acid Vol (mL)', labelSv: 'Volym HCl (mL)', min: 10, max: 40, step: 2, val: 25, unit: ' mL' },
      xLabel: 'NaOH added (mL)', yLabel: 'pH (0–14)',
      xMax: 50, yMax: 14,
      color: '#9bd16b',
      fn: function (vBase, cAcid, vAcid) {
        var cBase = 0.10;
        var nA = cAcid * vAcid;
        var nB = cBase * vBase;
        var tot = Math.max(1, vAcid + vBase);
        if (Math.abs(nA - nB) < 0.0005) return 7.0;
        if (nA > nB) {
          var h = (nA - nB) / tot;
          return Math.max(0.4, Math.min(6.95, -Math.log10(Math.max(1e-7, h))));
        }
        var oh = (nB - nA) / tot;
        return Math.min(13.6, Math.max(7.05, 14 + Math.log10(Math.max(1e-7, oh))));
      },
      summary: function (cAcid, vAcid, sv) {
        var eqVol = (cAcid * vAcid) / 0.10;
        return sv
          ? 'Ekvivalenspunkt (pH 7.0) vid ' + eqVol.toFixed(1) + ' mL NaOH (0.10 M)'
          : 'Equivalence point (pH 7.0) at ' + eqVol.toFixed(1) + ' mL NaOH (0.10 M)';
      }
    },
    boltzmann: {
      id: 'boltzmann',
      titleEn: 'Maxwell-Boltzmann Speed',
      titleSv: 'Boltzmann Molekylfart',
      eq: 'f(v) ∝ v² · exp(−m·v² / (2·kB·T))',
      p1: { labelEn: 'Temp T (K)', labelSv: 'Temp T (K)', min: 150, max: 1200, step: 25, val: 300, unit: ' K' },
      p2: { labelEn: 'Molar Mass (g/mol)', labelSv: 'Molmassa (g/mol)', min: 4, max: 44, step: 2, val: 28, unit: ' g/mol' },
      xLabel: 'Speed v (m/s)', yLabel: 'Probability Density',
      xMax: 1600, yMax: 100,
      color: '#f5a524',
      fn: function (v, T, M) {
        var R = 8.314;
        var m = M / 1000;
        var a = m / (2 * R * T);
        var val = 4 * Math.PI * Math.pow(a / Math.PI, 1.5) * v * v * Math.exp(-a * v * v);
        return val * 32000;
      },
      summary: function (T, M, sv) {
        var vp = Math.sqrt((2 * 8.314 * T) / (M / 1000));
        var vrms = Math.sqrt((3 * 8.314 * T) / (M / 1000));
        return sv
          ? 'Mest sannolik fart: ' + vp.toFixed(0) + ' m/s · RMS-fart: ' + vrms.toFixed(0) + ' m/s'
          : 'Most probable speed: ' + vp.toFixed(0) + ' m/s · RMS speed: ' + vrms.toFixed(0) + ' m/s';
      }
    },
    neural: {
      id: 'neural',
      titleEn: 'Neural Net Loss Curve',
      titleSv: 'AI Förlustkurva (Gradient)',
      eq: 'L(t) = L₀·e^(−η·t) + osc(η)',
      p1: { labelEn: 'Learning Rate η', labelSv: 'Inlärningstakt η', min: 0.02, max: 0.45, step: 0.01, val: 0.14, unit: '' },
      p2: { labelEn: 'Noise Floor', labelSv: 'Brusnivå', min: 0.02, max: 0.30, step: 0.01, val: 0.06, unit: '' },
      xLabel: 'Training Epochs', yLabel: 'Loss L(t)',
      xMax: 60, yMax: 1.2,
      color: '#5c9ef5',
      fn: function (t, lr, noise) {
        var instability = lr > 0.30 ? (lr - 0.30) * 1.9 * Math.sin(t * 1.4) : 0;
        var base = Math.exp(-lr * t * 0.55) + noise + instability * Math.exp(-0.02 * t);
        return Math.max(0.01, Math.min(1.18, base));
      },
      summary: function (lr, noise, sv) {
        var st = lr > 0.30 ? (sv ? 'Oscillerar (för hög η!)' : 'Oscillating (η too high!)')
          : lr < 0.06 ? (sv ? 'Långsam konvergens' : 'Slow convergence')
          : (sv ? 'Optimal konvergens ✓' : 'Optimal convergence ✓');
        return 'η = ' + lr.toFixed(2) + ' · Floor = ' + noise.toFixed(2) + ' · ' + st;
      }
    },
    compound: {
      id: 'compound',
      titleEn: 'Founder Compound Growth',
      titleSv: 'Företag: Ränta-på-Ränta',
      eq: 'MRR(m) = Base · (1 + g)^m',
      p1: { labelEn: 'Monthly Growth (%)', labelSv: 'Tillväxt / mån (%)', min: 2, max: 30, step: 1, val: 12, unit: '%' },
      p2: { labelEn: 'Start Revenue ($)', labelSv: 'Startintäkt ($)', min: 50, max: 1000, step: 50, val: 200, unit: '$' },
      xLabel: 'Months', yLabel: 'Monthly Revenue ($)',
      xMax: 24, yMax: 5000,
      color: '#a78bfa',
      fn: function (m, g, base) { return Math.min(5000, base * Math.pow(1 + g / 100, m)); },
      summary: function (g, base, sv) {
        var y1 = base * Math.pow(1 + g / 100, 12);
        var y2 = base * Math.pow(1 + g / 100, 24);
        return sv
          ? 'Månad 12: $' + Math.round(y1) + '/mån · Månad 24: $' + Math.round(y2) + '/mån'
          : 'Month 12: $' + Math.round(y1) + '/mo · Month 24: $' + Math.round(y2) + '/mo';
      }
    }
  };

  var state = {
    lang: 'sv',
    graph: { nodes: [], edges: [] },
    selectedNodeId: 'atoms',
    plotKey: 'projectile',
    p1: 45,
    p2: 28,
    hoverX: null,
    requests: [],
    turns: [],
    busy: false,
    mastery: { physics: 42, chemistry: 54, circuits: 35, math_ai: 48, games: 40, founder: 38 }
  };

  function getLang() {
    try {
      var l = localStorage.getItem('trana_lang') || document.documentElement.lang || 'sv';
      return l.toLowerCase().indexOf('sv') === 0 ? 'sv' : 'en';
    } catch (_) { return 'sv'; }
  }

  function learnerId() {
    try {
      var id = localStorage.getItem('trana_learner_id');
      if (!id) {
        id = 'learner-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('trana_learner_id', id);
      }
      return id;
    } catch (_) { return 'guest'; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  async function apiDual(path, postBody, getParams) {
    try {
      var r = await fetch('./' + path.replace(/^\/+/, ''), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postBody || {})
      });
      if (r.ok) return await r.json();
      if (r.status !== 401 && r.status !== 403 && r.status !== 405) {
        try { return await r.json(); } catch (_) { return { ok: false, error: 'http_' + r.status }; }
      }
    } catch (_) {}
    var qs = new URLSearchParams(getParams || {});
    var r2 = await fetch('./' + path.replace(/^\/+/, '') + '?' + qs.toString(), { cache: 'no-store' });
    return await r2.json();
  }

  /* ------------------------------------------------------------------------
     1. Interactive Concept Knowledge Graph (SVG)
     ------------------------------------------------------------------------ */
  function renderKnowledgeGraph() {
    var svg = document.getElementById('lg-kg-svg');
    var detail = document.getElementById('lg-kg-detail');
    if (!svg || !state.graph.nodes.length) return;
    var sv = getLang() === 'sv';
    var sel = state.selectedNodeId;
    var connected = {};
    connected[sel] = true;
    state.graph.edges.forEach(function (e) {
      if (e.from_id === sel) connected[e.to_id] = true;
      if (e.to_id === sel) connected[e.from_id] = true;
    });

    var nodeMap = {};
    state.graph.nodes.forEach(function (n) { nodeMap[n.id] = n; });

    var parts = ['<defs><radialGradient id="kgGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f5a524" stop-opacity="0.28"/><stop offset="100%" stop-color="#f5a524" stop-opacity="0"/></radialGradient></defs>'];
    // Subtle coordinate grid
    for (var gx = 60; gx < 640; gx += 80) {
      parts.push('<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="330" stroke="currentColor" stroke-opacity="0.06"/>');
    }
    for (var gy = 55; gy < 330; gy += 55) {
      parts.push('<line x1="0" y1="' + gy + '" x2="640" y2="' + gy + '" stroke="currentColor" stroke-opacity="0.06"/>');
    }

    state.graph.edges.forEach(function (e) {
      var a = nodeMap[e.from_id], b = nodeMap[e.to_id];
      if (!a || !b) return;
      var lit = (e.from_id === sel || e.to_id === sel);
      parts.push('<line class="kg-edge' + (lit ? ' lit' : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>');
    });

    state.graph.nodes.forEach(function (n) {
      var col = DOMAIN_COLORS[n.domain] || '#f5a524';
      var isAct = n.id === sel;
      var isConn = !!connected[n.id];
      var r = isAct ? 18 : (isConn ? 14 : 11);
      var lbl = sv ? (n.label_sv || n.label) : n.label;
      parts.push(
        '<g class="kg-node' + (isAct ? ' active' : '') + '" data-kg-node="' + esc(n.id) + '" tabindex="0" role="button" aria-label="' + esc(lbl) + '">' +
        (isAct ? '<circle cx="' + n.x + '" cy="' + n.y + '" r="34" fill="url(#kgGlow)" stroke="none"/>' : '') +
        '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + r + '" fill="' + (isAct ? col : 'var(--surface)') + '" stroke="' + col + '" opacity="' + (isConn ? '1' : '0.68') + '"/>' +
        '<text class="kg-node-label" x="' + n.x + '" y="' + (n.y + r + 14) + '">' + esc(lbl) + '</text>' +
        '</g>'
      );
    });
    svg.innerHTML = parts.join('');

    var cur = nodeMap[sel] || state.graph.nodes[0];
    if (detail && cur) {
      var title = sv ? (cur.label_sv || cur.label) : cur.label;
      var desc = sv ? (cur.summary_sv || cur.summary) : cur.summary;
      detail.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<strong>' + esc(title) + '</strong>' +
          '<span class="pill mono">' + esc(cur.host_cap || 'ce://trana-graphs') + ' · ' + esc(cur.domain) + '</span>' +
        '</div>' +
        '<div class="muted">' + esc(desc) + '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-amber btn-sm" data-kg-ask="' + esc(cur.id) + '">' + (sv ? '🤖 Fråga Qwen 35B' : '🤖 Ask Qwen 35B') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-kg-plot="' + esc(cur.graph_preset) + '">' + (sv ? '📈 Rita Graf' : '📈 Plot Curve') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-kg-lab="' + esc(cur.lab_id) + '">' + (sv ? '⚗️ Öppna Labb' : '⚗️ Open Lab') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-kg-expand="' + esc(cur.id) + '">' + (sv ? '✨ Expandera Nod' : '✨ Expand Node') + '</button>' +
        '</div>';
    }
  }

  /* ------------------------------------------------------------------------
     2. Live Scientific Function & Data Grapher (HiDPI Canvas)
     ------------------------------------------------------------------------ */
  function selectPlotPreset(key) {
    var preset = PLOT_PRESETS[key] || PLOT_PRESETS.projectile;
    state.plotKey = preset.id;
    state.p1 = preset.p1.val;
    state.p2 = preset.p2.val;
    state.hoverX = null;
    syncPlotControls();
    drawPlot();
  }

  function syncPlotControls() {
    var preset = PLOT_PRESETS[state.plotKey] || PLOT_PRESETS.projectile;
    var sv = getLang() === 'sv';
    var eq = document.getElementById('lg-plot-eq');
    if (eq) eq.textContent = preset.eq;

    var presetsEl = document.getElementById('lg-plot-presets');
    if (presetsEl) {
      presetsEl.querySelectorAll('[data-plot-pick]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-plot-pick') === preset.id);
      });
    }

    var s1 = document.getElementById('lg-p1');
    var s2 = document.getElementById('lg-p2');
    var l1 = document.getElementById('lg-p1-lbl');
    var l2 = document.getElementById('lg-p2-lbl');
    var v1 = document.getElementById('lg-p1-val');
    var v2 = document.getElementById('lg-p2-val');
    if (s1) { s1.min = preset.p1.min; s1.max = preset.p1.max; s1.step = preset.p1.step; s1.value = state.p1; }
    if (s2) { s2.min = preset.p2.min; s2.max = preset.p2.max; s2.step = preset.p2.step; s2.value = state.p2; }
    if (l1) l1.textContent = sv ? preset.p1.labelSv : preset.p1.labelEn;
    if (l2) l2.textContent = sv ? preset.p2.labelSv : preset.p2.labelEn;
    if (v1) v1.textContent = state.p1 + preset.p1.unit;
    if (v2) v2.textContent = state.p2 + preset.p2.unit;
  }

  function drawPlot() {
    var canvas = document.getElementById('lg-plot-canvas');
    if (!canvas) return;
    var preset = PLOT_PRESETS[state.plotKey] || PLOT_PRESETS.projectile;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || 520));
    var h = 250;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var light = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.fillStyle = light ? '#f2f2ee' : '#070807';
    ctx.fillRect(0, 0, w, h);

    var pad = { l: 44, r: 16, t: 18, b: 30 };
    var pw = w - pad.l - pad.r;
    var ph = h - pad.t - pad.b;

    // Grid lines
    ctx.strokeStyle = light ? 'rgba(18,20,18,0.10)' : 'rgba(238,240,236,0.09)';
    ctx.lineWidth = 1;
    ctx.font = '10.5px ui-monospace, Menlo, monospace';
    ctx.fillStyle = light ? '#545952' : '#9aa097';

    for (var i = 0; i <= 4; i++) {
      var gy = pad.t + (ph * i) / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(pad.l + pw, gy); ctx.stroke();
      var yv = preset.yMax * (1 - i / 4);
      ctx.fillText(yv >= 10 ? Math.round(yv) : yv.toFixed(1), 6, gy + 3);
    }
    for (var j = 0; j <= 5; j++) {
      var gx = pad.l + (pw * j) / 5;
      ctx.beginPath(); ctx.moveTo(gx, pad.t); ctx.lineTo(gx, pad.t + ph); ctx.stroke();
      var xv = (preset.xMax * j) / 5;
      ctx.fillText(xv >= 10 ? Math.round(xv) : xv.toFixed(1), gx - 8, h - 10);
    }

    // Area fill + primary curve
    ctx.beginPath();
    var started = false;
    var lastPx = pad.l;
    for (var s = 0; s <= 180; s++) {
      var xVal = (preset.xMax * s) / 180;
      var yVal = preset.fn(xVal, state.p1, state.p2);
      if (yVal == null || isNaN(yVal)) continue;
      var px = pad.l + (xVal / preset.xMax) * pw;
      var py = pad.t + ph - (Math.max(0, Math.min(preset.yMax, yVal)) / preset.yMax) * ph;
      if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
      lastPx = px;
    }
    ctx.strokeStyle = preset.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    if (started) {
      ctx.lineTo(lastPx, pad.t + ph);
      ctx.lineTo(pad.l, pad.t + ph);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + ph);
      grad.addColorStop(0, preset.color + '40');
      grad.addColorStop(1, preset.color + '04');
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Optional secondary curve (e.g. Ohm Power)
    if (preset.fn2) {
      ctx.beginPath();
      for (var k = 0; k <= 120; k++) {
        var xv2 = (preset.xMax * k) / 120;
        var yv2 = preset.fn2(xv2, state.p1, state.p2);
        var px2 = pad.l + (xv2 / preset.xMax) * pw;
        var py2 = pad.t + ph - (Math.max(0, Math.min(preset.yMax, yv2)) / preset.yMax) * ph;
        if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.strokeStyle = '#f5a524';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Interactive hover/touch crosshair
    var hxText = '';
    if (state.hoverX != null) {
      var xRatio = Math.max(0, Math.min(1, (state.hoverX - pad.l) / pw));
      var hxVal = xRatio * preset.xMax;
      var hyVal = preset.fn(hxVal, state.p1, state.p2);
      if (hyVal != null && !isNaN(hyVal)) {
        var cpx = pad.l + xRatio * pw;
        var cpy = pad.t + ph - (Math.max(0, Math.min(preset.yMax, hyVal)) / preset.yMax) * ph;
        ctx.strokeStyle = light ? 'rgba(18,20,18,0.35)' : 'rgba(238,240,236,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cpx, pad.t); ctx.lineTo(cpx, pad.t + ph); ctx.stroke();
        ctx.fillStyle = preset.color;
        ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill();
        hxText = ' · (' + hxVal.toFixed(1) + ', ' + hyVal.toFixed(2) + ')';
      }
    }

    var ro = document.getElementById('lg-plot-readout');
    if (ro) {
      ro.innerHTML = '<span>' + esc(preset.summary(state.p1, state.p2, getLang() === 'sv')) + esc(hxText) + '</span><span>' + esc(preset.xLabel) + ' → ' + esc(preset.yLabel) + '</span>';
    }
  }

  /* ------------------------------------------------------------------------
     3. Learner Mastery Radar (SVG)
     ------------------------------------------------------------------------ */
  function renderMasteryRadar() {
    var svg = document.getElementById('lg-radar-svg');
    if (!svg) return;
    var sv = getLang() === 'sv';
    var axes = [
      { key: 'physics', lbl: sv ? 'Fysik' : 'Physics' },
      { key: 'chemistry', lbl: sv ? 'Kemi' : 'Chem' },
      { key: 'circuits', lbl: sv ? 'Ellära' : 'Ohm' },
      { key: 'math_ai', lbl: sv ? 'AI/Matte' : 'AI/Math' },
      { key: 'games', lbl: sv ? '3D/Spel' : '3D/Game' },
      { key: 'founder', lbl: sv ? 'Företag' : 'Founder' }
    ];
    var cx = 98, cy = 98, R = 68;
    var out = [];
    [0.33, 0.66, 1.0].forEach(function (f) {
      var pts = axes.map(function (_, idx) {
        var ang = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
        return (cx + Math.cos(ang) * R * f).toFixed(1) + ',' + (cy + Math.sin(ang) * R * f).toFixed(1);
      }).join(' ');
      out.push('<polygon points="' + pts + '" fill="none" stroke="var(--line-2)" stroke-width="1"/>');
    });
    axes.forEach(function (ax, idx) {
      var ang = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
      var ex = cx + Math.cos(ang) * R;
      var ey = cy + Math.sin(ang) * R;
      var lx = cx + Math.cos(ang) * (R + 18);
      var ly = cy + Math.sin(ang) * (R + 15);
      out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" stroke="var(--line)" stroke-width="1"/>');
      out.push('<text x="' + lx.toFixed(1) + '" y="' + (ly + 3).toFixed(1) + '" text-anchor="middle" fill="var(--ink-2)" font-size="9.5" font-family="var(--mono)">' + esc(ax.lbl) + '</text>');
    });
    var polyPts = axes.map(function (ax, idx) {
      var val = Math.max(15, Math.min(100, state.mastery[ax.key] || 35)) / 100;
      var ang = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
      return (cx + Math.cos(ang) * R * val).toFixed(1) + ',' + (cy + Math.sin(ang) * R * val).toFixed(1);
    }).join(' ');
    out.push('<polygon points="' + polyPts + '" fill="rgba(245,165,36,0.22)" stroke="#f5a524" stroke-width="2"/>');
    svg.innerHTML = out.join('');

    var qEl = document.getElementById('lg-stat-q');
    var rEl = document.getElementById('lg-stat-req');
    var nEl = document.getElementById('lg-stat-nodes');
    if (qEl) qEl.textContent = String(state.turns.filter(function (t) { return t.role === 'user'; }).length);
    if (rEl) rEl.textContent = String(state.requests.length);
    if (nEl) nEl.textContent = String(state.graph.nodes.length || 12);
  }

  /* ------------------------------------------------------------------------
     4. Conversational Qwen4-35B-A3B Learn Studio & AI-to-Team Feature Bridge
     ------------------------------------------------------------------------ */
  function renderConvo() {
    var box = document.getElementById('lg-convo');
    if (!box) return;
    var sv = getLang() === 'sv';
    if (!state.turns.length) {
      box.innerHTML = '<div class="learn-turn ai"><div class="learn-turn-meta"><span>🤖 Qwen4-35B-A3B · Kindly Observatory</span><span class="pill pill-green mono">LIVE API</span></div><div class="learn-turn-body">' +
        esc(sv
          ? 'Hej! Inga krångliga formulär här — skriv eller prata om VAD SOM HELST (fysik, kemi, matte, AI, spel, företag) så förklarar jag steg-för-steg, ritar en interaktiv graf direkt och kan även skicka dina önskemål till vårt team för att bygga nya labb & spel!'
          : 'Hey! Zero tedious forms here — type or speak about ANYTHING (physics, chemistry, math, AI, games, businesses). I will explain first-principles, plot a live interactive graph, and even route your ideas directly to our team to build new labs & games!') +
        '</div></div>';
      return;
    }

    box.innerHTML = state.turns.map(function (t, idx) {
      if (t.role === 'user') {
        return '<div class="learn-turn user"><div class="learn-turn-meta"><span>' + (sv ? 'DU' : 'YOU') + '</span><span>' + esc(t.at) + '</span></div><div class="learn-turn-body">' + esc(t.text) + '</div></div>';
      }
      var quizHtml = '';
      if (t.quiz && t.quiz.question && Array.isArray(t.quiz.options)) {
        quizHtml = '<div class="learn-quiz-box"><strong>⚡ ' + esc(t.quiz.question) + '</strong><div class="learn-quiz-opts">' +
          t.quiz.options.map(function (opt, oi) {
            return '<button type="button" class="btn btn-ghost btn-sm" data-lg-quiz="' + idx + ':' + oi + '">' + esc(opt) + '</button>';
          }).join('') +
          '</div><div class="muted sm mt-sm" id="lg-qres-' + idx + '"></div></div>';
      }
      var reqHtml = '';
      if (t.team_request_suggestion) {
        reqHtml = '<div class="learn-req-banner"><span>💡 ' + esc(sv ? 'Vill du att vårt team bygger detta i Trana?' : 'Want our team to build this into Trana?') + '</span>' +
          '<button type="button" class="btn btn-live btn-sm" data-lg-send-req="' + esc(t.team_request_suggestion) + '">' + (sv ? 'Skicka till teamet →' : 'Send to Our Team →') + '</button></div>';
      }
      return '<div class="learn-turn ai">' +
        '<div class="learn-turn-meta"><span>🤖 Qwen4-35B · ' + esc(t.topic || 'STEM') + '</span><span class="pill pill-green mono">' + esc(t.engine || 'qwen4-35b-a3b') + '</span></div>' +
        '<div class="learn-turn-body">' + esc(t.text) + '</div>' +
        quizHtml + reqHtml +
        '<div class="learn-turn-actions">' +
          (t.graph_preset ? '<button type="button" class="btn btn-ghost btn-sm" data-kg-plot="' + esc(t.graph_preset) + '">📈 ' + (sv ? 'Visa live-graf' : 'Plot Live Graph') + '</button>' : '') +
          (t.lab_id ? '<button type="button" class="btn btn-amber btn-sm" data-kg-lab="' + esc(t.lab_id) + '">⚗️ ' + (sv ? 'Öppna labb' : 'Launch Lab') + '</button>' : '') +
          '<button type="button" class="btn btn-ghost btn-sm" data-lg-speak="' + idx + '">🔊 ' + (sv ? 'Läs upp' : 'Read Aloud') + '</button>' +
        '</div></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function renderRequests() {
    var list = document.getElementById('lg-bridge-list');
    if (!list) return;
    var sv = getLang() === 'sv';
    if (!state.requests.length) {
      list.innerHTML = '<div class="muted sm">' + esc(sv ? 'Inga önskemål ännu — skriv en idé ovan så skickas den direkt till teamet (ce://trana & ceo)!' : 'No requests yet — ask Qwen 35B or type an idea above to route it directly to our team!') + '</div>';
      return;
    }
    list.innerHTML = state.requests.slice(0, 12).map(function (r) {
      return '<div class="bridge-item"><div><strong>' + esc(r.title) + '</strong>' +
        (r.detail ? '<div class="muted sm">' + esc(r.detail) + '</div>' : '') +
        '<div class="muted mono" style="font-size:10.5px;margin-top:3px">' + esc(r.category) + ' · ' + esc(r.routed_to) + '</div></div>' +
        '<span class="bridge-status-pill">' + esc(r.status === 'queued_for_team' ? (sv ? 'I TEAMKÖ ✓' : 'QUEUED ✓') : r.status) + '</span></div>';
    }).join('');
  }

  async function askQwen(message, topicHint, expandNodeId) {
    var clean = String(message || '').trim();
    if (!clean || state.busy) return;
    state.busy = true;
    var sendBtn = document.getElementById('lg-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    state.turns.push({ role: 'user', text: clean, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    renderConvo();

    var lang = getLang();
    try {
      var res = await apiDual('api/public/tutor/chat', {
        learner_id: learnerId(),
        message: clean,
        lang: lang,
        level: 'explorer',
        topic_hint: topicHint || '',
        use_live_llm: true
      }, {
        learner_id: learnerId(),
        q: clean,
        lang: lang,
        level: 'explorer',
        topic_hint: topicHint || '',
        use_live_llm: 'true'
      });

      var preset = (res && res.graph_preset) || 'projectile';
      state.turns.push({
        role: 'ai',
        text: (res && res.reply) || (lang === 'sv' ? 'Kunde inte nå Qwen 35B just nu.' : 'Could not reach Qwen 35B right now.'),
        engine: (res && res.engine_used) || 'qwen4-35b-a3b',
        topic: (res && res.topic) || topicHint || 'STEM',
        lab_id: (res && res.recommended_lab_id) || '',
        graph_preset: preset,
        quiz: (res && res.quiz) || null,
        team_request_suggestion: (res && res.team_request_suggestion) || ''
      });

      // Update live mastery radar & auto-switch graph to match learner's topic
      if (preset === 'titration' || preset === 'boltzmann') state.mastery.chemistry = Math.min(100, state.mastery.chemistry + 8);
      else if (preset === 'ohm') state.mastery.circuits = Math.min(100, state.mastery.circuits + 8);
      else if (preset === 'neural') state.mastery.math_ai = Math.min(100, state.mastery.math_ai + 8);
      else if (preset === 'compound') state.mastery.founder = Math.min(100, state.mastery.founder + 8);
      else state.mastery.physics = Math.min(100, state.mastery.physics + 8);

      selectPlotPreset(preset);

      // If user clicked "+ Expand Node", spawn a live dynamic child concept node on the SVG graph!
      if (expandNodeId && state.graph.nodes.length < 22) {
        var parent = state.graph.nodes.find(function (n) { return n.id === expandNodeId; });
        if (parent) {
          var childId = 'dyn-' + Date.now().toString(36);
          var ang = (state.graph.nodes.length * 1.9) % (Math.PI * 2);
          var nx = Math.max(58, Math.min(580, Math.round(parent.x + Math.cos(ang) * 78)));
          var ny = Math.max(36, Math.min(295, Math.round(parent.y + Math.sin(ang) * 62)));
          var shortLbl = (res && res.suggested_followups && res.suggested_followups[0])
            ? res.suggested_followups[0].slice(0, 22)
            : (parent.label + ' +');
          state.graph.nodes.push({
            id: childId, label: shortLbl, label_sv: shortLbl, domain: parent.domain,
            x: nx, y: ny, lab_id: (res && res.recommended_lab_id) || parent.lab_id,
            cinema_id: parent.cinema_id, graph_preset: preset,
            summary: (res && res.reply ? res.reply.slice(0, 140) : parent.summary),
            summary_sv: (res && res.reply ? res.reply.slice(0, 140) : parent.summary_sv)
          });
          state.graph.edges.push({ from_id: parent.id, to_id: childId, relation: 'qwen_explored' });
          state.selectedNodeId = childId;
          renderKnowledgeGraph();
        }
      }

      renderConvo();
      renderMasteryRadar();
    } catch (e) {
      state.turns.push({ role: 'ai', text: 'Error: ' + e.message, engine: 'offline' });
      renderConvo();
    } finally {
      state.busy = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  async function submitFeatureRequest(title, category) {
    var clean = String(title || '').trim();
    if (!clean) return;
    var stEl = document.getElementById('lg-bridge-status');
    var sv = getLang() === 'sv';
    if (stEl) stEl.textContent = sv ? 'Skickar till teamet via ce://trana…' : 'Routing to our team via ce://trana…';
    try {
      var res = await apiDual('api/public/tutor/request-feature', {
        learner_id: learnerId(),
        title: clean,
        detail: 'Requested via Trana Learn v2.5 Conversational Observatory',
        category: category || 'feature',
        lang: getLang()
      }, {
        learner_id: learnerId(),
        title: clean,
        detail: 'Requested via Trana Learn v2.5 Conversational Observatory',
        category: category || 'feature',
        lang: getLang()
      });
      if (res && res.ok) {
        if (stEl) stEl.textContent = '✓ ' + (res.routed_notice || 'Routed to our team!');
        await loadRequests();
        renderMasteryRadar();
      } else {
        if (stEl) stEl.textContent = '⚠ ' + ((res && res.message) || 'Rejected');
      }
    } catch (e) {
      if (stEl) stEl.textContent = '⚠ ' + e.message;
    }
  }

  async function speakTurn(idx) {
    var t = state.turns[idx];
    if (!t || !t.text) return;
    try {
      var res = await apiDual('api/public/tutor/speak', { text: t.text.slice(0, 380), lang: getLang() }, { text: t.text.slice(0, 380), lang: getLang() });
      if (res && res.ok && res.audio_url) {
        var a = new Audio(res.audio_url);
        a.play().catch(function () {});
        return;
      }
    } catch (_) {}
    if (window.speechSynthesis) {
      var u = new SpeechSynthesisUtterance(t.text.slice(0, 350));
      u.lang = getLang() === 'sv' ? 'sv-SE' : 'en-US';
      window.speechSynthesis.speak(u);
    }
  }

  async function loadGraph() {
    // Prefer dynamic federated capability catalog `ce://trana-graphs` (zero hardcoding!), fallback to `/api/public/tutor/graph`
    var urls = ['./api/public/capabilities/catalog?slug=trana-graphs', './api/public/tutor/graph'];
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetch(urls[i], { cache: 'no-store' });
        var d = await r.json();
        if (d && d.ok && Array.isArray(d.nodes) && d.nodes.length) {
          state.graph = { nodes: d.nodes, edges: d.edges || [] };
          renderKnowledgeGraph();
          renderMasteryRadar();
          return;
        }
      } catch (_) {}
    }
  }

  async function loadCapabilities() {
    var box = document.getElementById('lg-caps-chips');
    if (!box) return;
    try {
      var r = await fetch('./api/public/capabilities/content', { cache: 'no-store' });
      var d = await r.json();
      if (d && d.ok && Array.isArray(d.providers)) {
        box.innerHTML = d.providers.map(function (p) {
          return '<a class="cap-host-pill" href="' + esc(p.ce_uri) + '" title="' + esc(p.title + ' (' + p.protocol + ')') + '">' +
            '<span class="cap-host-dot"></span><span>' + esc(p.ce_uri) + '</span>' +
            '<span class="muted">· ' + esc(p.kind) + '</span></a>';
        }).join('');
      }
    } catch (_) {}
  }

  async function loadRequests() {
    try {
      var r = await fetch('./api/public/tutor/requests', { cache: 'no-store' });
      var d = await r.json();
      if (d && d.ok && Array.isArray(d.requests)) {
        state.requests = d.requests;
        renderRequests();
        renderMasteryRadar();
      }
    } catch (_) {}
  }

  function jumpToLab(labId) {
    var tabBtn = document.querySelector('.nav-btn[data-tab="discover"], .bnav-btn[data-tab="discover"]');
    if (tabBtn) tabBtn.click();
    setTimeout(function () {
      var pick = document.querySelector('#lab-switcher [data-lab-pick="' + labId + '"]');
      if (pick) pick.click();
      var panel = document.getElementById('featured-lab-panel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  function init() {
    var studio = document.getElementById('lg-studio');
    if (!studio) return;

    renderConvo();
    syncPlotControls();
    drawPlot();
    renderMasteryRadar();
    loadGraph();
    loadCapabilities();
    loadRequests();

    var form = document.getElementById('lg-omnibox-form');
    var input = document.getElementById('lg-input');
    if (form && input) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var q = input.value.trim();
        if (!q) return;
        input.value = '';
        askQwen(q, '');
      });
    }

    // Voice microphone input (Web Speech API)
    var micBtn = document.getElementById('lg-mic-btn');
    if (micBtn) {
      micBtn.addEventListener('click', function () {
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          if (input) input.focus();
          return;
        }
        var rec = new SR();
        rec.lang = getLang() === 'sv' ? 'sv-SE' : 'en-US';
        micBtn.textContent = '● …';
        rec.onresult = function (e) {
          var txt = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
          micBtn.textContent = '🎙';
          if (txt) askQwen(txt, '');
        };
        rec.onerror = rec.onend = function () { micBtn.textContent = '🎙'; };
        try { rec.start(); } catch (_) { micBtn.textContent = '🎙'; }
      });
    }

    // Intent chips
    document.querySelectorAll('[data-lg-intent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kind = btn.getAttribute('data-lg-intent');
        var sv = getLang() === 'sv';
        if (kind === 'physics') { selectPlotPreset('projectile'); askQwen(sv ? 'Förklara kastparabeln och varför 45 grader ger längst kast!' : 'Explain projectile trajectory and why 45 degrees maximizes range!', 'physics-newton-energy'); }
        else if (kind === 'chem') { selectPlotPreset('titration'); askQwen(sv ? 'Förklara syra-bas-titrering och varför pH hoppar brant vid ekvivalenspunkten!' : 'Explain acid-base titration and why pH jumps sharply at equivalence!', 'chemistry-reactions-ph'); }
        else if (kind === 'ai') { selectPlotPreset('neural'); askQwen(sv ? 'Hur fungerar gradient descent och vad händer om learning rate är för hög?' : 'How does gradient descent work and what happens when learning rate is too high?', 'ai-math-ml'); }
        else if (kind === 'founder') { selectPlotPreset('compound'); askQwen(sv ? 'Hjälp mig räkna på enhetsekonomi och ränta-på-ränta för mitt första lilla företag!' : 'Help me model unit economics and compound growth for my first small business!', 'economics-unit-math'); }
        else if (kind === 'request') {
          var rInp = document.getElementById('lg-bridge-input');
          if (rInp) { rInp.focus(); rInp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        }
      });
    });

    // Plot preset switcher & sliders & interactive hover/touch crosshair
    var presetsEl = document.getElementById('lg-plot-presets');
    if (presetsEl) {
      presetsEl.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-plot-pick]');
        if (b) selectPlotPreset(b.getAttribute('data-plot-pick'));
      });
    }
    var s1 = document.getElementById('lg-p1');
    var s2 = document.getElementById('lg-p2');
    if (s1) s1.addEventListener('input', function () { state.p1 = Number(s1.value); syncPlotControls(); drawPlot(); });
    if (s2) s2.addEventListener('input', function () { state.p2 = Number(s2.value); syncPlotControls(); drawPlot(); });

    var plotCanvas = document.getElementById('lg-plot-canvas');
    if (plotCanvas) {
      var onMove = function (clientX) {
        var rect = plotCanvas.getBoundingClientRect();
        state.hoverX = clientX - rect.left;
        drawPlot();
      };
      plotCanvas.addEventListener('pointermove', function (e) { onMove(e.clientX); });
      plotCanvas.addEventListener('pointerleave', function () { state.hoverX = null; drawPlot(); });
    }

    // Delegated clicks for Knowledge Graph, Convo actions, Quizzes & Team Request Bridge
    document.addEventListener('click', function (ev) {
      var nodeEl = ev.target.closest('[data-kg-node]');
      if (nodeEl) {
        state.selectedNodeId = nodeEl.getAttribute('data-kg-node');
        var node = state.graph.nodes.find(function (n) { return n.id === state.selectedNodeId; });
        if (node && node.graph_preset) selectPlotPreset(node.graph_preset);
        renderKnowledgeGraph();
        return;
      }
      var askEl = ev.target.closest('[data-kg-ask]');
      if (askEl) {
        var nid = askEl.getAttribute('data-kg-ask');
        var nd = state.graph.nodes.find(function (n) { return n.id === nid; });
        if (nd) {
          var sv = getLang() === 'sv';
          askQwen(sv ? ('Lär mig på djupet om ' + nd.label_sv + ': ' + nd.summary_sv) : ('Teach me deeply about ' + nd.label + ': ' + nd.summary), nd.domain);
        }
        return;
      }
      var expEl = ev.target.closest('[data-kg-expand]');
      if (expEl) {
        var eid = expEl.getAttribute('data-kg-expand');
        var end = state.graph.nodes.find(function (n) { return n.id === eid; });
        if (end) {
          var sv2 = getLang() === 'sv';
          askQwen(sv2 ? ('Ge mig nästa fördjupande delämne efter ' + end.label_sv + ' med en konkret formel!') : ('Give me the next deeper sub-concept after ' + end.label + ' with a concrete formula!'), end.domain, eid);
        }
        return;
      }
      var plotEl = ev.target.closest('[data-kg-plot]');
      if (plotEl) {
        selectPlotPreset(plotEl.getAttribute('data-kg-plot'));
        var pc = document.getElementById('lg-plot-card');
        if (pc) pc.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      var labEl = ev.target.closest('[data-kg-lab]');
      if (labEl) {
        jumpToLab(labEl.getAttribute('data-kg-lab'));
        return;
      }
      var spkEl = ev.target.closest('[data-lg-speak]');
      if (spkEl) {
        speakTurn(Number(spkEl.getAttribute('data-lg-speak')));
        return;
      }
      var reqEl = ev.target.closest('[data-lg-send-req]');
      if (reqEl) {
        submitFeatureRequest(reqEl.getAttribute('data-lg-send-req'), 'feature');
        reqEl.disabled = true;
        reqEl.textContent = '✓ Sent';
        return;
      }
      var qzEl = ev.target.closest('[data-lg-quiz]');
      if (qzEl) {
        var parts = qzEl.getAttribute('data-lg-quiz').split(':');
        var ti = Number(parts[0]), oi = Number(parts[1]);
        var turn = state.turns[ti];
        var out = document.getElementById('lg-qres-' + ti);
        if (turn && turn.quiz && out) {
          var right = oi === Number(turn.quiz.correct_index);
          out.textContent = (right ? '✓ Correct! ' : '✕ Try again: ') + (turn.quiz.explanation || '');
          out.style.color = right ? 'var(--live)' : 'var(--amber)';
        }
      }
    });

    var bridgeForm = document.getElementById('lg-bridge-form');
    var bridgeInput = document.getElementById('lg-bridge-input');
    var bridgeCat = document.getElementById('lg-bridge-cat');
    if (bridgeForm && bridgeInput) {
      bridgeForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var title = bridgeInput.value.trim();
        if (!title) return;
        bridgeInput.value = '';
        submitFeatureRequest(title, bridgeCat ? bridgeCat.value : 'feature');
      });
    }

    window.addEventListener('resize', drawPlot);
    document.querySelectorAll('[data-lang-pick], #btn-theme').forEach(function (b) {
      b.addEventListener('click', function () {
        setTimeout(function () {
          renderKnowledgeGraph();
          syncPlotControls();
          drawPlot();
          renderMasteryRadar();
          renderConvo();
          renderRequests();
        }, 60);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
