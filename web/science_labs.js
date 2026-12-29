/* ==========================================================================
   window.TranaScienceLabs — 4 Real Physics & Chemistry Educational Labs
   + Bilingual 3D Science Cinema Catalog (Ep 17 & 18)
   Zero external dependencies · Pure ES2020 + HiDPI Canvas + Web Audio API
   Bilingual 🇸🇪 Svenska / 🇬🇧 English via window.TranaI18n (with clean fallback)
   iPad Touch-Friendly (>=44px controls, touch-action: manipulation)
   Auto-attaches cleanly into window.TranaLabs in any script load order.
   ========================================================================== */
(() => {
  'use strict';

  const sciMountedHandles = new WeakMap();

  // --------------------------------------------------------------------------
  // Utilities & Bilingual Dictionary (SV + EN)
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
          console.warn('[TranaScienceLabs] callback error:', err);
        }
      }
    }
    return undefined;
  }

  function currentLang() {
    try {
      if (typeof window !== 'undefined' && window.TranaI18n) {
        if (typeof window.TranaI18n.getLang === 'function') {
          return String(window.TranaI18n.getLang()).toLowerCase().startsWith('sv') ? 'sv' : 'en';
        }
        if (typeof window.TranaI18n.lang === 'string') {
          return window.TranaI18n.lang.toLowerCase().startsWith('sv') ? 'sv' : 'en';
        }
      }
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('trana_lang');
        if (saved) return saved.toLowerCase().startsWith('sv') ? 'sv' : 'en';
      }
    } catch (_) {}
    return 'en';
  }

  const SCI_DICT = {
    en: {
      'sci.reset': 'Reset',
      'sci.sfx_on': 'SFX',
      'sci.sfx_muted': 'Muted',
      'sci.ask_kindly': 'Ask Kindly',
      'sci.paused': 'PAUSED',
      'sci.idle': 'IDLE',
      'sci.mastered': 'MASTERED ✓',
      'sci.complete': 'Science Challenge Solved!',

      // Lab 1: Atom & Chemistry
      'sci.atom.title': 'Atom, Periodic Table & Molecular Bonding Lab',
      'sci.atom.short': 'Atom & Chemistry Lab',
      'sci.atom.badge': 'REAL CHEMISTRY',
      'sci.atom.hook': 'Build real Bohr atoms (H to Ar) proton-by-proton, form H₂O, CO₂, NaCl & CH₄, and balance 2H₂ + O₂ → 2H₂O.',
      'sci.atom.goal': 'Build Neutral Carbon-12 + Bond H₂O/NaCl + Balance 2H₂ + O₂ → 2H₂O',
      'sci.atom.mode_atom': '⚛️ Atom Builder (H–Ar)',
      'sci.atom.mode_mol': '🧪 Molecules & Equations',
      'sci.atom.protons': 'Protons (p⁺)',
      'sci.atom.neutrons': 'Neutrons (n⁰)',
      'sci.atom.electrons': 'Electrons (e⁻)',
      'sci.atom.step_c12': 'Neutral Carbon-12 (6p, 6n, 6e)',
      'sci.atom.step_bond': 'Synthesize H₂O or Ionic NaCl',
      'sci.atom.step_bal': 'Balance 2H₂ + O₂ → 2H₂O',
      'sci.atom.neutral': 'Neutral Atom',
      'sci.atom.cation': 'Positive Ion (Cation)',
      'sci.atom.anion': 'Negative Ion (Anion)',
      'sci.atom.stable': 'Stable Nucleus',
      'sci.atom.isotope': 'Radioactive / Unstable Isotope',
      'sci.atom.octet_full': 'Full Octet (Noble Gas Config!)',
      'sci.atom.transfer_btn': '⚡ Transfer e⁻ (Na → Cl)',
      'sci.atom.reset_ion': '↺ Separate Na + Cl',
      'sci.atom.bond_h2o': '💧 H₂O (Polar Covalent)',
      'sci.atom.bond_co2': '🌫️ CO₂ (Double Covalent)',
      'sci.atom.bond_nacl': '🧂 NaCl (Ionic Transfer)',
      'sci.atom.bond_ch4': '🔥 CH₄ (Methane)',
      'sci.atom.balanced_ok': 'BALANCED! ΔH = -572 kJ (Exothermic)',
      'sci.atom.unbalanced': 'UNBALANCED — Match Left & Right atoms!',
      'sci.atom.win': 'Carbon-12, Molecular Bonding & Balanced Combustion Mastered!',
      'sci.atom.hint_atom': 'Add protons to change the element (Z = 1..18). Electrons fill shells 2, 8, 8. Build neutral ¹²C (6p⁺, 6n⁰, 6e⁻)!',
      'sci.atom.hint_mol': 'Explore polar covalent H₂O, linear CO₂, ionic Na⁺Cl⁻ electron transfer, and balance 2H₂ + O₂ → 2H₂O!',

      // Lab 2: Newton & Energy
      'sci.newton.title': "Newton's Laws, Vectors & Conservation of Energy Lab",
      'sci.newton.short': 'Newton & Energy Lab',
      'sci.newton.badge': 'REAL PHYSICS',
      'sci.newton.hook': 'Experiment with mass, angle, friction, and planet gravity — watch live force vectors and Ep + Ek + Ethermal = const!',
      'sci.newton.goal': 'Hit Equilibrium (Fnet = 0 on slope) OR Target v = 9.90 m/s (√2gh)',
      'sci.newton.release': '▶ Release Block',
      'sci.newton.pause': '⏸ Pause',
      'sci.newton.top': '↺ Reset to Top',
      'sci.newton.check_eq': '⚖️ Test Equilibrium',
      'sci.newton.mass': 'Mass (m)',
      'sci.newton.force': 'Applied Force Up Ramp (F_app)',
      'sci.newton.angle': 'Ramp Angle (θ)',
      'sci.newton.friction': 'Friction Coefficient (μ)',
      'sci.newton.earth': '🌍 Earth (9.81)',
      'sci.newton.moon': '🌕 Moon (1.62)',
      'sci.newton.mars': '🔴 Mars (3.72)',
      'sci.newton.step_eq': 'Equilibrium: Fnet = 0 (θ≥15°, μ=0, F_app=mg·sinθ)',
      'sci.newton.step_vel': 'Energy Conservation: Hit v = 9.90 ± 0.35 m/s (μ=0)',
      'sci.newton.preset_eq': '🎯 Load Equilibrium Setup',
      'sci.newton.preset_vel': '🎯 Load √(2gh) Speed Setup',
      'sci.newton.win_eq': 'Newton Equilibrium Verified! F_app balanced mg·sin(θ) with Fnet = 0 N!',
      'sci.newton.win_vel': 'Energy Conservation Verified! v = √(2gh) = {v} m/s independent of mass!',
      'sci.newton.hint': 'Set μ=0, θ=30° on Earth: apply F_app = m·g·sin(30°) for Fnet = 0 equilibrium, OR set F_app=0 and Release to reach v = √(2·9.81·5) = 9.90 m/s!',

      // Lab 3: Circuit & Ohm's Law
      'sci.circuit.title': "Electricity, Ohm's Law, Series/Parallel & Power Lab",
      'sci.circuit.short': "Ohm's Law Circuit Lab",
      'sci.circuit.badge': 'ELECTRICAL PHYSICS',
      'sci.circuit.hook': 'Wire real Series & Parallel DC circuits with moving electrons, LED voltage drop (2.0 V), 0.5 A fuse, and P = VI heat!',
      'sci.circuit.goal': 'Power 20 mA LED safely from 9 V battery: R_eq = (9 - 2) / 0.02 = 350 Ω',
      'sci.circuit.series': 'Series (R₁ + R₂)',
      'sci.circuit.parallel': 'Parallel (R₁ ∥ R₂)',
      'sci.circuit.single': 'Single R₁ (LED Bench)',
      'sci.circuit.led_on': '💡 LED 2.0V: ON',
      'sci.circuit.led_off': '💡 LED 2.0V: OFF',
      'sci.circuit.fuse_on': '🛡️ Fuse 0.5A: ON',
      'sci.circuit.fuse_off': '🛡️ Fuse: BYPASSED',
      'sci.circuit.replace_fuse': '⚡ Replace Blown Fuse',
      'sci.circuit.electrons': 'e⁻ Electron Flow (- → +)',
      'sci.circuit.conv': '⚡ Conventional (+ → -)',
      'sci.circuit.voltage': 'Battery Voltage (V)',
      'sci.circuit.r1': 'Resistor R₁ (Ω)',
      'sci.circuit.r2': 'Resistor R₂ (Ω)',
      'sci.circuit.win': 'LED Powered Safely at {ma} mA from 9 V (R_eq = {req} Ω, P = {pw} W)!',
      'sci.circuit.hint': 'Challenge: Set V = 9.0 V, LED ON (2.0 V drop), Fuse ON, and choose R_eq = 350 Ω (e.g. Single R₁=350 Ω, Series 200+150 Ω, or Parallel 700∥700 Ω)!',

      // Lab 4: Acid-Base pH & Optics
      'sci.chemopt.title': "Acid-Base pH Titration & Snell's Law Wave Optics Lab",
      'sci.chemopt.short': 'pH & Wave Optics Lab',
      'sci.chemopt.badge': 'CHEMISTRY + OPTICS',
      'sci.chemopt.hook': 'Titrate 0.1 M HCl with 0.1 M NaOH to exact pH 7.0, then fire lasers through Glass & Diamond for Total Internal Reflection!',
      'sci.chemopt.goal': 'Titrate 25 mL of 0.1 M HCl to exact neutral pH 7.0 ± 0.1',
      'sci.chemopt.mode_ph': '🧪 Mode A: pH Titration',
      'sci.chemopt.mode_opt': "🔦 Mode B: Snell's Law & TIR",
      'sci.chemopt.add_naoh_5': '+5 mL NaOH (Base)',
      'sci.chemopt.add_naoh_1': '+1 mL NaOH',
      'sci.chemopt.add_naoh_05': '+0.5 mL Drop',
      'sci.chemopt.add_hcl_1': '+1 mL HCl (Acid)',
      'sci.chemopt.add_hcl_5': '+5 mL HCl',
      'sci.chemopt.reset_beaker': '↺ Fresh 25 mL HCl',
      'sci.chemopt.swap_media': '🔁 Swap n₁ ↔ n₂ (Fiber-Optic)',
      'sci.chemopt.angle': 'Incident Angle θ₁',
      'sci.chemopt.wavelength': 'Laser Wavelength λ₀',
      'sci.chemopt.med_air': 'Air (1.00)',
      'sci.chemopt.med_water': 'Water (1.33)',
      'sci.chemopt.med_glass': 'Glass (1.52)',
      'sci.chemopt.med_diamond': 'Diamond (2.42)',
      'sci.chemopt.step_ph': 'Neutralize HCl beaker to pH 7.0 ± 0.1',
      'sci.chemopt.step_tir': 'Bonus: Trigger Total Internal Reflection (θ₁ > θc)',
      'sci.chemopt.win': 'Exact Equivalence Point Reached! pH = {ph} (H⁺ + OH⁻ → H₂O)!',
      'sci.chemopt.hint_ph': 'Start with 25.0 mL of 0.10 M HCl (pH 1.00). Add exactly 25.0 mL of 0.10 M NaOH so [H⁺] = [OH⁻] = 10⁻⁷ M → pH 7.00!',
      'sci.chemopt.hint_opt': 'Drag the laser or slide θ₁. Put Glass/Diamond on top (n₁ > n₂) and exceed critical angle θc = arcsin(n₂/n₁) to trap light like fiber-optic internet!',
    },
    sv: {
      'sci.reset': 'Återställ',
      'sci.sfx_on': 'Ljud',
      'sci.sfx_muted': 'Tyst',
      'sci.ask_kindly': 'Fråga Kindly',
      'sci.paused': 'PAUSAD',
      'sci.idle': 'VILA',
      'sci.mastered': 'KLARAT ✓',
      'sci.complete': 'Vetenskapsutmaning klarad!',

      // Lab 1: Atom & Chemistry
      'sci.atom.title': 'Atom- & Kemi-Labb: Periodiska Systemet & Bindningar',
      'sci.atom.short': 'Atom- & Kemi-Labb',
      'sci.atom.badge': 'RIKTIG KEMI',
      'sci.atom.hook': 'Bygg riktiga Bohr-atomer (H–Ar) proton för proton, skapa H₂O, CO₂, NaCl & CH₄ och balansera 2H₂ + O₂ → 2H₂O.',
      'sci.atom.goal': 'Bygg neutral Kol-12 + Skapa H₂O/NaCl + Balansera 2H₂ + O₂ → 2H₂O',
      'sci.atom.mode_atom': '⚛️ Atombyggare (H–Ar)',
      'sci.atom.mode_mol': '🧪 Molekyler & Reaktioner',
      'sci.atom.protons': 'Protoner (p⁺)',
      'sci.atom.neutrons': 'Neutroner (n⁰)',
      'sci.atom.electrons': 'Elektroner (e⁻)',
      'sci.atom.step_c12': 'Neutral Kol-12 (6p, 6n, 6e)',
      'sci.atom.step_bond': 'Bygg H₂O eller jonbindning NaCl',
      'sci.atom.step_bal': 'Balansera 2H₂ + O₂ → 2H₂O',
      'sci.atom.neutral': 'Neutral atom',
      'sci.atom.cation': 'Positiv jon (Katjon)',
      'sci.atom.anion': 'Negativ jon (Anjon)',
      'sci.atom.stable': 'Stabil kärna',
      'sci.atom.isotope': 'Radioaktiv / Instabil isotop',
      'sci.atom.octet_full': 'Full oktett (Ädelgaskonfiguration!)',
      'sci.atom.transfer_btn': '⚡ Överför e⁻ (Na → Cl)',
      'sci.atom.reset_ion': '↺ Separera Na + Cl',
      'sci.atom.bond_h2o': '💧 H₂O (Polär kovalent)',
      'sci.atom.bond_co2': '🌫️ CO₂ (Dubbel kovalent)',
      'sci.atom.bond_nacl': '🧂 NaCl (Jonbindning)',
      'sci.atom.bond_ch4': '🔥 CH₄ (Metan)',
      'sci.atom.balanced_ok': 'BALANSERAD! ΔH = -572 kJ (Exoterm)',
      'sci.atom.unbalanced': 'OBALANSERAD — Matcha vänster & höger led!',
      'sci.atom.win': 'Kol-12, kemiska bindningar & balanserad förbränning klarad!',
      'sci.atom.hint_atom': 'Protoner bestämmer grundämnet (Z = 1..18). Elektroner fyller skalen 2, 8, 8. Bygg neutral ¹²C (6p⁺, 6n⁰, 6e⁻)!',
      'sci.atom.hint_mol': 'Utforska polär H₂O, dubbelbunden CO₂, jonbindning Na⁺Cl⁻ och balansera 2H₂ + O₂ → 2H₂O!',

      // Lab 2: Newton & Energy
      'sci.newton.title': 'Fysik-Labb: Newtons Lagar, Vektorer & Energiprincipen',
      'sci.newton.short': 'Newton & Energi-Labb',
      'sci.newton.badge': 'RIKTIG FYSIK',
      'sci.newton.hook': 'Testa massa, lutning, friktion & planetgravitation — se riktiga kraftvektorer och Ep + Ek + Evärme = konstant!',
      'sci.newton.goal': 'Uppnå jämvikt (Fnet = 0 i backe) ELLER målhastighet v = 9,90 m/s (√2gh)',
      'sci.newton.release': '▶ Släpp blocket',
      'sci.newton.pause': '⏸ Pausa',
      'sci.newton.top': '↺ Tillbaka till toppen',
      'sci.newton.check_eq': '⚖️ Testa jämvikt',
      'sci.newton.mass': 'Massa (m)',
      'sci.newton.force': 'Kraft uppför backen (F_app)',
      'sci.newton.angle': 'Lutningsvinkel (θ)',
      'sci.newton.friction': 'Friktionstal (μ)',
      'sci.newton.earth': '🌍 Jorden (9,81)',
      'sci.newton.moon': '🌕 Månen (1,62)',
      'sci.newton.mars': '🔴 Mars (3,72)',
      'sci.newton.step_eq': 'Jämvikt: Fnet = 0 (θ≥15°, μ=0, F_app=mg·sinθ)',
      'sci.newton.step_vel': 'Energiprincipen: Träffa v = 9,90 ± 0,35 m/s (μ=0)',
      'sci.newton.preset_eq': '🎯 Ladda jämviktsläge',
      'sci.newton.preset_vel': '🎯 Ladda √(2gh)-läge',
      'sci.newton.win_eq': 'Newtons jämvikt bevisad! F_app balanserade mg·sin(θ) med Fnet = 0 N!',
      'sci.newton.win_vel': 'Energiprincipen bevisad! v = √(2gh) = {v} m/s oberoende av massan!',
      'sci.newton.hint': 'Sätt μ=0, θ=30° på Jorden: lägg F_app = m·g·sin(30°) för Fnet = 0 jämvikt, ELLER sätt F_app=0 och Släpp för v = √(2·9,81·5) = 9,90 m/s!',

      // Lab 3: Circuit & Ohm's Law
      'sci.circuit.title': 'Ellära & Ohms Lag-Labb: Serie, Parallell & Effekt',
      'sci.circuit.short': 'Ellära & Ohms Lag-Labb',
      'sci.circuit.badge': 'ELLÄRA & KRETSAR',
      'sci.circuit.hook': 'Koppla riktiga serie- & parallellkretsar med elektroner, 2,0 V lysdiod, 0,5 A säkring och P = U·I värmeutveckling!',
      'sci.circuit.goal': 'Driv 20 mA LED säkert från 9 V batteri: R_ekv = (9 - 2) / 0,02 = 350 Ω',
      'sci.circuit.series': 'Seriekoppling (R₁ + R₂)',
      'sci.circuit.parallel': 'Parallell (R₁ ∥ R₂)',
      'sci.circuit.single': 'Enkel R₁ (LED-bänk)',
      'sci.circuit.led_on': '💡 LED 2,0V: PÅ',
      'sci.circuit.led_off': '💡 LED 2,0V: AV',
      'sci.circuit.fuse_on': '🛡️ Säkring 0,5A: PÅ',
      'sci.circuit.fuse_off': '🛡️ Säkring: AV',
      'sci.circuit.replace_fuse': '⚡ Byt trasig säkring',
      'sci.circuit.electrons': 'e⁻ Elektronflöde (- → +)',
      'sci.circuit.conv': '⚡ Strömriktning (+ → -)',
      'sci.circuit.voltage': 'Batterispänning (U / V)',
      'sci.circuit.r1': 'Motstånd R₁ (Ω)',
      'sci.circuit.r2': 'Motstånd R₂ (Ω)',
      'sci.circuit.win': 'Lysdioden lyser säkert på {ma} mA från 9 V (R_ekv = {req} Ω, P = {pw} W)!',
      'sci.circuit.hint': 'Utmaning: Sätt U = 9,0 V, LED PÅ (2,0 V spänningsfall), Säkring PÅ och välj R_ekv = 350 Ω (t.ex. Enkel R₁=350 Ω, Serie 200+150 Ω eller Parallell 700∥700 Ω)!',

      // Lab 4: Acid-Base pH & Optics
      'sci.chemopt.title': 'Kemi pH-Titrering & Vågoptik-Labb (Snells Lag)',
      'sci.chemopt.short': 'Kemi pH & Optik-Labb',
      'sci.chemopt.badge': 'KEMI + OPTIK',
      'sci.chemopt.hook': 'Titrera 0,1 M saltsyra med 0,1 M NaOH till exakt pH 7,0 och rikta laser genom glas & diamant för totalreflektion!',
      'sci.chemopt.goal': 'Titrera 25 mL 0,1 M HCl till exakt neutralt pH 7,0 ± 0,1',
      'sci.chemopt.mode_ph': '🧪 Läge A: pH-Titrering',
      'sci.chemopt.mode_opt': '🔦 Läge B: Snells Lag & Optik',
      'sci.chemopt.add_naoh_5': '+5 mL NaOH (Bas)',
      'sci.chemopt.add_naoh_1': '+1 mL NaOH',
      'sci.chemopt.add_naoh_05': '+0,5 mL Droppe',
      'sci.chemopt.add_hcl_1': '+1 mL HCl (Syra)',
      'sci.chemopt.add_hcl_5': '+5 mL HCl',
      'sci.chemopt.reset_beaker': '↺ Ny 25 mL HCl',
      'sci.chemopt.swap_media': '🔁 Byt n₁ ↔ n₂ (Fiberoptik)',
      'sci.chemopt.angle': 'Infallsvinkel θ₁',
      'sci.chemopt.wavelength': 'Laservåglängd λ₀',
      'sci.chemopt.med_air': 'Luft (1,00)',
      'sci.chemopt.med_water': 'Vatten (1,33)',
      'sci.chemopt.med_glass': 'Glas (1,52)',
      'sci.chemopt.med_diamond': 'Diamant (2,42)',
      'sci.chemopt.step_ph': 'Neutralisera HCl-bägaren till pH 7,0 ± 0,1',
      'sci.chemopt.step_tir': 'Bonus: Skapa totalreflektion (θ₁ > θc)',
      'sci.chemopt.win': 'Exakt ekvivalenspunkt uppnådd! pH = {ph} (H⁺ + OH⁻ → H₂O)!',
      'sci.chemopt.hint_ph': 'Börja med 25,0 mL 0,10 M HCl (pH 1,00). Tillsätt exakt 25,0 mL 0,10 M NaOH så [H⁺] = [OH⁻] = 10⁻⁷ M → pH 7,00!',
      'sci.chemopt.hint_opt': 'Dra lasern eller reglaget θ₁. Lägg Glas/Diamant överst (n₁ > n₂) och passera gränsvinkeln θc = arcsin(n₂/n₁) för fiberoptisk totalreflektion!',
    },
  };

  function tr(key, vars) {
    const lang = currentLang();
    const localPack = SCI_DICT[lang] || SCI_DICT.en;
    let out = Object.prototype.hasOwnProperty.call(localPack, key)
      ? localPack[key]
      : (Object.prototype.hasOwnProperty.call(SCI_DICT.en, key) ? SCI_DICT.en[key] : key);
    if (typeof window !== 'undefined' && window.TranaI18n && typeof window.TranaI18n.t === 'function') {
      out = window.TranaI18n.t(key, out, vars);
    } else if (vars && typeof vars === 'object') {
      out = String(out).replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (
        Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m
      ));
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // Pure Scientific Data & Exact Physical / Chemical Math Engines
  // (Exported on window.TranaScienceLabs.chemistry & .physics for verification!)
  // --------------------------------------------------------------------------
  const ELEMENTS_18 = [
    { z: 1,  sym: 'H',  en: 'Hydrogen',   sv: 'Väte',       nStd: 0,  group: 1,  period: 1, eneg: 2.20, cat: 'nonmetal' },
    { z: 2,  sym: 'He', en: 'Helium',     sv: 'Helium',     nStd: 2,  group: 18, period: 1, eneg: null, cat: 'noble' },
    { z: 3,  sym: 'Li', en: 'Lithium',    sv: 'Litium',     nStd: 4,  group: 1,  period: 2, eneg: 0.98, cat: 'alkali' },
    { z: 4,  sym: 'Be', en: 'Beryllium',  sv: 'Beryllium',  nStd: 5,  group: 2,  period: 2, eneg: 1.57, cat: 'alkaline' },
    { z: 5,  sym: 'B',  en: 'Boron',      sv: 'Bor',        nStd: 6,  group: 13, period: 2, eneg: 2.04, cat: 'metalloid' },
    { z: 6,  sym: 'C',  en: 'Carbon',     sv: 'Kol',        nStd: 6,  group: 14, period: 2, eneg: 2.55, cat: 'nonmetal' },
    { z: 7,  sym: 'N',  en: 'Nitrogen',   sv: 'Kväve',      nStd: 7,  group: 15, period: 2, eneg: 3.04, cat: 'nonmetal' },
    { z: 8,  sym: 'O',  en: 'Oxygen',     sv: 'Syre',       nStd: 8,  group: 16, period: 2, eneg: 3.44, cat: 'nonmetal' },
    { z: 9,  sym: 'F',  en: 'Fluorine',   sv: 'Fluor',      nStd: 10, group: 17, period: 2, eneg: 3.98, cat: 'halogen' },
    { z: 10, sym: 'Ne', en: 'Neon',       sv: 'Neon',       nStd: 10, group: 18, period: 2, eneg: null, cat: 'noble' },
    { z: 11, sym: 'Na', en: 'Sodium',     sv: 'Natrium',    nStd: 12, group: 1,  period: 3, eneg: 0.93, cat: 'alkali' },
    { z: 12, sym: 'Mg', en: 'Magnesium',  sv: 'Magnesium',  nStd: 12, group: 2,  period: 3, eneg: 1.31, cat: 'alkaline' },
    { z: 13, sym: 'Al', en: 'Aluminum',   sv: 'Aluminium',  nStd: 14, group: 13, period: 3, eneg: 1.61, cat: 'metal' },
    { z: 14, sym: 'Si', en: 'Silicon',    sv: 'Kisel',      nStd: 14, group: 14, period: 3, eneg: 1.90, cat: 'metalloid' },
    { z: 15, sym: 'P',  en: 'Phosphorus', sv: 'Fosfor',     nStd: 16, group: 15, period: 3, eneg: 2.19, cat: 'nonmetal' },
    { z: 16, sym: 'S',  en: 'Sulfur',     sv: 'Svavel',     nStd: 16, group: 16, period: 3, eneg: 2.58, cat: 'nonmetal' },
    { z: 17, sym: 'Cl', en: 'Chlorine',   sv: 'Klor',       nStd: 18, group: 17, period: 3, eneg: 3.16, cat: 'halogen' },
    { z: 18, sym: 'Ar', en: 'Argon',      sv: 'Argon',      nStd: 22, group: 18, period: 3, eneg: null, cat: 'noble' },
  ];

  function computeShells(electrons) {
    const e = clamp(Math.round(electrons), 0, 18);
    const k = Math.min(2, e);
    const l = Math.min(8, Math.max(0, e - 2));
    const m = Math.min(8, Math.max(0, e - 10));
    const arr = [];
    if (k > 0) arr.push(k);
    if (l > 0) arr.push(l);
    if (m > 0) arr.push(m);
    if (!arr.length) arr.push(0);
    const valence = arr[arr.length - 1];
    const outerCap = arr.length === 1 ? 2 : 8;
    return { k, l, m, shells: arr, valence, outerCap, fullOctet: e > 0 && valence === outerCap };
  }

  function analyzeAtom(protons, neutrons, electrons) {
    const p = clamp(Math.round(protons), 1, 18);
    const n = clamp(Math.round(neutrons), 0, 24);
    const e = clamp(Math.round(electrons), 0, 18);
    const el = ELEMENTS_18[p - 1];
    const massNumber = p + n;
    const charge = p - e;
    const shellInfo = computeShells(e);
    const stable = Math.abs(n - el.nStd) <= (p === 1 ? 1 : (p === 17 ? 2 : 1));
    return {
      element: el,
      z: p,
      n,
      e,
      massNumber,
      charge,
      stable,
      ...shellInfo,
      isNeutralCarbon12: p === 6 && n === 6 && e === 6,
    };
  }

  function checkCombustionBalance(a, b, c) {
    const leftH = 2 * a;
    const leftO = 2 * b;
    const rightH = 2 * c;
    const rightO = c;
    const balanced = a > 0 && b > 0 && c > 0 && leftH === rightH && leftO === rightO;
    const smallest = a === 2 && b === 1 && c === 2;
    const deltaH_kJ = balanced ? -286 * c : 0; // -572 kJ for 2H2 + O2 -> 2H2O
    return { leftH, leftO, rightH, rightO, balanced, smallest, deltaH_kJ };
  }

  function computeInclineForces({ mass, angleDeg, mu, gravity, appliedForce, velocity }) {
    const rad = (angleDeg * Math.PI) / 180;
    const Fg = mass * gravity;
    const FgParallel = Fg * Math.sin(rad);
    const FN = Fg * Math.cos(rad);
    const FfMax = mu * FN;
    // Positive direction = down the ramp; appliedForce pulls UP the ramp (opposing slide)
    const Fdrive = FgParallel - appliedForce;
    let Ff = 0;
    let staticLocked = false;
    if (Math.abs(velocity) < 0.02 && Math.abs(Fdrive) <= FfMax) {
      Ff = -Fdrive;
      staticLocked = true;
    } else {
      const dir = Math.abs(velocity) >= 0.02 ? Math.sign(velocity) : Math.sign(Fdrive);
      Ff = -dir * FfMax;
    }
    const Fnet = staticLocked ? 0 : (Fdrive + Ff);
    const accel = Fnet / mass;
    return { rad, Fg, FgParallel, FN, FfMax, Ff, Fdrive, Fnet, accel, staticLocked };
  }

  function solveCircuit({ voltage, topology, r1, r2, ledOn, fuseOn, fuseBlown }) {
    const vLedNominal = ledOn ? 2.0 : 0;
    const r1Safe = Math.max(1, r1);
    const r2Safe = Math.max(1, r2);
    let rEq = r1Safe;
    if (topology === 'series') rEq = r1Safe + r2Safe;
    else if (topology === 'parallel') rEq = (r1Safe * r2Safe) / (r1Safe + r2Safe);

    const conducts = !ledOn || voltage > vLedNominal;
    const vRes = conducts ? Math.max(0, voltage - vLedNominal) : 0;
    const iRaw = conducts ? (vRes / rEq) : 0;
    const tripped = fuseOn && (fuseBlown || iRaw > 0.5);
    const iTotal = tripped ? 0 : iRaw;
    const vLedActual = (!tripped && ledOn && conducts) ? vLedNominal : 0;

    let i1 = 0, i2 = 0, v1 = 0, v2 = 0;
    if (!tripped && conducts) {
      if (topology === 'single') {
        i1 = iTotal; i2 = 0; v1 = vRes; v2 = 0;
      } else if (topology === 'series') {
        i1 = iTotal; i2 = iTotal; v1 = iTotal * r1Safe; v2 = iTotal * r2Safe;
      } else {
        v1 = vRes; v2 = vRes; i1 = vRes / r1Safe; i2 = vRes / r2Safe;
      }
    }

    const p1 = v1 * i1;
    const p2 = v2 * i2;
    const pLed = vLedActual * iTotal;
    const pTotal = tripped ? 0 : (voltage * iTotal);
    const iMilli = iTotal * 1000;
    const ledState = !ledOn ? 'off' : tripped ? 'off' : !conducts ? 'below_vf' : iMilli > 35 ? 'overcurrent' : iMilli >= 15 && iMilli <= 25 ? 'optimal' : 'dim';
    const challengeSolved = !tripped && ledOn && fuseOn && Math.abs(voltage - 9.0) <= 0.11 && iMilli >= 19.0 && iMilli <= 21.0;

    return {
      rEq, conducts, vRes, iRaw, iTotal, iMilli, tripped,
      i1, i2, v1, v2, vLedActual, p1, p2, pLed, pTotal, ledState, challengeSolved,
    };
  }

  function computeTitrationPH(vAcidMl, vBaseMl, molarity = 0.1) {
    const vTot = Math.max(0.1, vAcidMl + vBaseMl);
    const nH = molarity * vAcidMl; // mmol
    const nOH = molarity * vBaseMl; // mmol
    const excessConc = (nH - nOH) / vTot; // mol/L (since mmol / mL = mol / L)
    const Kw = 1e-14;
    // Exact quadratic: [H+]^2 - excessConc * [H+] - Kw = 0
    const concH = 0.5 * (excessConc + Math.sqrt(excessConc * excessConc + 4 * Kw));
    const concOH = Kw / Math.max(1e-16, concH);
    const pH = clamp(-Math.log10(Math.max(1e-15, concH)), 0, 14);
    const neutral = Math.abs(pH - 7.0) <= 0.1;
    return { vTot, nH, nOH, concH, concOH, pH, neutral };
  }

  function solveSnell(n1, n2, theta1Deg, wavelengthNm) {
    const t1Rad = (theta1Deg * Math.PI) / 180;
    const sinT2 = (n1 / n2) * Math.sin(t1Rad);
    const tir = sinT2 > 1.0 - 1e-9;
    const theta2Deg = tir ? null : (Math.asin(clamp(sinT2, -1, 1)) * 180) / Math.PI;
    const criticalDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
    const c = 2.99792458e8;
    const v1 = c / n1;
    const v2 = c / n2;
    const lambda1 = wavelengthNm / n1;
    const lambda2 = wavelengthNm / n2;
    return { theta1Deg, theta2Deg, criticalDeg, tir, v1, v2, lambda1, lambda2 };
  }

  function wavelengthToRgb(nm) {
    const w = clamp(nm, 380, 740);
    let r = 0, g = 0, b = 0;
    if (w < 440) { r = -(w - 440) / 60; g = 0; b = 1; }
    else if (w < 490) { r = 0; g = (w - 440) / 50; b = 1; }
    else if (w < 510) { r = 0; g = 1; b = -(w - 510) / 20; }
    else if (w < 580) { r = (w - 510) / 70; g = 1; b = 0; }
    else if (w < 645) { r = 1; g = -(w - 645) / 65; b = 0; }
    else { r = 1; g = 0; b = 0; }
    return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
  }

  function phToIndicatorColor(pH) {
    // Universal Indicator authentic stops: 0 crimson -> 3 orange -> 5 yellow -> 7 green -> 9 teal -> 11 blue -> 14 violet
    const stops = [
      [0,  220, 38,  38],
      [2,  239, 68,  68],
      [4,  249, 115, 22],
      [5.5,234, 179, 8],
      [7,  34,  197, 94],
      [8.5,20,  184, 166],
      [10, 59,  130, 246],
      [12, 99,  102, 241],
      [14, 147, 51,  234],
    ];
    const x = clamp(pH, 0, 14);
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (x >= a[0] && x <= b[0]) {
        const f = (x - a[0]) / (b[0] - a[0] || 1);
        return `rgb(${Math.round(lerp(a[1], b[1], f))}, ${Math.round(lerp(a[2], b[2], f))}, ${Math.round(lerp(a[3], b[3], f))})`;
      }
    }
    return 'rgb(34, 197, 94)';
  }

  // --------------------------------------------------------------------------
  // Subtle Synthesized Science Lab Audio (Respects TranaLabs.isMuted())
  // --------------------------------------------------------------------------
  let sciAudioCtx = null;
  let localMuted = false;

  function isMuted() {
    if (typeof window !== 'undefined' && window.TranaLabs && typeof window.TranaLabs.isMuted === 'function') {
      return Boolean(window.TranaLabs.isMuted());
    }
    return localMuted;
  }

  function setMuted(val) {
    localMuted = Boolean(val);
    if (typeof window !== 'undefined' && window.TranaLabs && typeof window.TranaLabs.setMuted === 'function') {
      return window.TranaLabs.setMuted(localMuted);
    }
    return localMuted;
  }

  function playBeep(f0, f1, dur = 0.08, type = 'triangle', peak = 0.09, delay = 0) {
    if (isMuted() || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sciAudioCtx) sciAudioCtx = new AC();
      if (sciAudioCtx.state === 'suspended') sciAudioCtx.resume().catch(() => {});
      const t0 = sciAudioCtx.currentTime + delay;
      const osc = sciAudioCtx.createOscillator();
      const g = sciAudioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, f0), t0);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(sciAudioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  const SFX = {
    click() { playBeep(440, 560, 0.055, 'triangle', 0.08); },
    drop() { playBeep(680, 390, 0.075, 'sine', 0.09); },
    zap() { playBeep(820, 140, 0.2, 'sawtooth', 0.12); },
    bond() {
      playBeep(392, 523.25, 0.1, 'triangle', 0.1, 0);
      playBeep(523.25, 783.99, 0.14, 'sine', 0.1, 0.07);
    },
    win() {
      playBeep(523.25, 523.25, 0.12, 'triangle', 0.11, 0);
      playBeep(659.25, 659.25, 0.12, 'triangle', 0.11, 0.09);
      playBeep(783.99, 783.99, 0.14, 'triangle', 0.12, 0.18);
      playBeep(1046.5, 1046.5, 0.28, 'triangle', 0.13, 0.27);
    },
  };

  // --------------------------------------------------------------------------
  // Lab Metadata & Science Cinema Catalog (Episodes 17 & 18)
  // --------------------------------------------------------------------------
  const SCIENCE_LABS_BASE = [
    {
      id: 'atom-chemistry-lab',
      titleKey: 'sci.atom.title',
      shortKey: 'sci.atom.short',
      hookKey: 'sci.atom.hook',
      badgeKey: 'sci.atom.badge',
      goalKey: 'sci.atom.goal',
      topic: 'Chemistry & Atoms',
      xp: 130,
      accent: 'cobalt',
      difficulty: 'Chemistry',
      durationLabel: '5 min lab',
      kindlyPrompt: 'Explain how protons define an element, why electron shells fill 2, 8, 8 (the octet rule), the difference between ionic NaCl and covalent H₂O bonds, and why 2H₂ + O₂ → 2H₂O releases 572 kJ.',
      foremanPrompt: 'Build an interactive periodic table and chemical reaction stoichiometry simulator in Pure Blood on ce://',
      relatedCinema: '17',
    },
    {
      id: 'newton-energy-lab',
      titleKey: 'sci.newton.title',
      shortKey: 'sci.newton.short',
      hookKey: 'sci.newton.hook',
      badgeKey: 'sci.newton.badge',
      goalKey: 'sci.newton.goal',
      topic: 'Physics & Mechanics',
      xp: 130,
      accent: 'live',
      difficulty: 'Physics',
      durationLabel: '5 min lab',
      kindlyPrompt: "Walk me through Newton's second law F = ma on an inclined plane (Fg, FN, Ff = μFN) and prove why v = √(2gh) does not depend on mass when friction is zero.",
      foremanPrompt: 'Build a real-time classical mechanics & energy conservation physics bench on ce://',
      relatedCinema: '18',
    },
    {
      id: 'circuit-ohm-lab',
      titleKey: 'sci.circuit.title',
      shortKey: 'sci.circuit.short',
      hookKey: 'sci.circuit.hook',
      badgeKey: 'sci.circuit.badge',
      goalKey: 'sci.circuit.goal',
      topic: 'Electricity & Circuits',
      xp: 130,
      accent: 'amber',
      difficulty: 'Electronics',
      durationLabel: '4 min lab',
      kindlyPrompt: "Explain Ohm's Law (V = IR), series vs parallel equivalent resistance, power P = VI, and how to calculate the exact current-limiting resistor for a 2.0 V, 20 mA LED on a 9 V battery.",
      foremanPrompt: 'Build a real SPICE-inspired DC circuit and oscilloscope lab in Pure Blood on ce://',
      relatedCinema: '18',
    },
    {
      id: 'acid-base-optics-lab',
      titleKey: 'sci.chemopt.title',
      shortKey: 'sci.chemopt.short',
      hookKey: 'sci.chemopt.hook',
      badgeKey: 'sci.chemopt.badge',
      goalKey: 'sci.chemopt.goal',
      topic: 'Chemistry & Optics',
      xp: 135,
      accent: 'violet',
      difficulty: 'Chem + Physics',
      durationLabel: '5 min lab',
      kindlyPrompt: "Explain logarithmic pH = -log10[H+] during an HCl + NaOH titration equivalence point AND how Snell's Law causes Total Internal Reflection inside fiber-optic cables.",
      foremanPrompt: 'Build a combined chemistry titration and ray-optics simulator on ce://',
      relatedCinema: '17',
    },
  ];

  const SCIENCE_CINEMA_CATALOG = [
    {
      code: '17',
      media_id: 'cinema-17',
      title: 'Real Chemistry: How Atoms, Electron Shells & Chemical Bonds Build Everything',
      title_sv: 'Riktig Kemi: Hur Atomer, Elektronskal & Bindningar Bygger Allt',
      hook: 'From protons in the nucleus to 2-8-8 valence shells, NaCl ionic crystals, polar H₂O, and balanced 2H₂ + O₂ → 2H₂O combustion (ΔH = -572 kJ).',
      hook_sv: 'Från protoner i kärnan till elektronskalen 2-8-8, jonbindning i NaCl, polärt vatten H₂O och balanserad reaktion 2H₂ + O₂ → 2H₂O (ΔH = -572 kJ).',
      description: 'Interactive 3D science cinema episode 17 — genuine middle/high-school chemistry with real atomic numbers, electron shells, ionic vs covalent bonds, and exothermic stoichiometry.',
      description_sv: 'Interaktiv 3D-vetenskapsbio avsnitt 17 — riktig kemi med atomnummer, oktettregeln, jonbindning mot kovalent bindning och exoterm reaktionsenergi.',
      duration_s: 185,
      xp: 130,
      sv_dub_available: true,
      src: './cinema/17/Live.html',
      poster: './cinema/17/17.jpg',
      chapters: [
        { start_s: 0, title: '1. Protons & The Periodic Table' },
        { start_s: 41, title: '2. The Octet Rule & Valence Electrons' },
        { start_s: 86, title: '3. Ionic vs Covalent Bonds (NaCl & H₂O)' },
        { start_s: 132, title: '4. Balancing Reactions & Energy (ΔH)' },
      ],
    },
    {
      code: '18',
      media_id: 'cinema-18',
      title: "Real Physics: Newton's Laws, Energy Conservation & Electricity",
      title_sv: 'Riktig Fysik: Newtons Lagar, Energiprincipen & Elektricitet',
      hook: 'Master inertia & F = ma, Newton gravity F = Gm₁m₂/r², energy conservation Ek ↔ Ep, and Ohm’s Law V = IR & P = VI with live 3D visual proofs.',
      hook_sv: 'Bemästra tröghet & F = ma, gravitation F = Gm₁m₂/r², energiprincipen Ek ↔ Ep samt Ohms lag U = R·I & P = U·I i interaktiv 3D.',
      description: 'Interactive 3D science cinema episode 18 — genuine middle/high-school physics covering mechanics, orbital gravity, energy conservation, and DC electrical circuits.',
      description_sv: 'Interaktiv 3D-vetenskapsbio avsnitt 18 — riktig fysik om mekanik, gravitationsbanor, energiprincipen och elektriska kretsar.',
      duration_s: 197,
      xp: 130,
      sv_dub_available: true,
      src: './cinema/18/Live.html',
      poster: './cinema/18/18.jpg',
      chapters: [
        { start_s: 0, title: '1. Inertia & F = ma' },
        { start_s: 51, title: '2. Gravity & Orbits (F = Gm₁m₂/r²)' },
        { start_s: 97, title: '3. Conservation of Energy (Ek ↔ Ep)' },
        { start_s: 142, title: "4. Electricity & Ohm's Law (V = IR, P = VI)" },
      ],
    },
  ];

  function localizedLabMeta(base) {
    return {
      ...base,
      title: tr(base.titleKey),
      shortTitle: tr(base.shortKey),
      subtitle: tr(base.hookKey),
      badge: tr(base.badgeKey),
      winGoal: tr(base.goalKey),
    };
  }

  function localizedCinema(ep) {
    const sv = currentLang() === 'sv';
    return {
      ...ep,
      title: sv ? ep.title_sv : ep.title,
      hook: sv ? ep.hook_sv : ep.hook,
      description: sv ? ep.description_sv : ep.description,
    };
  }

  // --------------------------------------------------------------------------
  // Shared HiDPI Canvas Science Runtime Shell
  // --------------------------------------------------------------------------
  function createScienceRuntime(containerEl, baseMeta, callbacks) {
    const cleanups = [];
    const meta = localizedLabMeta(baseMeta);

    containerEl.innerHTML = `
      <div class="tlab-shell tlab-science-shell" data-lab-id="${esc(meta.id)}" tabindex="0">
        <div class="tlab-head">
          <div class="tlab-title-group">
            <div class="tlab-eyebrow-row">
              <span class="tlab-badge tlab-badge-cobalt" data-role="badge-pill">${esc(meta.badge)}</span>
              <span class="tlab-badge tlab-badge-live">+${meta.xp} XP</span>
              <span class="tlab-badge tlab-badge-muted" data-role="fps-pill">60 FPS</span>
            </div>
            <h3 class="tlab-title" data-role="title-el">${esc(meta.title)}</h3>
          </div>
          <div class="tlab-head-actions">
            <button type="button" class="tlab-icon-btn" data-role="mute-btn">${isMuted() ? '🔇 ' + esc(tr('sci.sfx_muted')) : '🔊 ' + esc(tr('sci.sfx_on'))}</button>
            <button type="button" class="tlab-icon-btn" data-role="reset-btn">↺ ${esc(tr('sci.reset'))}</button>
            <button type="button" class="tlab-icon-btn tlab-btn-kindly" data-role="kindly-btn">✨ ${esc(tr('sci.ask_kindly'))}</button>
          </div>
        </div>
        <div class="tlab-win-banner" data-role="win-banner">
          <div class="tlab-win-text">
            <span class="tlab-xp-chip" data-role="win-xp">+${meta.xp} XP</span>
            <span data-role="win-msg">${esc(tr('sci.complete'))}</span>
          </div>
          <span class="tlab-badge tlab-badge-live" data-role="mastered-pill">${esc(tr('sci.mastered'))}</span>
        </div>
        <div class="slab-formula-bar" data-role="formula-bar"></div>
        <div class="slab-checklist" data-role="checklist-bar"></div>
        <div class="tlab-stage" data-role="stage">
          <canvas class="tlab-canvas" data-role="canvas"></canvas>
          <div class="tlab-stage-hud">
            <div class="tlab-hud-box" data-role="hud-left"></div>
            <div class="tlab-hud-mission" data-role="hud-mission">${esc(meta.winGoal)}</div>
          </div>
          <div class="tlab-pause-chip" data-role="pause-chip" hidden>${esc(tr('sci.paused'))}</div>
        </div>
        <div class="slab-controls-wrap" data-role="controls"></div>
      </div>
    `;

    const shell = containerEl.querySelector('.tlab-shell');
    const stage = shell.querySelector('[data-role="stage"]');
    const canvas = shell.querySelector('[data-role="canvas"]');
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    const badgePill = shell.querySelector('[data-role="badge-pill"]');
    const titleEl = shell.querySelector('[data-role="title-el"]');
    const masteredPill = shell.querySelector('[data-role="mastered-pill"]');
    const formulaBar = shell.querySelector('[data-role="formula-bar"]');
    const checklistBar = shell.querySelector('[data-role="checklist-bar"]');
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

    let width = 720;
    let height = 380;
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
    let onResetCb = null;
    let onLangChangeCb = null;

    // Lightweight celebratory particle sparks inside canvas
    const sparks = [];
    function celebrateSparks() {
      const colors = ['#38bdf8', '#34d399', '#f5a524', '#a78bfa', '#fde047'];
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const spd = 70 + Math.random() * 190;
        sparks.push({
          x: width * 0.5,
          y: height * 0.42,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          life: 1.0 + Math.random() * 0.6,
          maxLife: 1.6,
          color: colors[i % colors.length],
          r: 3 + Math.random() * 3,
        });
      }
    }

    function refreshShellStrings() {
      const m = localizedLabMeta(baseMeta);
      badgePill.textContent = m.badge;
      titleEl.textContent = m.title;
      muteBtn.textContent = isMuted() ? `🔇 ${tr('sci.sfx_muted')}` : `🔊 ${tr('sci.sfx_on')}`;
      resetBtn.textContent = `↺ ${tr('sci.reset')}`;
      kindlyBtn.textContent = `✨ ${tr('sci.ask_kindly')}`;
      masteredPill.textContent = tr('sci.mastered');
      pauseChip.textContent = tr('sci.paused');
      if (!solved) hudMission.textContent = m.winGoal;
      safeCall(onLangChangeCb, currentLang());
    }

    const langHandler = () => refreshShellStrings();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('trana:langchange', langHandler);
      cleanups.push(() => window.removeEventListener('trana:langchange', langHandler));
    }

    muteBtn.addEventListener('click', () => {
      const next = !isMuted();
      setMuted(next);
      muteBtn.textContent = next ? `🔇 ${tr('sci.sfx_muted')}` : `🔊 ${tr('sci.sfx_on')}`;
      if (!next) SFX.click();
    });

    kindlyBtn.addEventListener('click', () => {
      SFX.click();
      const m = localizedLabMeta(baseMeta);
      const payload = { labId: m.id, topic: m.topic, title: m.title, question: m.kindlyPrompt };
      if (typeof callbacks.onAskKindly === 'function') {
        if (callbacks.onAskKindly.length >= 2) safeCall(callbacks.onAskKindly, m.topic, m.kindlyPrompt, payload);
        else safeCall(callbacks.onAskKindly, payload);
      }
    });

    resetBtn.addEventListener('click', () => {
      SFX.click();
      safeCall(onResetCb);
    });

    function resize() {
      const rect = stage.getBoundingClientRect ? stage.getBoundingClientRect() : { width: 720, height: 380 };
      const nextW = Math.max(280, Math.round(rect.width || 720));
      const nextH = Math.max(260, Math.round(rect.height || 380));
      dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      if (canvas.width !== Math.round(nextW * dpr) || canvas.height !== Math.round(nextH * dpr)) {
        width = nextW;
        height = nextH;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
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
        fpsPill.textContent = tr('sci.idle');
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
        fpsPill.textContent = `${Math.min(120, Math.round(fpsFrames / fpsAcc))} FPS`;
        fpsAcc = 0;
        fpsFrames = 0;
      }

      if (ctx) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (onFrameCb) onFrameCb(ctx, width, height, dt, ts / 1000);
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          sp.vy += 260 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0] && entries[0].isIntersecting);
          if (visible) kickLoop();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      io.observe(shell);
      cleanups.push(() => io.disconnect());
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onVis = () => { if (document.hidden) stopLoop(); else kickLoop(); };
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
      celebrateSparks();
      SFX.win();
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

    function unmount() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      while (cleanups.length) safeCall(cleanups.pop());
      if (sciMountedHandles.get(containerEl) === handle) sciMountedHandles.delete(containerEl);
    }

    const handle = {
      labId: baseMeta.id,
      unmount,
      pause() { manualPaused = true; stopLoop(); },
      resume() { manualPaused = false; kickLoop(); },
      reset() { safeCall(onResetCb); },
      isSolved() { return solved; },
      refreshLang: refreshShellStrings,
      stepFrame(dt = 0.016) {
        if (ctx && onFrameCb) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          onFrameCb(ctx, width, height, dt, dt);
          ctx.restore();
        }
      },
    };

    return {
      shell, stage, canvas, ctx, formulaBar, checklistBar, controlsEl, handle,
      get width() { return width; },
      get height() { return height; },
      get solved() { return solved; },
      setHudLeft(text) { hudLeft.textContent = text; },
      setMission(text) { if (!solved) hudMission.textContent = text; },
      markSolved,
      celebrateSparks,
      getCanvasPoint,
      addCleanup(fn) { cleanups.push(fn); },
      onFrame(fn) { onFrameCb = fn; },
      onReset(fn) { onResetCb = fn; },
      onLangChange(fn) { onLangChangeCb = fn; },
      start() { kickLoop(); },
    };
  }

  // Helper to draw crisp vector arrows with arrowhead & label
  function drawVector(ctx, x1, y1, x2, y2, color, label, lineWidth = 3) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    const head = Math.min(13, Math.max(7, len * 0.28));

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * head * 0.65, y2 - Math.sin(ang) * head * 0.65);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '700 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const lx = x2 + Math.cos(ang) * 10;
      const ly = y2 + Math.sin(ang) * 10;
      ctx.textAlign = Math.cos(ang) < -0.25 ? 'right' : (Math.cos(ang) > 0.25 ? 'left' : 'center');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#06090e';
      ctx.fillText(label, lx + 1, ly + 1);
      ctx.fillStyle = color;
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  // ==========================================================================
  // SCIENCE LAB 1: atom-chemistry-lab
  // Real Periodic Table (H..Ar), Bohr Shells (2,8,8), Molecules & Combustion
  // ==========================================================================
  function initAtomChemistryLab(rt) {
    let mode = 'atom'; // 'atom' | 'molecule'
    let protons = 1;
    let neutrons = 0;
    let electrons = 1;

    let activeMol = 'H2O'; // 'H2O' | 'CO2' | 'NaCl' | 'CH4'
    let naclTransferred = false;
    let naclTransferAnim = 0; // 0 -> 1
    let coefA = 1; // a H2
    let coefB = 1; // b O2
    let coefC = 1; // c H2O
    let reactionPulse = 0;

    // Real Mastery Checkpoints
    let builtCarbon12 = false;
    let synthesizedMolecule = false;
    let balancedCombustion = false;

    function checkMastery() {
      const atom = analyzeAtom(protons, neutrons, electrons);
      if (atom.isNeutralCarbon12 && !builtCarbon12) {
        builtCarbon12 = true;
        SFX.bond();
        rt.celebrateSparks();
      }
      if (mode === 'molecule' && (activeMol === 'H2O' || (activeMol === 'NaCl' && naclTransferred))) {
        if (!synthesizedMolecule) {
          synthesizedMolecule = true;
          SFX.bond();
        }
      }
      const bal = checkCombustionBalance(coefA, coefB, coefC);
      if (bal.smallest && !balancedCombustion) {
        balancedCombustion = true;
        reactionPulse = 1.0;
        SFX.bond();
        rt.celebrateSparks();
      }
      if (builtCarbon12 && synthesizedMolecule && balancedCombustion) {
        rt.markSolved(130, tr('sci.atom.win'));
      }
    }

    function updateBars() {
      const sv = currentLang() === 'sv';
      const atom = analyzeAtom(protons, neutrons, electrons);
      const elName = sv ? atom.element.sv : atom.element.en;
      const chargeStr = atom.charge === 0 ? '0' : (atom.charge > 0 ? `+${atom.charge}` : `${atom.charge}`);
      const bal = checkCombustionBalance(coefA, coefB, coefC);

      if (mode === 'atom') {
        rt.formulaBar.innerHTML = `
          <span class="slab-eq-chip cyan">${atom.massNumber}/${atom.z} ${esc(atom.element.sym)}<sup>${esc(chargeStr)}</sup> · ${esc(elName)}</span>
          <span class="slab-eq-chip amber">Z = ${atom.z} · A = p+n = ${atom.massNumber}</span>
          <span class="slab-eq-chip emerald">${sv ? 'Skal' : 'Shells'}: (${atom.shells.join(', ')}) · ${sv ? 'Valens' : 'Valence'} = ${atom.valence}</span>
          <span class="slab-eq-chip ${atom.charge === 0 ? 'emerald' : 'violet'}">${atom.charge === 0 ? esc(tr('sci.atom.neutral')) : (atom.charge > 0 ? esc(tr('sci.atom.cation')) : esc(tr('sci.atom.anion')))}</span>
        `;
      } else {
        const molEq = activeMol === 'H2O'
          ? 'H₂O · ΔEN = 1.24 (Polar Covalent, 104.5°)'
          : activeMol === 'CO2'
          ? 'O=C=O · Double Covalent (Linear 180°)'
          : activeMol === 'NaCl'
          ? (naclTransferred ? 'Na⁺ (2,8) + Cl⁻ (2,8,8) → NaCl Ionic Crystal (ΔEN = 2.23)' : 'Na (2,8,1) + Cl (2,8,7) → Tap Transfer e⁻!')
          : 'CH₄ · 4 Single Covalent Bonds (Tetrahedral 109.5°)';
        rt.formulaBar.innerHTML = `
          <span class="slab-eq-chip cyan">${esc(molEq)}</span>
          <span class="slab-eq-chip ${bal.balanced ? 'emerald' : 'coral'}">${coefA}H₂ + ${coefB}O₂ → ${coefC}H₂O · L(H:${bal.leftH}, O:${bal.leftO}) vs R(H:${bal.rightH}, O:${bal.rightO})</span>
          ${bal.balanced ? `<span class="slab-eq-chip amber">ΔH = ${bal.deltaH_kJ} kJ</span>` : ''}
        `;
      }

      rt.checklistBar.innerHTML = `
        <span class="slab-step-pill ${builtCarbon12 ? 'done' : 'active'}">${builtCarbon12 ? '✓' : '1.'} ${esc(tr('sci.atom.step_c12'))}</span>
        <span class="slab-step-pill ${synthesizedMolecule ? 'done' : (builtCarbon12 ? 'active' : '')}">${synthesizedMolecule ? '✓' : '2.'} ${esc(tr('sci.atom.step_bond'))}</span>
        <span class="slab-step-pill ${balancedCombustion ? 'done' : (synthesizedMolecule ? 'active' : '')}">${balancedCombustion ? '✓' : '3.'} ${esc(tr('sci.atom.step_bal'))}</span>
      `;
    }

    function renderControls() {
      const sv = currentLang() === 'sv';
      const atom = analyzeAtom(protons, neutrons, electrons);
      const bal = checkCombustionBalance(coefA, coefB, coefC);

      const modeBar = `
        <div class="slab-row slab-row-between">
          <div class="slab-tabs" role="tablist">
            <button type="button" class="slab-tab-btn ${mode === 'atom' ? 'active' : ''}" data-act="mode" data-val="atom">${esc(tr('sci.atom.mode_atom'))}</button>
            <button type="button" class="slab-tab-btn ${mode === 'molecule' ? 'active' : ''}" data-act="mode" data-val="molecule">${esc(tr('sci.atom.mode_mol'))}</button>
          </div>
          <span class="slab-eq-chip ${atom.fullOctet ? 'emerald' : 'cyan'}">${atom.fullOctet ? esc(tr('sci.atom.octet_full')) : `${sv ? 'Elektroner' : 'Config'}: ${atom.shells.join(', ')}`}</span>
        </div>
      `;

      if (mode === 'atom') {
        const pStrip = ELEMENTS_18.map((el) => `
          <button type="button" class="slab-el-chip ${el.z === protons ? 'active' : ''}" data-act="pick-el" data-z="${el.z}" title="${esc(sv ? el.sv : el.en)} (Z=${el.z})">
            <span class="slab-el-z">${el.z}</span>
            <span class="slab-el-sym">${esc(el.sym)}</span>
          </button>
        `).join('');

        rt.controlsEl.innerHTML = `
          ${modeBar}
          <div class="slab-stepper-grid">
            <div class="slab-stepper-card">
              <div class="slab-stepper-meta">
                <span class="slab-stepper-label">${esc(tr('sci.atom.protons'))}</span>
                <span class="slab-stepper-val" style="color:#f87171">${protons} p⁺</span>
              </div>
              <div class="slab-stepper-btns">
                <button type="button" class="slab-step-btn" data-act="p" data-d="-1">−</button>
                <button type="button" class="slab-step-btn" data-act="p" data-d="1">+</button>
              </div>
            </div>
            <div class="slab-stepper-card">
              <div class="slab-stepper-meta">
                <span class="slab-stepper-label">${esc(tr('sci.atom.neutrons'))}</span>
                <span class="slab-stepper-val" style="color:#cbd5e1">${neutrons} n⁰</span>
              </div>
              <div class="slab-stepper-btns">
                <button type="button" class="slab-step-btn" data-act="n" data-d="-1">−</button>
                <button type="button" class="slab-step-btn" data-act="n" data-d="1">+</button>
              </div>
            </div>
            <div class="slab-stepper-card">
              <div class="slab-stepper-meta">
                <span class="slab-stepper-label">${esc(tr('sci.atom.electrons'))}</span>
                <span class="slab-stepper-val" style="color:#38bdf8">${electrons} e⁻</span>
              </div>
              <div class="slab-stepper-btns">
                <button type="button" class="slab-step-btn" data-act="e" data-d="-1">−</button>
                <button type="button" class="slab-step-btn" data-act="e" data-d="1">+</button>
              </div>
            </div>
          </div>
          <div class="slab-ptable-strip" aria-label="Periodic Table Elements 1-18">${pStrip}</div>
          <p class="slab-hint">${esc(tr('sci.atom.hint_atom'))}</p>
        `;
      } else {
        rt.controlsEl.innerHTML = `
          ${modeBar}
          <div class="slab-row">
            <button type="button" class="slab-btn ${activeMol === 'H2O' ? 'active' : ''}" data-act="mol" data-val="H2O">${esc(tr('sci.atom.bond_h2o'))}</button>
            <button type="button" class="slab-btn ${activeMol === 'CO2' ? 'active' : ''}" data-act="mol" data-val="CO2">${esc(tr('sci.atom.bond_co2'))}</button>
            <button type="button" class="slab-btn ${activeMol === 'NaCl' ? 'active' : ''}" data-act="mol" data-val="NaCl">${esc(tr('sci.atom.bond_nacl'))}</button>
            <button type="button" class="slab-btn ${activeMol === 'CH4' ? 'active' : ''}" data-act="mol" data-val="CH4">${esc(tr('sci.atom.bond_ch4'))}</button>
            ${activeMol === 'NaCl' ? `<button type="button" class="slab-btn ${naclTransferred ? 'amber' : 'primary'}" data-act="transfer-nacl">${esc(naclTransferred ? tr('sci.atom.reset_ion') : tr('sci.atom.transfer_btn'))}</button>` : ''}
          </div>
          <div class="slab-eq-balancer ${bal.balanced ? 'balanced' : ''}">
            <div class="slab-eq-formula">
              <span class="slab-coef-pill">
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="a" data-d="-1">−</button>
                <span class="slab-coef-num">${coefA}</span>
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="a" data-d="1">+</button>
              </span>
              <span>H₂ +</span>
              <span class="slab-coef-pill">
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="b" data-d="-1">−</button>
                <span class="slab-coef-num">${coefB}</span>
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="b" data-d="1">+</button>
              </span>
              <span>O₂ →</span>
              <span class="slab-coef-pill">
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="c" data-d="-1">−</button>
                <span class="slab-coef-num">${coefC}</span>
                <button type="button" class="slab-coef-btn" data-act="coef" data-k="c" data-d="1">+</button>
              </span>
              <span>H₂O</span>
            </div>
            <span class="slab-eq-chip ${bal.balanced ? 'emerald' : 'coral'}">${esc(bal.balanced ? tr('sci.atom.balanced_ok') : tr('sci.atom.unbalanced'))}</span>
          </div>
          <p class="slab-hint">${esc(tr('sci.atom.hint_mol'))}</p>
        `;
      }

      updateBars();
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'mode') {
        mode = btn.getAttribute('data-val') === 'molecule' ? 'molecule' : 'atom';
        SFX.click();
      } else if (act === 'p') {
        protons = clamp(protons + Number(btn.getAttribute('data-d')), 1, 18);
        SFX.click();
      } else if (act === 'n') {
        neutrons = clamp(neutrons + Number(btn.getAttribute('data-d')), 0, 24);
        SFX.click();
      } else if (act === 'e') {
        electrons = clamp(electrons + Number(btn.getAttribute('data-d')), 0, 18);
        SFX.click();
      } else if (act === 'pick-el') {
        const z = clamp(Number(btn.getAttribute('data-z')) || 1, 1, 18);
        const el = ELEMENTS_18[z - 1];
        protons = el.z;
        neutrons = el.nStd;
        electrons = el.z;
        SFX.click();
      } else if (act === 'mol') {
        activeMol = btn.getAttribute('data-val') || 'H2O';
        SFX.bond();
      } else if (act === 'transfer-nacl') {
        naclTransferred = !naclTransferred;
        SFX.bond();
      } else if (act === 'coef') {
        const k = btn.getAttribute('data-k');
        const d = Number(btn.getAttribute('data-d')) || 0;
        if (k === 'a') coefA = clamp(coefA + d, 1, 4);
        else if (k === 'b') coefB = clamp(coefB + d, 1, 4);
        else if (k === 'c') coefC = clamp(coefC + d, 1, 4);
        SFX.click();
      }
      checkMastery();
      renderControls();
    });

    rt.onReset(() => {
      mode = 'atom';
      protons = 1;
      neutrons = 0;
      electrons = 1;
      activeMol = 'H2O';
      naclTransferred = false;
      naclTransferAnim = 0;
      coefA = 1;
      coefB = 1;
      coefC = 1;
      renderControls();
    });

    rt.onLangChange(renderControls);
    renderControls();

    // Draw helper for atom circle with label
    function drawSphere(ctx, x, y, r, colorLight, colorDark, label, labelColor = '#ffffff') {
      const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r);
      grad.addColorStop(0, colorLight);
      grad.addColorStop(1, colorDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (label) {
        ctx.font = `800 ${Math.max(10, Math.round(r * 0.65))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = labelColor;
        ctx.fillText(label, x, y + 0.5);
      }
    }

    rt.onFrame((ctx, w, h, dt, t) => {
      // Scientific lab backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070c14');
      bg.addColorStop(1, '#0c1522');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle laboratory coordinate grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 36) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 36) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const sv = currentLang() === 'sv';

      if (mode === 'atom') {
        const atom = analyzeAtom(protons, neutrons, electrons);
        const cx = w * 0.42;
        const cy = h * 0.54;
        const maxR = Math.min(w * 0.34, h * 0.41);
        const shellRadii = [maxR * 0.44, maxR * 0.72, maxR * 0.98];
        const shellCounts = [atom.k, atom.l, atom.m];
        const shellNames = ['K (max 2)', 'L (max 8)', 'M (max 8)'];
        const shellCaps = [2, 8, 8];
        const outerIdx = atom.m > 0 ? 2 : (atom.l > 0 ? 1 : 0);

        // Draw Bohr orbital shells
        for (let s = 0; s < 3; s++) {
          const r = shellRadii[s];
          const isOuter = s === outerIdx && electrons > 0;
          ctx.save();
          ctx.strokeStyle = isOuter
            ? (atom.fullOctet ? 'rgba(52, 211, 153, 0.72)' : 'rgba(56, 189, 248, 0.62)')
            : 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = isOuter ? 2.2 : 1.25;
          ctx.setLineDash(isOuter ? [] : [5, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Shell label
          ctx.font = '700 10px ui-monospace, monospace';
          ctx.fillStyle = isOuter ? '#7dd3fc' : '#64748b';
          ctx.textAlign = 'left';
          ctx.fillText(shellNames[s], cx + r * 0.72, cy - r * 0.72);

          // Draw empty octet slots on outermost shell for visual clarity
          const cnt = shellCounts[s];
          const cap = shellCaps[s];
          const speed = (s % 2 === 0 ? 1 : -1) * (1.25 - s * 0.28);
          for (let i = 0; i < cap; i++) {
            const ang = (Math.PI * 2 * i) / cap + t * speed;
            const ex = cx + Math.cos(ang) * r;
            const ey = cy + Math.sin(ang) * r;
            if (i < cnt) {
              // Glowing electron
              const glow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 13);
              glow.addColorStop(0, isOuter ? 'rgba(56,189,248,0.85)' : 'rgba(148,197,255,0.65)');
              glow.addColorStop(1, 'rgba(56,189,248,0)');
              ctx.fillStyle = glow;
              ctx.beginPath();
              ctx.arc(ex, ey, 13, 0, Math.PI * 2);
              ctx.fill();
              drawSphere(ctx, ex, ey, 6.2, '#e0f2fe', '#0284c7', '−', '#041422');
            } else if (isOuter) {
              // Open valence slot indicator
              ctx.strokeStyle = 'rgba(245, 165, 36, 0.48)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        // Nucleus (Vogel phyllotaxis cluster of protons + neutrons)
        const totalNuc = protons + neutrons;
        const nucR = totalNuc > 24 ? 5.6 : (totalNuc > 12 ? 6.6 : 7.6);
        const golden = 2.3999632;
        for (let i = 0; i < totalNuc; i++) {
          const isProton = (i * protons) % Math.max(1, totalNuc) < protons;
          // Deterministic interleaving of exact p & n count
          const dist = totalNuc === 1 ? 0 : Math.sqrt(i / totalNuc) * Math.min(28, 8 + Math.sqrt(totalNuc) * 4.5);
          const ang = i * golden + t * 0.25;
          const nx = cx + Math.cos(ang) * dist;
          const ny = cy + Math.sin(ang) * dist;
          const drawP = i < protons;
          if (drawP) {
            drawSphere(ctx, nx, ny, nucR, '#fca5a5', '#dc2626', '+', '#fff');
          } else {
            drawSphere(ctx, nx, ny, nucR, '#e2e8f0', '#475569', '', '#fff');
          }
          void isProton;
        }

        // Right-side Element Periodic Card
        const cardW = Math.min(185, w * 0.34);
        const cardH = 195;
        const cardX = w - cardW - 18;
        const cardY = Math.max(66, cy - cardH * 0.5);
        ctx.fillStyle = 'rgba(13, 21, 34, 0.92)';
        ctx.strokeStyle = atom.isNeutralCarbon12 ? '#34d399' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(cardX, cardY, cardW, cardH, 12) : ctx.rect(cardX, cardY, cardW, cardH);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = '800 13px ui-monospace, monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`Z = ${atom.z}`, cardX + 14, cardY + 24);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#f5a524';
        ctx.fillText(`A = ${atom.massNumber}`, cardX + cardW - 14, cardY + 24);

        ctx.textAlign = 'center';
        ctx.font = '900 54px system-ui, sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(atom.element.sym, cardX + cardW * 0.5, cardY + 84);

        const qLabel = atom.charge === 0 ? '0' : (atom.charge > 0 ? `+${atom.charge}` : `${atom.charge}`);
        ctx.font = '800 15px ui-monospace, monospace';
        ctx.fillStyle = atom.charge === 0 ? '#34d399' : '#a78bfa';
        ctx.fillText(`q = ${qLabel}`, cardX + cardW * 0.5 + 46, cardY + 56);

        ctx.font = '700 15px system-ui, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(sv ? atom.element.sv : atom.element.en, cardX + cardW * 0.5, cardY + 116);

        ctx.font = '700 11.5px ui-monospace, monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`${sv ? 'Skal' : 'Shells'}: ${atom.shells.join(', ')}`, cardX + cardW * 0.5, cardY + 142);
        ctx.fillStyle = atom.stable ? '#34d399' : '#f87171';
        ctx.fillText(atom.stable ? tr('sci.atom.stable') : tr('sci.atom.isotope'), cardX + cardW * 0.5, cardY + 164);
        if (atom.element.eneg != null) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText(`EN: ${atom.element.eneg.toFixed(2)}`, cardX + cardW * 0.5, cardY + 184);
        }

        rt.setHudLeft(
          `${sv ? 'ELEMENT' : 'ELEMENT'}: ${atom.element.sym} (${sv ? atom.element.sv : atom.element.en})\n` +
          `p⁺=${protons}  n⁰=${neutrons}  e⁻=${electrons}  |  ${sv ? 'Valens' : 'Valence'}=${atom.valence}`
        );
      } else {
        // MOLECULE & COMBUSTION BALANCING CANVAS
        naclTransferAnim = clamp(naclTransferAnim + (naclTransferred ? dt * 2.2 : -dt * 2.4), 0, 1);
        reactionPulse = Math.max(0, reactionPulse - dt * 0.7);
        const cx = w * 0.34;
        const cy = h * 0.55;

        if (activeMol === 'H2O') {
          const bondL = Math.min(82, w * 0.13);
          const halfAng = (104.5 * Math.PI) / 360;
          const h1x = cx - Math.sin(halfAng) * bondL;
          const h1y = cy + Math.cos(halfAng) * bondL;
          const h2x = cx + Math.sin(halfAng) * bondL;
          const h2y = cy + Math.cos(halfAng) * bondL;

          // Shared electron clouds
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(h1x, h1y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(h2x, h2y); ctx.stroke();

          // Orbiting shared electron pairs
          for (let side = -1; side <= 1; side += 2) {
            const mx = side < 0 ? (cx + h1x) * 0.5 : (cx + h2x) * 0.5;
            const my = side < 0 ? (cy + h1y) * 0.5 : (cy + h2y) * 0.5;
            for (let k = 0; k < 2; k++) {
              const a = t * 3.2 + k * Math.PI;
              drawSphere(ctx, mx + Math.cos(a) * 9, my + Math.sin(a) * 9, 4.5, '#e0f2fe', '#0284c7', '');
            }
          }
          drawSphere(ctx, cx, cy, 32, '#fca5a5', '#dc2626', 'O', '#fff');
          drawSphere(ctx, h1x, h1y, 19, '#e0f2fe', '#0ea5e9', 'H', '#041422');
          drawSphere(ctx, h2x, h2y, 19, '#e0f2fe', '#0ea5e9', 'H', '#041422');

          ctx.font = '800 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('δ⁻', cx, cy - 42);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('δ⁺', h1x - 20, h1y + 22);
          ctx.fillText('δ⁺', h2x + 20, h2y + 22);
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('104.5°', cx, cy + 46);
        } else if (activeMol === 'CO2') {
          const bondL = Math.min(88, w * 0.14);
          // Double covalent bonds (2 lines each side)
          ctx.strokeStyle = 'rgba(245, 165, 36, 0.72)';
          ctx.lineWidth = 4;
          [-7, 7].forEach((off) => {
            ctx.beginPath(); ctx.moveTo(cx - bondL, cy + off); ctx.lineTo(cx + bondL, cy + off); ctx.stroke();
          });
          for (let s = -1; s <= 1; s += 2) {
            const mx = cx + s * bondL * 0.5;
            for (let k = 0; k < 4; k++) {
              const a = t * 2.8 + (k * Math.PI) / 2;
              drawSphere(ctx, mx + Math.cos(a) * 10, cy + Math.sin(a) * 12, 4, '#fef08a', '#d97706', '');
            }
          }
          drawSphere(ctx, cx, cy, 29, '#cbd5e1', '#334155', 'C', '#fff');
          drawSphere(ctx, cx - bondL, cy, 26, '#fca5a5', '#dc2626', 'O', '#fff');
          drawSphere(ctx, cx + bondL, cy, 26, '#fca5a5', '#dc2626', 'O', '#fff');
          ctx.font = '700 12px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('O = C = O  (180° · 4 shared e⁻ / bond)', cx, cy + 56);
        } else if (activeMol === 'NaCl') {
          const sep = lerp(125, 76, naclTransferAnim);
          const naX = cx - sep * 0.5;
          const clX = cx + sep * 0.5;

          // Electrostatic attraction glow when ionic!
          if (naclTransferAnim > 0.5) {
            ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 + 0.25 * Math.sin(t * 5)})`;
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.moveTo(naX, cy); ctx.lineTo(clX, cy); ctx.stroke();
            ctx.setLineDash([]);
          }

          // Shells around Na & Cl
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(naX, cy, 46, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
          ctx.beginPath(); ctx.arc(clX, cy, 50, 0, Math.PI * 2); ctx.stroke();

          // 7 outer electrons on Cl
          for (let i = 0; i < 7; i++) {
            const a = (Math.PI * 2 * i) / 8 + t * 1.4;
            drawSphere(ctx, clX + Math.cos(a) * 50, cy + Math.sin(a) * 50, 4.4, '#bbf7d0', '#10b981', '');
          }
          // Transferred valence electron moving from Na outer shell to Cl's 8th slot!
          const startEx = naX + 46;
          const endAngle = (Math.PI * 2 * 7) / 8 + t * 1.4;
          const endEx = clX + Math.cos(endAngle) * 50;
          const endEy = cy + Math.sin(endAngle) * 50;
          const jumpX = lerp(startEx, endEx, naclTransferAnim);
          const jumpY = lerp(cy, endEy, naclTransferAnim) - Math.sin(naclTransferAnim * Math.PI) * 44;
          drawSphere(ctx, jumpX, jumpY, 6, '#fef08a', '#f59e0b', 'e⁻', '#1e1b08');

          drawSphere(ctx, naX, cy, 27, '#ddd6fe', '#7c3aed', naclTransferAnim > 0.5 ? 'Na⁺' : 'Na', '#fff');
          drawSphere(ctx, clX, cy, 31, '#a7f3d0', '#059669', naclTransferAnim > 0.5 ? 'Cl⁻' : 'Cl', '#041b12');

          ctx.font = '700 11.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = naclTransferAnim > 0.5 ? '#34d399' : '#f5a524';
          ctx.fillText(
            naclTransferAnim > 0.5 ? 'Na⁺ (2,8) + Cl⁻ (2,8,8) · Ionic Bond!' : 'Na (2,8,1) → Cl (2,8,7)',
            cx, cy + 72
          );
        } else {
          // CH4 tetrahedral projection
          const bondL = Math.min(72, w * 0.12);
          const pts = [
            [cx, cy - bondL],
            [cx - bondL * 0.92, cy + bondL * 0.38],
            [cx + bondL * 0.92, cy + bondL * 0.38],
            [cx + bondL * 0.16, cy + bondL * 0.88],
          ];
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 6;
          pts.forEach(([px, py]) => {
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
          });
          drawSphere(ctx, cx, cy, 27, '#cbd5e1', '#334155', 'C', '#fff');
          pts.forEach(([px, py]) => drawSphere(ctx, px, py, 16, '#e0f2fe', '#0284c7', 'H', '#041422'));
          ctx.font = '700 12px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('CH₄ · 4 Single Covalent Bonds (109.5°)', cx, cy + bondL + 26);
        }

        // Right-side Chemical Equation Balance Scale (Left vs Right Atom Counts)
        const bal = checkCombustionBalance(coefA, coefB, coefC);
        const bx = w * 0.61;
        const bw = w * 0.36;
        const by = 66;
        const bh = h - 84;
        ctx.fillStyle = bal.balanced ? 'rgba(16, 42, 34, 0.88)' : 'rgba(15, 23, 38, 0.88)';
        ctx.strokeStyle = bal.balanced ? '#34d399' : '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 12) : ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '800 13px ui-monospace, monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`${coefA} H₂ + ${coefB} O₂  →  ${coefC} H₂O`, bx + bw * 0.5, by + 26);

        // Draw Left vs Right atom comparison bars
        const rows = [
          { sym: 'H', left: bal.leftH, right: bal.rightH, color: '#38bdf8' },
          { sym: 'O', left: bal.leftO, right: bal.rightO, color: '#f87171' },
        ];
        rows.forEach((row, idx) => {
          const ry = by + 62 + idx * 62;
          const match = row.left === row.right;
          ctx.font = '700 12px ui-monospace, monospace';
          ctx.fillStyle = match ? '#34d399' : '#fbbf24';
          ctx.fillText(`${row.sym}: ${sv ? 'Vänster' : 'Left'} ${row.left}  ${match ? '=' : '≠'}  ${sv ? 'Höger' : 'Right'} ${row.right}`, bx + bw * 0.5, ry);

          const maxDot = Math.max(row.left, row.right, 4);
          const dotSpan = Math.min(14, (bw * 0.36) / maxDot);
          for (let i = 0; i < row.left; i++) {
            drawSphere(ctx, bx + 22 + i * dotSpan, ry + 20, 5.5, '#fff', row.color, '');
          }
          for (let i = 0; i < row.right; i++) {
            drawSphere(ctx, bx + bw - 22 - i * dotSpan, ry + 20, 5.5, '#fff', row.color, '');
          }
        });

        ctx.font = '800 12px ui-monospace, monospace';
        ctx.fillStyle = bal.balanced ? '#34d399' : '#f87171';
        ctx.fillText(
          bal.balanced ? `✓ ΔH = ${bal.deltaH_kJ} kJ` : (sv ? '✗ Massan ej bevarad' : '✗ Mass Not Conserved'),
          bx + bw * 0.5,
          by + bh - 18
        );

        rt.setHudLeft(
          `${sv ? 'MOLEKYL' : 'MOLECULE'}: ${activeMol}\n` +
          `${coefA}H₂ + ${coefB}O₂ → ${coefC}H₂O  (${bal.balanced ? 'BALANCED' : 'UNBALANCED'})`
        );
      }
    });
  }

  // ==========================================================================
  // SCIENCE LAB 2: newton-energy-lab
  // Inclined Plane + Force Vectors + Conservation of Energy (Ep, Ek, Ethermal)
  // ==========================================================================
  function initNewtonEnergyLab(rt) {
    const L = 10.0; // Ramp length in meters
    let mass = 5.0; // 1..20 kg
    let appliedForce = 0.0; // 0..100 N up the ramp
    let angleDeg = 30; // 0..60 deg
    let mu = 0.0; // 0..0.60
    let planet = 'earth'; // 'earth' | 'moon' | 'mars'
    const GRAVITY = { earth: 9.81, moon: 1.62, mars: 3.72 };

    // Dynamic state
    let s = 0; // Distance down ramp (0..L)
    let v = 0; // Velocity along ramp (m/s, positive down ramp)
    let eThermal = 0; // Joules dissipated by friction
    let running = false;
    let eqDone = false;
    let velDone = false;
    let lastBottomV = 0;

    function getG() { return GRAVITY[planet] || 9.81; }
    function getHeight(pos) { return Math.max(0, (L - pos) * Math.sin((angleDeg * Math.PI) / 180)); }

    function resetMotion() {
      s = 0;
      v = 0;
      eThermal = 0;
      running = false;
      lastBottomV = 0;
    }

    function evaluateEquilibrium() {
      const f = computeInclineForces({ mass, angleDeg, mu, gravity: getG(), appliedForce, velocity: 0 });
      if (angleDeg >= 15 && mu <= 0.001 && appliedForce > 1 && Math.abs(f.Fnet) <= 1.2) {
        eqDone = true;
        rt.markSolved(130, tr('sci.newton.win_eq'));
        renderControls();
        return true;
      }
      return false;
    }

    function updateBars() {
      const g = getG();
      const f = computeInclineForces({ mass, angleDeg, mu, gravity: g, appliedForce, velocity: v });
      const hCur = getHeight(s);
      const Ep = mass * g * hCur;
      const Ek = 0.5 * mass * v * v;
      const Etot = Ep + Ek + eThermal;
      const vTheory = Math.sqrt(2 * g * L * Math.sin((angleDeg * Math.PI) / 180));

      rt.formulaBar.innerHTML = `
        <span class="slab-eq-chip amber">Fg = ${f.Fg.toFixed(1)} N · FN = ${f.FN.toFixed(1)} N</span>
        <span class="slab-eq-chip coral">Ff = ${Math.abs(f.Ff).toFixed(1)} N · F_app = ${appliedForce.toFixed(1)} N</span>
        <span class="slab-eq-chip emerald">Fnet = ${f.Fnet.toFixed(2)} N · a = ${f.accel.toFixed(2)} m/s²</span>
        <span class="slab-eq-chip cyan">v = ${v.toFixed(2)} m/s · √(2gh) = ${vTheory.toFixed(2)} m/s</span>
        <span class="slab-eq-chip violet">Ep=${Ep.toFixed(0)}J · Ek=${Ek.toFixed(0)}J · Eth=${eThermal.toFixed(0)}J · ΣE=${Etot.toFixed(0)}J</span>
      `;

      rt.checklistBar.innerHTML = `
        <span class="slab-step-pill ${eqDone ? 'done' : 'active'}">${eqDone ? '✓' : 'A.'} ${esc(tr('sci.newton.step_eq'))}</span>
        <span class="slab-step-pill ${velDone ? 'done' : 'active'}">${velDone ? '✓' : 'B.'} ${esc(tr('sci.newton.step_vel'))}</span>
      `;
    }

    function renderControls() {
      rt.controlsEl.innerHTML = `
        <div class="slab-row">
          <button type="button" class="slab-btn primary" data-act="toggle">${esc(running ? tr('sci.newton.pause') : tr('sci.newton.release'))}</button>
          <button type="button" class="slab-btn" data-act="top">${esc(tr('sci.newton.top'))}</button>
          <button type="button" class="slab-btn amber" data-act="check-eq">${esc(tr('sci.newton.check_eq'))}</button>
          <button type="button" class="slab-btn ${planet === 'earth' ? 'active' : ''}" data-act="planet" data-val="earth">${esc(tr('sci.newton.earth'))}</button>
          <button type="button" class="slab-btn ${planet === 'moon' ? 'active' : ''}" data-act="planet" data-val="moon">${esc(tr('sci.newton.moon'))}</button>
          <button type="button" class="slab-btn ${planet === 'mars' ? 'active' : ''}" data-act="planet" data-val="mars">${esc(tr('sci.newton.mars'))}</button>
        </div>
        <div class="slab-slider-grid">
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.newton.mass'))}</span><span class="slab-slider-readout" data-out="mass">${mass.toFixed(1)} kg</span></span>
            <input class="slab-range" type="range" min="1" max="20" step="0.5" value="${mass}" data-sl="mass">
          </label>
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.newton.force'))}</span><span class="slab-slider-readout" data-out="force">${appliedForce.toFixed(1)} N</span></span>
            <input class="slab-range" type="range" min="0" max="100" step="0.5" value="${appliedForce}" data-sl="force">
          </label>
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.newton.angle'))}</span><span class="slab-slider-readout" data-out="angle">${angleDeg}°</span></span>
            <input class="slab-range" type="range" min="0" max="60" step="1" value="${angleDeg}" data-sl="angle">
          </label>
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.newton.friction'))}</span><span class="slab-slider-readout" data-out="mu">${mu.toFixed(2)}</span></span>
            <input class="slab-range" type="range" min="0" max="0.60" step="0.02" value="${mu}" data-sl="mu">
          </label>
        </div>
        <p class="slab-hint">${esc(tr('sci.newton.hint'))}</p>
      `;
      updateBars();
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'toggle') {
        if (!running && s >= L - 0.05) resetMotion();
        running = !running;
        if (running) evaluateEquilibrium();
        SFX.click();
        renderControls();
      } else if (act === 'top') {
        resetMotion();
        SFX.click();
        renderControls();
      } else if (act === 'check-eq') {
        SFX.click();
        if (!evaluateEquilibrium()) {
          running = true;
          renderControls();
        }
      } else if (act === 'planet') {
        planet = btn.getAttribute('data-val') || 'earth';
        resetMotion();
        SFX.click();
        renderControls();
      }
    });

    rt.controlsEl.addEventListener('input', (ev) => {
      const inp = ev.target;
      if (!inp || !inp.getAttribute) return;
      const sl = inp.getAttribute('data-sl');
      if (!sl) return;
      const val = Number(inp.value);
      if (sl === 'mass') mass = clamp(val, 1, 20);
      else if (sl === 'force') appliedForce = clamp(val, 0, 100);
      else if (sl === 'angle') { angleDeg = clamp(Math.round(val), 0, 60); resetMotion(); }
      else if (sl === 'mu') { mu = clamp(val, 0, 0.6); resetMotion(); }
      const out = rt.controlsEl.querySelector(`[data-out="${sl}"]`);
      if (out) {
        if (sl === 'mass') out.textContent = `${mass.toFixed(1)} kg`;
        else if (sl === 'force') out.textContent = `${appliedForce.toFixed(1)} N`;
        else if (sl === 'angle') out.textContent = `${angleDeg}°`;
        else if (sl === 'mu') out.textContent = mu.toFixed(2);
      }
      updateBars();
    });

    rt.onReset(() => {
      mass = 5.0;
      appliedForce = 0.0;
      angleDeg = 30;
      mu = 0.0;
      planet = 'earth';
      resetMotion();
      renderControls();
    });
    rt.onLangChange(renderControls);
    renderControls();

    rt.onFrame((ctx, w, h, dt) => {
      const g = getG();
      // Fixed-substep integration for clean energy conservation
      if (running) {
        const substeps = 8;
        const hdt = dt / substeps;
        for (let k = 0; k < substeps; k++) {
          const f = computeInclineForces({ mass, angleDeg, mu, gravity: g, appliedForce, velocity: v });
          const prevS = s;
          v += f.accel * hdt;
          s += v * hdt;
          const ds = Math.abs(s - prevS);
          eThermal += Math.abs(f.Ff) * ds;

          if (s >= L) {
            s = L;
            // Exact energy conservation check when F_app = 0 and mu = 0
            if (appliedForce === 0 && mu === 0) {
              v = Math.sqrt(2 * g * L * Math.sin(f.rad));
            }
            lastBottomV = Math.abs(v);
            running = false;
            if (mu <= 0.001 && appliedForce <= 0.1 && Math.abs(lastBottomV - 9.90) <= 0.35) {
              velDone = true;
              rt.markSolved(130, tr('sci.newton.win_vel', { v: lastBottomV.toFixed(2) }));
            }
            renderControls();
            break;
          } else if (s < 0) {
            s = 0;
            v = 0;
            running = false;
            renderControls();
            break;
          }
        }
        updateBars();
      }

      // Planet sky backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (planet === 'moon') { bg.addColorStop(0, '#05070c'); bg.addColorStop(1, '#111622'); }
      else if (planet === 'mars') { bg.addColorStop(0, '#160b09'); bg.addColorStop(1, '#261411'); }
      else { bg.addColorStop(0, '#07111e'); bg.addColorStop(1, '#0d1b2a'); }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Draw Ramp Geometry on left 68% of canvas
      const f = computeInclineForces({ mass, angleDeg, mu, gravity: g, appliedForce, velocity: v });
      const groundY = h - 38;
      const rampRightX = w * 0.65;
      const rampPxLen = Math.min(w * 0.52, h * 0.85);
      const topX = rampRightX - Math.cos(f.rad) * rampPxLen;
      const topY = groundY - Math.sin(f.rad) * rampPxLen;

      // Ground
      ctx.fillStyle = planet === 'mars' ? '#3d1e17' : (planet === 'moon' ? '#1f2430' : '#13202e');
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

      // Ramp Wedge Triangle
      ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(rampRightX, groundY);
      ctx.lineTo(topX, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Height indicator h = L sin(theta)
      if (angleDeg > 2) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(topX - 16, topY); ctx.lineTo(topX - 16, groundY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 11px ui-monospace, monospace';
        ctx.fillStyle = '#7dd3fc';
        ctx.textAlign = 'right';
        ctx.fillText(`h=${(L * Math.sin(f.rad)).toFixed(2)}m`, topX - 20, (topY + groundY) * 0.5);
      }

      // Angle arc
      ctx.strokeStyle = '#f5a524';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rampRightX, groundY, 34, Math.PI, Math.PI + f.rad);
      ctx.stroke();
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillStyle = '#f5a524';
      ctx.textAlign = 'right';
      ctx.fillText(`${angleDeg}°`, rampRightX - 40, groundY - 8);

      // Block position along ramp
      const frac = clamp(s / L, 0, 1);
      const bx = lerp(topX, rampRightX, frac);
      const by = lerp(topY, groundY, frac);
      const bw = 42;
      const bh = 30;
      const nx = Math.sin(f.rad);
      const ny = -Math.cos(f.rad);
      const cx = bx + nx * (bh * 0.5);
      const cy = by + ny * (bh * 0.5);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(f.rad);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mass.toFixed(0)}kg`, 0, 0);
      ctx.restore();

      // Force Vectors (scaled cleanly to pixels)
      const scale = clamp(1.15, 0.45, 78 / Math.max(40, f.Fg));
      // Fg straight down
      drawVector(ctx, cx, cy, cx, cy + f.Fg * scale, '#f5a524', `Fg=${f.Fg.toFixed(0)}N`);
      // FN perpendicular out of ramp
      drawVector(ctx, cx, cy, cx + nx * f.FN * scale, cy + ny * f.FN * scale, '#38bdf8', `FN=${f.FN.toFixed(0)}N`);
      // Friction along ramp
      const ux = Math.cos(f.rad);
      const uy = Math.sin(f.rad);
      if (Math.abs(f.Ff) > 0.4) {
        drawVector(ctx, cx, cy, cx + ux * f.Ff * scale, cy + uy * f.Ff * scale, '#f87171', `Ff=${Math.abs(f.Ff).toFixed(0)}N`);
      }
      // Applied force up ramp
      if (appliedForce > 0.4) {
        drawVector(ctx, cx, cy, cx - ux * appliedForce * scale, cy - uy * appliedForce * scale, '#a78bfa', `Fapp=${appliedForce.toFixed(0)}N`);
      }
      // Net resultant force along ramp
      if (Math.abs(f.Fnet) > 0.4) {
        drawVector(ctx, cx, cy, cx + ux * f.Fnet * scale * 1.15, cy + uy * f.Fnet * scale * 1.15, '#34d399', `Fnet=${f.Fnet.toFixed(1)}N`, 3.6);
      }

      // Stacked Conservation of Energy Bars on right 28%
      const panelX = w * 0.72;
      const panelW = w * 0.25;
      const panelY = 66;
      const panelH = groundY - panelY - 8;
      ctx.fillStyle = 'rgba(10, 17, 28, 0.88)';
      ctx.strokeStyle = '#273342';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(panelX, panelY, panelW, panelH, 10) : ctx.rect(panelX, panelY, panelW, panelH);
      ctx.fill();
      ctx.stroke();

      const hCur = getHeight(s);
      const Ep = mass * g * hCur;
      const Ek = 0.5 * mass * v * v;
      const E0 = Math.max(10, mass * g * L * Math.sin(f.rad));
      const eMax = Math.max(E0, Ep + Ek + eThermal, 10);

      ctx.font = '800 11px ui-monospace, monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText('ENERGY (J)', panelX + panelW * 0.5, panelY + 18);

      const bars = [
        { k: 'Ep', val: Ep, col: '#38bdf8' },
        { k: 'Ek', val: Ek, col: '#34d399' },
        { k: 'Eth', val: eThermal, col: '#f87171' },
        { k: 'ΣE', val: Ep + Ek + eThermal, col: '#f5a524' },
      ];
      const barBaseY = panelY + panelH - 26;
      const barMaxH = Math.max(40, panelH - 64);
      const barW = Math.min(26, (panelW - 26) / 4 - 6);
      const startBX = panelX + (panelW - (barW * 4 + 18)) * 0.5;

      // Dashed constant reference line E0
      const refY = barBaseY - (E0 / eMax) * barMaxH;
      ctx.strokeStyle = 'rgba(245, 165, 36, 0.45)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(panelX + 8, refY); ctx.lineTo(panelX + panelW - 8, refY); ctx.stroke();
      ctx.setLineDash([]);

      bars.forEach((b, i) => {
        const x = startBX + i * (barW + 6);
        const bhPx = clamp((b.val / eMax) * barMaxH, 0, barMaxH);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(x, barBaseY - barMaxH, barW, barMaxH);
        ctx.fillStyle = b.col;
        ctx.fillRect(x, barBaseY - bhPx, barW, bhPx);
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillStyle = b.col;
        ctx.fillText(b.k, x + barW * 0.5, barBaseY + 13);
      });

      rt.setHudLeft(
        `g = ${g.toFixed(2)} m/s² (${planet.toUpperCase()})  ·  s = ${s.toFixed(2)} / ${L} m\n` +
        `a = ${f.accel.toFixed(2)} m/s²  ·  v = ${v.toFixed(2)} m/s`
      );
    });
  }

  // ==========================================================================
  // SCIENCE LAB 3: circuit-ohm-lab
  // DC Circuit Bench: Series / Parallel / Single LED, Ohm's Law, Power & Fuse
  // ==========================================================================
  function initCircuitOhmLab(rt) {
    let voltage = 9.0;
    let topology = 'series'; // 'single' | 'series' | 'parallel'
    let r1 = 100;
    let r2 = 100;
    let ledOn = true;
    let fuseOn = true;
    let fuseBlown = false;
    let electronFlow = true;
    let chargePhase = 0;

    function recalcAndCheck() {
      const res = solveCircuit({ voltage, topology, r1, r2, ledOn, fuseOn, fuseBlown });
      if (res.tripped && !fuseBlown) {
        fuseBlown = true;
        SFX.zap();
      }
      if (res.challengeSolved) {
        rt.markSolved(130, tr('sci.circuit.win', {
          ma: res.iMilli.toFixed(1),
          req: res.rEq.toFixed(0),
          pw: res.pTotal.toFixed(3),
        }));
      }
      return res;
    }

    function updateBars() {
      const res = recalcAndCheck();
      const sv = currentLang() === 'sv';
      const rFormula = topology === 'single'
        ? `Req = R₁ = ${res.rEq.toFixed(0)} Ω`
        : topology === 'series'
        ? `Req = R₁ + R₂ = ${r1} + ${r2} = ${res.rEq.toFixed(0)} Ω`
        : `Req = (R₁·R₂)/(R₁+R₂) = ${res.rEq.toFixed(1)} Ω`;

      rt.formulaBar.innerHTML = `
        <span class="slab-eq-chip cyan">${esc(rFormula)}</span>
        <span class="slab-eq-chip ${res.tripped ? 'coral' : (res.ledState === 'optimal' ? 'emerald' : 'amber')}">I = V/R = ${res.iMilli >= 100 ? `${res.iTotal.toFixed(3)} A` : `${res.iMilli.toFixed(1)} mA`}</span>
        <span class="slab-eq-chip violet">P = V·I = ${res.pTotal.toFixed(3)} W</span>
        <span class="slab-eq-chip amber">V₁=${res.v1.toFixed(2)}V · V₂=${res.v2.toFixed(2)}V · I₁=${(res.i1 * 1000).toFixed(1)}mA · I₂=${(res.i2 * 1000).toFixed(1)}mA</span>
      `;

      const ledOk = res.challengeSolved;
      const fuseStatus = res.tripped
        ? (sv ? '💥 SÄKRING BRÄND (> 0,50 A)!' : '💥 FUSE BLOWN (> 0.50 A)!')
        : (res.ledState === 'overcurrent'
          ? (sv ? '⚠️ LED ÖVERBELASTAD (> 35 mA)!' : '⚠️ LED OVERCURRENT (> 35 mA)!')
          : (res.ledState === 'optimal' ? (sv ? '✓ LED optimalt 15–25 mA!' : '✓ LED optimal 15–25 mA!') : 'R = (9 - 2) / 0.02 = 350 Ω'));
      rt.checklistBar.innerHTML = `
        <span class="slab-step-pill ${ledOk ? 'done' : 'active'}">${ledOk ? '✓' : '🎯'} ${esc(tr('sci.circuit.goal'))}</span>
        <span class="slab-step-pill ${res.tripped || res.ledState === 'overcurrent' ? '' : (res.ledState === 'optimal' ? 'done' : '')}">${esc(fuseStatus)}</span>
      `;
    }

    function renderControls() {
      rt.controlsEl.innerHTML = `
        <div class="slab-row">
          <div class="slab-tabs">
            <button type="button" class="slab-tab-btn ${topology === 'series' ? 'active' : ''}" data-act="topo" data-val="series">${esc(tr('sci.circuit.series'))}</button>
            <button type="button" class="slab-tab-btn ${topology === 'parallel' ? 'active' : ''}" data-act="topo" data-val="parallel">${esc(tr('sci.circuit.parallel'))}</button>
            <button type="button" class="slab-tab-btn ${topology === 'single' ? 'active' : ''}" data-act="topo" data-val="single">${esc(tr('sci.circuit.single'))}</button>
          </div>
          <button type="button" class="slab-btn ${ledOn ? 'active' : ''}" data-act="led">${esc(ledOn ? tr('sci.circuit.led_on') : tr('sci.circuit.led_off'))}</button>
          <button type="button" class="slab-btn ${fuseOn ? (fuseBlown ? 'coral' : 'active') : ''}" data-act="fuse">${esc(fuseOn ? tr('sci.circuit.fuse_on') : tr('sci.circuit.fuse_off'))}</button>
          ${fuseBlown ? `<button type="button" class="slab-btn primary" data-act="fix-fuse">${esc(tr('sci.circuit.replace_fuse'))}</button>` : ''}
          <button type="button" class="slab-btn violet" data-act="flow">${esc(electronFlow ? tr('sci.circuit.electrons') : tr('sci.circuit.conv'))}</button>
        </div>
        <div class="slab-slider-grid">
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.circuit.voltage'))}</span><span class="slab-slider-readout" data-out="v">${voltage.toFixed(1)} V</span></span>
            <input class="slab-range" type="range" min="1.5" max="24" step="0.5" value="${voltage}" data-sl="v">
          </label>
          <label class="slab-slider-box">
            <span class="slab-slider-head"><span>${esc(tr('sci.circuit.r1'))}</span><span class="slab-slider-readout" data-out="r1">${r1} Ω</span></span>
            <input class="slab-range" type="range" min="10" max="1000" step="5" value="${r1}" data-sl="r1">
          </label>
          <label class="slab-slider-box" style="${topology === 'single' ? 'opacity:0.45' : ''}">
            <span class="slab-slider-head"><span>${esc(tr('sci.circuit.r2'))}</span><span class="slab-slider-readout" data-out="r2">${r2} Ω</span></span>
            <input class="slab-range" type="range" min="10" max="1000" step="5" value="${r2}" data-sl="r2" ${topology === 'single' ? 'disabled' : ''}>
          </label>
        </div>
        <p class="slab-hint">${esc(tr('sci.circuit.hint'))}</p>
      `;
      updateBars();
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'topo') { topology = btn.getAttribute('data-val') || 'series'; SFX.click(); }
      else if (act === 'led') { ledOn = !ledOn; SFX.click(); }
      else if (act === 'fuse') { fuseOn = !fuseOn; if (!fuseOn) fuseBlown = false; SFX.click(); }
      else if (act === 'fix-fuse') { fuseBlown = false; SFX.click(); }
      else if (act === 'flow') { electronFlow = !electronFlow; SFX.click(); }
      renderControls();
    });

    rt.controlsEl.addEventListener('input', (ev) => {
      const inp = ev.target;
      if (!inp || !inp.getAttribute) return;
      const sl = inp.getAttribute('data-sl');
      if (!sl) return;
      const val = Number(inp.value);
      if (sl === 'v') voltage = clamp(val, 1.5, 24);
      else if (sl === 'r1') r1 = clamp(Math.round(val / 5) * 5, 10, 1000);
      else if (sl === 'r2') r2 = clamp(Math.round(val / 5) * 5, 10, 1000);
      const out = rt.controlsEl.querySelector(`[data-out="${sl}"]`);
      if (out) out.textContent = sl === 'v' ? `${voltage.toFixed(1)} V` : `${sl === 'r1' ? r1 : r2} Ω`;
      const prevBlown = fuseBlown;
      updateBars();
      if (fuseBlown !== prevBlown) renderControls();
    });

    rt.onReset(() => {
      voltage = 9.0;
      topology = 'series';
      r1 = 100;
      r2 = 100;
      ledOn = true;
      fuseOn = true;
      fuseBlown = false;
      electronFlow = true;
      renderControls();
    });
    rt.onLangChange(renderControls);
    renderControls();

    function drawResistor(ctx, x, y, wBox, label, ohms, watts, volts) {
      const hot = clamp((watts - 0.15) / 0.8, 0, 1);
      if (hot > 0.05) {
        const g = ctx.createRadialGradient(x, y, 4, x, y, wBox * 0.85);
        g.addColorStop(0, `rgba(248, 113, 113, ${hot * 0.65})`);
        g.addColorStop(1, 'rgba(248, 113, 113, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, wBox * 0.85, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = hot > 0.4 ? '#451a1a' : '#1e293b';
      ctx.strokeStyle = hot > 0.4 ? '#f87171' : '#f5a524';
      ctx.lineWidth = 2.2;
      ctx.fillRect(x - wBox * 0.5, y - 15, wBox, 30);
      ctx.strokeRect(x - wBox * 0.5, y - 15, wBox, 30);
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`${label}: ${ohms}Ω`, x, y + 4);
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${volts.toFixed(2)}V · ${watts.toFixed(2)}W`, x, y - 22);
    }

    function drawChargeDots(ctx, pts, phase, speedSign, color, count = 12) {
      let totalLen = 0;
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
        segs.push({ a: pts[i], b: pts[i + 1], len, start: totalLen });
        totalLen += len;
      }
      if (totalLen <= 0) return;
      for (let d = 0; d < count; d++) {
        let pos = ((d / count) + (phase * speedSign)) % 1;
        if (pos < 0) pos += 1;
        const target = pos * totalLen;
        for (let s = 0; s < segs.length; s++) {
          const seg = segs[s];
          if (target >= seg.start && target <= seg.start + seg.len) {
            const f = (target - seg.start) / (seg.len || 1);
            const px = lerp(seg.a[0], seg.b[0], f);
            const py = lerp(seg.a[1], seg.b[1], f);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(px, py, 3.6, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
        }
      }
    }

    rt.onFrame((ctx, w, h, dt) => {
      const res = solveCircuit({ voltage, topology, r1, r2, ledOn, fuseOn, fuseBlown });
      const visualSpeed = res.iTotal > 0 ? clamp(0.12 + Math.log10(1 + res.iMilli * 0.4) * 0.25, 0.08, 1.35) : 0;
      chargePhase = (chargePhase + dt * visualSpeed) % 1;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070b12');
      bg.addColorStop(1, '#0d1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Circuit rectangle bounds
      const xL = Math.max(76, w * 0.14);
      const xR = w - Math.max(76, w * 0.14);
      const yT = Math.max(92, h * 0.27);
      const yB = h - 52;
      const yM = (yT + yB) * 0.5;

      // Wires
      ctx.strokeStyle = res.tripped ? '#64748b' : '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(xL, yB); ctx.lineTo(xL, yT); ctx.lineTo(xR, yT); ctx.lineTo(xR, yB); ctx.lineTo(xL, yB);
      ctx.stroke();

      // Parallel inner branch
      const parLeft = lerp(xL, xR, 0.34);
      const parRight = lerp(xL, xR, 0.78);
      const parY2 = lerp(yT, yB, 0.46);
      if (topology === 'parallel') {
        ctx.beginPath();
        ctx.moveTo(parLeft, yT); ctx.lineTo(parLeft, parY2); ctx.lineTo(parRight, parY2); ctx.lineTo(parRight, yT);
        ctx.stroke();
      }

      // Animated Charge Carriers (Electron Flow = CCW from - to +, Conventional = CW from + to -)
      if (res.iTotal > 0.0001) {
        const dotColor = electronFlow ? '#38bdf8' : '#fde047';
        const dir = electronFlow ? -1 : 1;
        drawChargeDots(ctx, [[xL, yB], [xL, yT], [xR, yT], [xR, yB], [xL, yB]], chargePhase, dir, dotColor, 20);
        if (topology === 'parallel') {
          drawChargeDots(ctx, [[parLeft, yT], [parLeft, parY2], [parRight, parY2], [parRight, yT]], chargePhase, dir, dotColor, 8);
        }
      }

      // Battery on Left Wire
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.fillRect(xL - 28, yM - 34, 56, 68);
      ctx.strokeRect(xL - 28, yM - 34, 56, 68);
      ctx.font = '800 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#34d399';
      ctx.fillText('+', xL, yM - 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`${voltage.toFixed(1)}V`, xL, yM + 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('−', xL, yM + 24);

      // Fuse on Bottom Wire
      const fx = lerp(xL, xR, 0.32);
      ctx.fillStyle = res.tripped ? '#450a0a' : '#111827';
      ctx.strokeStyle = fuseOn ? (res.tripped ? '#ef4444' : '#34d399') : '#475569';
      ctx.lineWidth = 2;
      ctx.fillRect(fx - 34, yB - 12, 68, 24);
      ctx.strokeRect(fx - 34, yB - 12, 68, 24);
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = res.tripped ? '#fca5a5' : '#cbd5e1';
      ctx.fillText(res.tripped ? 'BLOWN!' : (fuseOn ? '0.5A FUSE' : 'NO FUSE'), fx, yB + 3);

      // LED on Right Wire (when enabled)
      if (ledOn) {
        const lx = xR;
        const ly = yM;
        const glowAlpha = res.ledState === 'optimal' ? 0.72 : (res.ledState === 'overcurrent' ? 0.9 : (res.ledState === 'dim' ? 0.25 : 0));
        const ledColor = res.ledState === 'overcurrent' ? '#ef4444' : '#34d399';
        if (glowAlpha > 0) {
          const gg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 48);
          gg.addColorStop(0, res.ledState === 'overcurrent' ? 'rgba(239,68,68,0.85)' : `rgba(52,211,153,${glowAlpha})`);
          gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(lx, ly, 48, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = glowAlpha > 0 ? ledColor : '#1e293b';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(lx, ly, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '800 10.5px ui-monospace, monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('LED 2V', lx, ly + 30);
        ctx.fillStyle = res.ledState === 'optimal' ? '#34d399' : (res.ledState === 'overcurrent' ? '#f87171' : '#94a3b8');
        ctx.fillText(`${res.iMilli.toFixed(1)} mA`, lx, ly - 24);
      }

      // Resistors
      if (topology === 'single') {
        drawResistor(ctx, lerp(xL, xR, 0.54), yT, 96, 'R₁', r1, res.p1, res.v1);
      } else if (topology === 'series') {
        drawResistor(ctx, lerp(xL, xR, 0.36), yT, 84, 'R₁', r1, res.p1, res.v1);
        drawResistor(ctx, lerp(xL, xR, 0.68), yT, 84, 'R₂', r2, res.p2, res.v2);
      } else {
        drawResistor(ctx, lerp(parLeft, parRight, 0.5), yT, 86, 'R₁', r1, res.p1, res.v1);
        drawResistor(ctx, lerp(parLeft, parRight, 0.5), parY2, 86, 'R₂', r2, res.p2, res.v2);
      }

      // Live Ammeter Dial on Bottom-Right
      const ax = lerp(xL, xR, 0.72);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ax, yB, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('A', ax, yB - 5);
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`${res.iMilli.toFixed(0)}mA`, ax, yB + 8);

      rt.setHudLeft(
        `OHM: I = V/Req = ${res.iMilli.toFixed(1)} mA  |  Req = ${res.rEq.toFixed(1)} Ω\n` +
        `POWER: P = V·I = ${res.pTotal.toFixed(3)} W  |  LED: ${res.ledState.toUpperCase()}`
      );
    });
  }

  // ==========================================================================
  // SCIENCE LAB 4: acid-base-optics-lab
  // Mode A: Real Aqueous pH Titration (HCl + NaOH) & Curve Plot
  // Mode B: Wave Optics, Snell's Law, Wavelength Shift & Total Internal Reflection
  // ==========================================================================
  function initAcidBaseOpticsLab(rt) {
    let mode = 'ph'; // 'ph' | 'optics'

    // Mode A (Chemistry Titration)
    let vAcid = 25.0; // mL of 0.10 M HCl
    let vBase = 0.0;  // mL of 0.10 M NaOH
    const drops = [];
    const ions = [];
    let phDone = false;
    let tirDone = false;

    function rebuildIons() {
      ions.length = 0;
      const res = computeTitrationPH(vAcid, vBase);
      const excessH = Math.max(0, Math.round((res.nH - res.nOH) * 5));
      const excessOH = Math.max(0, Math.round((res.nOH - res.nH) * 5));
      const waters = Math.min(10, Math.round(Math.min(res.nH, res.nOH) * 3));
      for (let i = 0; i < Math.min(16, excessH); i++) ions.push({ kind: 'H+', rx: Math.random(), ry: Math.random(), vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 });
      for (let i = 0; i < Math.min(16, excessOH); i++) ions.push({ kind: 'OH-', rx: Math.random(), ry: Math.random(), vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 });
      for (let i = 0; i < waters; i++) ions.push({ kind: 'H2O', rx: Math.random(), ry: Math.random(), vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16 });
    }
    rebuildIons();

    // Mode B (Optics Snell's Law)
    const MEDIA = [
      { id: 'air', n: 1.00, key: 'sci.chemopt.med_air', fill: 'rgba(15, 23, 42, 0.35)' },
      { id: 'water', n: 1.33, key: 'sci.chemopt.med_water', fill: 'rgba(14, 116, 144, 0.34)' },
      { id: 'glass', n: 1.52, key: 'sci.chemopt.med_glass', fill: 'rgba(56, 189, 248, 0.28)' },
      { id: 'diamond', n: 2.42, key: 'sci.chemopt.med_diamond', fill: 'rgba(167, 139, 250, 0.34)' },
    ];
    let med1 = 'air';
    let med2 = 'glass';
    let theta1 = 42; // degrees
    let wavelength = 532; // nm (green laser)
    let draggingLaser = false;

    function getMed(id) { return MEDIA.find((m) => m.id === id) || MEDIA[0]; }

    function checkProgress() {
      const phRes = computeTitrationPH(vAcid, vBase);
      if (phRes.neutral && vBase > 0.1 && !phDone) {
        phDone = true;
        rt.markSolved(135, tr('sci.chemopt.win', { ph: phRes.pH.toFixed(2) }));
      }
      const m1 = getMed(med1);
      const m2 = getMed(med2);
      const sn = solveSnell(m1.n, m2.n, theta1, wavelength);
      if (mode === 'optics' && sn.tir && !tirDone) {
        tirDone = true;
        SFX.bond();
        rt.celebrateSparks();
      }
    }

    function updateBars() {
      const phRes = computeTitrationPH(vAcid, vBase);
      const m1 = getMed(med1);
      const m2 = getMed(med2);
      const sn = solveSnell(m1.n, m2.n, theta1, wavelength);

      if (mode === 'ph') {
        rt.formulaBar.innerHTML = `
          <span class="slab-eq-chip ${phRes.neutral ? 'emerald' : (phRes.pH < 7 ? 'coral' : 'violet')}">pH = -log₁₀[H⁺] = ${phRes.pH.toFixed(2)}</span>
          <span class="slab-eq-chip cyan">[H⁺] = ${phRes.concH.toExponential(2)} M</span>
          <span class="slab-eq-chip amber">HCl: ${vAcid.toFixed(1)} mL · NaOH: ${vBase.toFixed(1)} mL</span>
          <span class="slab-eq-chip emerald">HCl + NaOH → NaCl + H₂O</span>
        `;
      } else {
        rt.formulaBar.innerHTML = `
          <span class="slab-eq-chip cyan">n₁·sin(θ₁) = n₂·sin(θ₂)</span>
          <span class="slab-eq-chip amber">θ₁ = ${theta1.toFixed(1)}° → ${sn.tir ? 'TOTAL INTERNAL REFLECTION!' : `θ₂ = ${sn.theta2Deg.toFixed(1)}°`}</span>
          <span class="slab-eq-chip violet">${sn.criticalDeg != null ? `θc = ${sn.criticalDeg.toFixed(1)}°` : 'No TIR (n₁ ≤ n₂)'}</span>
          <span class="slab-eq-chip emerald">λ₂ = ${sn.lambda2.toFixed(0)} nm · v₂ = ${(sn.v2 / 1e8).toFixed(2)}×10⁸ m/s</span>
        `;
      }

      rt.checklistBar.innerHTML = `
        <span class="slab-step-pill ${phDone ? 'done' : 'active'}">${phDone ? '✓' : 'A.'} ${esc(tr('sci.chemopt.step_ph'))}</span>
        <span class="slab-step-pill ${tirDone ? 'done' : ''}">${tirDone ? '✓' : 'B.'} ${esc(tr('sci.chemopt.step_tir'))}</span>
      `;
    }

    function renderControls() {
      const tabs = `
        <div class="slab-row slab-row-between">
          <div class="slab-tabs">
            <button type="button" class="slab-tab-btn ${mode === 'ph' ? 'active' : ''}" data-act="mode" data-val="ph">${esc(tr('sci.chemopt.mode_ph'))}</button>
            <button type="button" class="slab-tab-btn ${mode === 'optics' ? 'active' : ''}" data-act="mode" data-val="optics">${esc(tr('sci.chemopt.mode_opt'))}</button>
          </div>
          ${mode === 'optics' ? `<button type="button" class="slab-btn amber" data-act="swap-media">${esc(tr('sci.chemopt.swap_media'))}</button>` : ''}
        </div>
      `;

      if (mode === 'ph') {
        rt.controlsEl.innerHTML = `
          ${tabs}
          <div class="slab-row">
            <button type="button" class="slab-btn primary" data-act="base" data-ml="5">${esc(tr('sci.chemopt.add_naoh_5'))}</button>
            <button type="button" class="slab-btn active" data-act="base" data-ml="1">${esc(tr('sci.chemopt.add_naoh_1'))}</button>
            <button type="button" class="slab-btn" data-act="base" data-ml="0.5">${esc(tr('sci.chemopt.add_naoh_05'))}</button>
            <button type="button" class="slab-btn coral" data-act="acid" data-ml="1">${esc(tr('sci.chemopt.add_hcl_1'))}</button>
            <button type="button" class="slab-btn coral" data-act="acid" data-ml="5">${esc(tr('sci.chemopt.add_hcl_5'))}</button>
            <button type="button" class="slab-btn" data-act="reset-beaker">${esc(tr('sci.chemopt.reset_beaker'))}</button>
          </div>
          <p class="slab-hint">${esc(tr('sci.chemopt.hint_ph'))}</p>
        `;
      } else {
        const medBtns = (slot, cur) => MEDIA.map((m) => `
          <button type="button" class="slab-btn ${cur === m.id ? 'active' : ''}" data-act="med" data-slot="${slot}" data-val="${m.id}">${esc(tr(m.key))}</button>
        `).join('');

        rt.controlsEl.innerHTML = `
          ${tabs}
          <div class="slab-row"><span class="slab-eq-chip cyan">n₁ (Top):</span>${medBtns('1', med1)}</div>
          <div class="slab-row"><span class="slab-eq-chip violet">n₂ (Bottom):</span>${medBtns('2', med2)}</div>
          <div class="slab-slider-grid">
            <label class="slab-slider-box">
              <span class="slab-slider-head"><span>${esc(tr('sci.chemopt.angle'))}</span><span class="slab-slider-readout" data-out="t1">${theta1.toFixed(1)}°</span></span>
              <input class="slab-range" type="range" min="0" max="85" step="0.5" value="${theta1}" data-sl="t1">
            </label>
            <label class="slab-slider-box">
              <span class="slab-slider-head"><span>${esc(tr('sci.chemopt.wavelength'))}</span><span class="slab-slider-readout" data-out="wl">${wavelength} nm</span></span>
              <input class="slab-range" type="range" min="400" max="700" step="2" value="${wavelength}" data-sl="wl">
            </label>
          </div>
          <p class="slab-hint">${esc(tr('sci.chemopt.hint_opt'))}</p>
        `;
      }
      updateBars();
    }

    rt.controlsEl.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'mode') { mode = btn.getAttribute('data-val') === 'optics' ? 'optics' : 'ph'; SFX.click(); }
      else if (act === 'base') {
        vBase = clamp(vBase + Number(btn.getAttribute('data-ml')), 0, 60);
        drops.push({ y: 0.14, color: '#60a5fa' });
        rebuildIons();
        SFX.drop();
      } else if (act === 'acid') {
        vAcid = clamp(vAcid + Number(btn.getAttribute('data-ml')), 5, 60);
        drops.push({ y: 0.14, color: '#f87171' });
        rebuildIons();
        SFX.drop();
      } else if (act === 'reset-beaker') {
        vAcid = 25.0; vBase = 0.0;
        rebuildIons();
        SFX.click();
      } else if (act === 'med') {
        const slot = btn.getAttribute('data-slot');
        const val = btn.getAttribute('data-val');
        if (slot === '1') med1 = val; else med2 = val;
        SFX.click();
      } else if (act === 'swap-media') {
        const tmp = med1; med1 = med2; med2 = tmp;
        if (getMed(med1).n <= getMed(med2).n) { med1 = 'glass'; med2 = 'air'; }
        SFX.click();
      }
      checkProgress();
      renderControls();
    });

    rt.controlsEl.addEventListener('input', (ev) => {
      const inp = ev.target;
      if (!inp || !inp.getAttribute) return;
      const sl = inp.getAttribute('data-sl');
      if (!sl) return;
      const val = Number(inp.value);
      if (sl === 't1') theta1 = clamp(val, 0, 85);
      else if (sl === 'wl') wavelength = clamp(Math.round(val), 400, 700);
      const out = rt.controlsEl.querySelector(`[data-out="${sl}"]`);
      if (out) out.textContent = sl === 't1' ? `${theta1.toFixed(1)}°` : `${wavelength} nm`;
      checkProgress();
      updateBars();
    });

    // Direct canvas drag for aiming laser in Optics mode
    const onPointerDown = (ev) => {
      if (mode !== 'optics') return;
      draggingLaser = true;
      updateLaserFromPoint(rt.getCanvasPoint(ev));
    };
    const onPointerMove = (ev) => {
      if (!draggingLaser || mode !== 'optics') return;
      updateLaserFromPoint(rt.getCanvasPoint(ev));
    };
    const onPointerUp = () => { draggingLaser = false; };

    function updateLaserFromPoint(pt) {
      const cx = rt.width * 0.5;
      const cy = rt.height * 0.52;
      if (pt.y < cy - 5) {
        const dx = cx - pt.x;
        const dy = cy - pt.y;
        const deg = Math.abs((Math.atan2(dx, dy) * 180) / Math.PI);
        theta1 = clamp(Math.round(deg * 2) / 2, 0, 85);
        const inp = rt.controlsEl.querySelector('[data-sl="t1"]');
        const out = rt.controlsEl.querySelector('[data-out="t1"]');
        if (inp) inp.value = String(theta1);
        if (out) out.textContent = `${theta1.toFixed(1)}°`;
        checkProgress();
        updateBars();
      }
    }

    rt.canvas.addEventListener('pointerdown', onPointerDown);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      rt.addCleanup(() => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      });
    }

    rt.onReset(() => {
      vAcid = 25.0; vBase = 0.0;
      med1 = 'air'; med2 = 'glass'; theta1 = 42; wavelength = 532;
      rebuildIons();
      renderControls();
    });
    rt.onLangChange(renderControls);
    renderControls();

    rt.onFrame((ctx, w, h, dt, t) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070b12');
      bg.addColorStop(1, '#0e1624');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (mode === 'ph') {
        const phRes = computeTitrationPH(vAcid, vBase);
        const liqColor = phToIndicatorColor(phRes.pH);

        // Beaker on Left
        const bkX = w * 0.11;
        const bkW = Math.min(185, w * 0.30);
        const bkY = 108;
        const bkH = h - 134;
        const fillRatio = clamp((vAcid + vBase) / 85, 0.25, 0.88);
        const liqH = bkH * fillRatio;
        const liqY = bkY + bkH - liqH;

        // Burette nozzle above beaker
        const nozzleX = bkX + bkW * 0.5;
        ctx.fillStyle = '#334155';
        ctx.fillRect(nozzleX - 7, 54, 14, 34);
        ctx.beginPath(); ctx.moveTo(nozzleX - 7, 88); ctx.lineTo(nozzleX + 7, 88); ctx.lineTo(nozzleX, 102); ctx.closePath(); ctx.fill();

        // Falling burette drops
        for (let i = drops.length - 1; i >= 0; i--) {
          drops[i].y += dt * 1.1;
          const dy = drops[i].y * h;
          if (dy >= liqY) { drops.splice(i, 1); continue; }
          ctx.fillStyle = drops[i].color;
          ctx.beginPath(); ctx.arc(nozzleX, dy, 4.5, 0, Math.PI * 2); ctx.fill();
        }

        // Liquid body with Universal Indicator color
        ctx.save();
        ctx.fillStyle = liqColor;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(bkX + 4, liqY, bkW - 8, liqH - 3);
        ctx.globalAlpha = 1;
        ctx.restore();

        // Floating animated ions inside beaker
        ions.forEach((ion) => {
          ion.rx += ion.vx * dt;
          ion.ry += ion.vy * dt;
          if (ion.rx < 0.08 || ion.rx > 0.92) ion.vx *= -1;
          if (ion.ry < 0.12 || ion.ry > 0.88) ion.vy *= -1;
          const ix = bkX + 10 + clamp(ion.rx, 0.08, 0.92) * (bkW - 20);
          const iy = liqY + 10 + clamp(ion.ry, 0.12, 0.88) * Math.max(16, liqH - 20);
          ctx.fillStyle = ion.kind === 'H+' ? '#ef4444' : (ion.kind === 'OH-' ? '#3b82f6' : '#34d399');
          ctx.beginPath(); ctx.arc(ix, iy, 9, 0, Math.PI * 2); ctx.fill();
          ctx.font = '800 8.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff';
          ctx.fillText(ion.kind, ix, iy);
        });

        // Glass beaker rim & graduations
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bkX, bkY); ctx.lineTo(bkX, bkY + bkH); ctx.lineTo(bkX + bkW, bkY + bkH); ctx.lineTo(bkX + bkW, bkY);
        ctx.stroke();

        // Digital pH Meter + Universal Indicator Spectrum Bar + Titration Curve on Right
        const rx = w * 0.48;
        const rw = w * 0.47;
        const py = 70;

        // Spectrum Strip 0..14
        const specH = 18;
        for (let i = 0; i <= 56; i++) {
          const p = (i / 56) * 14;
          ctx.fillStyle = phToIndicatorColor(p);
          ctx.fillRect(rx + (i / 56) * rw, py, rw / 56 + 1, specH);
        }
        const markerX = rx + (phRes.pH / 14) * rw;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(markerX, py - 2); ctx.lineTo(markerX - 6, py - 10); ctx.lineTo(markerX + 6, py - 10); ctx.closePath(); ctx.fill();
        ctx.font = '800 12px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`pH ${phRes.pH.toFixed(2)}`, rx, py + 34);
        ctx.textAlign = 'right';
        ctx.fillStyle = phRes.neutral ? '#34d399' : '#94a3b8';
        ctx.fillText(phRes.neutral ? 'NEUTRAL (pH 7.0!)' : (phRes.pH < 7 ? 'ACIDIC' : 'BASIC'), rx + rw, py + 34);

        // Live Titration Curve Plot (pH vs mL NaOH)
        const plotX = rx + 24;
        const plotY = py + 52;
        const plotW = rw - 34;
        const plotH = h - plotY - 34;

        ctx.fillStyle = 'rgba(10, 17, 28, 0.85)';
        ctx.strokeStyle = '#273342';
        ctx.lineWidth = 1.5;
        ctx.fillRect(plotX, plotY, plotW, plotH);
        ctx.strokeRect(plotX, plotY, plotW, plotH);

        // pH 7 dashed line
        const y7 = plotY + plotH * (1 - 7 / 14);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(plotX, y7); ctx.lineTo(plotX + plotW, y7); ctx.stroke();
        ctx.setLineDash([]);

        // Theoretical S-curve for current vAcid
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let ml = 0; ml <= 50; ml += 0.5) {
          const pt = computeTitrationPH(vAcid, ml);
          const gx = plotX + (ml / 50) * plotW;
          const gy = plotY + plotH * (1 - pt.pH / 14);
          if (ml === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        // Live red/green dot at current (vBase, pH)
        const dotX = plotX + clamp(vBase / 50, 0, 1) * plotW;
        const dotY = plotY + plotH * (1 - phRes.pH / 14);
        ctx.fillStyle = phRes.neutral ? '#34d399' : '#f5a524';
        ctx.beginPath(); ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText('NaOH added (0 → 50 mL)', plotX + plotW * 0.5, plotY + plotH + 16);
        ctx.textAlign = 'right';
        ctx.fillText('14', plotX - 5, plotY + 6);
        ctx.fillText('7', plotX - 5, y7 + 3);
        ctx.fillText('0', plotX - 5, plotY + plotH);

        rt.setHudLeft(
          `BEAKER: ${vAcid.toFixed(1)} mL HCl + ${vBase.toFixed(1)} mL NaOH\n` +
          `pH = ${phRes.pH.toFixed(2)}  ·  [H⁺] = ${phRes.concH.toExponential(1)} M`
        );
      } else {
        // MODE B: WAVE OPTICS & SNELL'S LAW
        const m1 = getMed(med1);
        const m2 = getMed(med2);
        const sn = solveSnell(m1.n, m2.n, theta1, wavelength);
        const cx = w * 0.5;
        const cy = h * 0.52;
        const laserCol = wavelengthToRgb(wavelength);

        // Two optical media layers
        ctx.fillStyle = m1.fill;
        ctx.fillRect(0, 0, w, cy);
        ctx.fillStyle = m2.fill;
        ctx.fillRect(0, cy, w, h - cy);

        // Boundary interface & normal dashed line
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(cx, 38); ctx.lineTo(cx, h - 18); ctx.stroke();
        ctx.setLineDash([]);

        // Medium Labels
        ctx.font = '800 12px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`n₁ = ${m1.n.toFixed(2)} (${tr(m1.key)})`, 16, cy - 12);
        ctx.fillText(`n₂ = ${m2.n.toFixed(2)} (${tr(m2.key)})`, 16, cy + 22);

        // Incident Ray
        const rayLen = Math.min(w * 0.44, cy - 28);
        const rad1 = (theta1 * Math.PI) / 180;
        const sx = cx - Math.sin(rad1) * rayLen;
        const sy = cy - Math.cos(rad1) * rayLen;

        // Helper to draw glowing wave-crested laser ray
        function drawLaserRay(x0, y0, x1, y1, nIndex, alpha = 1) {
          ctx.save();
          ctx.strokeStyle = laserCol;
          ctx.globalAlpha = alpha * 0.32;
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

          ctx.globalAlpha = alpha;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

          // Moving electromagnetic wavefront ticks showing wavelength compression lambda = lambda0 / n!
          const len = Math.hypot(x1 - x0, y1 - y0);
          const ux = (x1 - x0) / (len || 1);
          const uy = (y1 - y0) / (len || 1);
          const px = -uy;
          const py = ux;
          const spacing = Math.max(8, 22 / nIndex);
          const speed = 75 / nIndex;
          const offset = (t * speed) % spacing;
          ctx.lineWidth = 1.6;
          for (let d = offset; d < len; d += spacing) {
            const wx = x0 + ux * d;
            const wy = y0 + uy * d;
            ctx.beginPath();
            ctx.moveTo(wx - px * 6, wy - py * 6);
            ctx.lineTo(wx + px * 6, wy + py * 6);
            ctx.stroke();
          }
          ctx.restore();
        }

        drawLaserRay(sx, sy, cx, cy, m1.n, 1);

        // Laser Emitter Handle
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = laserCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Reflected Ray (strong if TIR, partial otherwise)
        const refX = cx + Math.sin(rad1) * rayLen;
        const refY = cy - Math.cos(rad1) * rayLen;
        drawLaserRay(cx, cy, refX, refY, m1.n, sn.tir ? 1.0 : 0.32);

        // Refracted Ray (when not TIR)
        if (!sn.tir && sn.theta2Deg != null) {
          const rad2 = (sn.theta2Deg * Math.PI) / 180;
          const rLen2 = Math.min(w * 0.44, h - cy - 18);
          const ex = cx + Math.sin(rad2) * rLen2;
          const ey = cy + Math.cos(rad2) * rLen2;
          drawLaserRay(cx, cy, ex, ey, m2.n, 0.95);

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 42, Math.PI * 0.5 - rad2, Math.PI * 0.5);
          ctx.stroke();
          ctx.font = '800 12px ui-monospace, monospace';
          ctx.fillStyle = '#38bdf8';
          ctx.textAlign = 'left';
          ctx.fillText(`θ₂ = ${sn.theta2Deg.toFixed(1)}°`, cx + 48, cy + 44);
        } else {
          // Fiber-optic Total Internal Reflection badge
          ctx.font = '800 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#34d399';
          ctx.fillText(`⚡ TOTAL INTERNAL REFLECTION (θ₁ > θc = ${sn.criticalDeg.toFixed(1)}°)`, cx, cy + 54);
        }

        // Critical angle guide line when n1 > n2
        if (sn.criticalDeg != null) {
          const cRad = (sn.criticalDeg * Math.PI) / 180;
          ctx.strokeStyle = 'rgba(245, 165, 36, 0.55)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - Math.sin(cRad) * rayLen * 0.9, cy - Math.cos(cRad) * rayLen * 0.9);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Incident angle arc
        ctx.strokeStyle = '#f5a524';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 42, -Math.PI * 0.5 - rad1, -Math.PI * 0.5);
        ctx.stroke();
        ctx.font = '800 12px ui-monospace, monospace';
        ctx.fillStyle = '#f5a524';
        ctx.textAlign = 'right';
        ctx.fillText(`θ₁ = ${theta1.toFixed(1)}°`, cx - 48, cy - 44);

        rt.setHudLeft(
          `SNELL: ${m1.n.toFixed(2)}·sin(${theta1.toFixed(1)}°) = ${m2.n.toFixed(2)}·sin(${sn.tir ? 'TIR' : sn.theta2Deg.toFixed(1) + '°'})\n` +
          `λ₀ = ${wavelength} nm → λ₂ = ${sn.lambda2.toFixed(0)} nm`
        );
      }
    });
  }

  // ==========================================================================
  // Registry, Mount Dispatch & Safe Any-Order window.TranaLabs Attachment
  // ==========================================================================
  const SCIENCE_BUILDERS = {
    'atom-chemistry-lab': initAtomChemistryLab,
    'newton-energy-lab': initNewtonEnergyLab,
    'circuit-ohm-lab': initCircuitOhmLab,
    'acid-base-optics-lab': initAcidBaseOpticsLab,
  };

  function sciList() {
    return SCIENCE_LABS_BASE.map(localizedLabMeta);
  }

  function sciGetById(labId) {
    const found = SCIENCE_LABS_BASE.find((m) => m.id === labId);
    return found ? localizedLabMeta(found) : null;
  }

  function sciUnmount(containerEl) {
    if (!containerEl) return;
    const prev = sciMountedHandles.get(containerEl);
    if (prev) prev.unmount();
  }

  function sciMount(containerEl, labId, callbacks = {}) {
    if (!containerEl || typeof containerEl !== 'object') {
      throw new Error('TranaScienceLabs.mount requires a valid DOM container element');
    }
    const baseMeta = SCIENCE_LABS_BASE.find((m) => m.id === labId);
    const builder = SCIENCE_BUILDERS[labId];
    if (!baseMeta || !builder) {
      throw new Error(`TranaScienceLabs.mount: unknown science labId "${labId}"`);
    }
    sciUnmount(containerEl);
    const rt = createScienceRuntime(containerEl, baseMeta, callbacks || {});
    sciMountedHandles.set(containerEl, rt.handle);
    builder(rt, callbacks || {});
    rt.start();
    return rt.handle;
  }

  function getScienceCinema(codeOrInput) {
    let code = '';
    if (typeof codeOrInput === 'string') {
      code = codeOrInput.replace(/^cinema-/, '').padStart(2, '0');
    } else if (codeOrInput && typeof codeOrInput === 'object') {
      code = String(codeOrInput.code || (codeOrInput.media_id || '').replace(/^cinema-/, '') || '').padStart(2, '0');
    }
    const found = SCIENCE_CINEMA_CATALOG.find((ep) => ep.code === code);
    return found ? localizedCinema(found) : null;
  }

  function attachToTranaLabs(target) {
    const host = target || (typeof window !== 'undefined' ? window.TranaLabs : null);
    if (!host) {
      if (typeof window !== 'undefined') {
        window.TranaLabs = {
          version: '2.1.0-science',
          __sciencePatched: true,
          list: sciList,
          getById: sciGetById,
          mount: sciMount,
          unmount: sciUnmount,
          setMuted,
          isMuted,
          cinemaCatalog: () => SCIENCE_CINEMA_CATALOG.map(localizedCinema),
          openCinemaTheater: () => null,
          closeCinemaTheater: () => {},
          science: TranaScienceLabs,
        };
      }
      return;
    }
    if (host.__sciencePatched) return;

    const baseList = typeof host.list === 'function' ? host.list.bind(host) : () => [];
    const baseGetById = typeof host.getById === 'function' ? host.getById.bind(host) : () => null;
    const baseMount = typeof host.mount === 'function' ? host.mount.bind(host) : null;
    const baseUnmount = typeof host.unmount === 'function' ? host.unmount.bind(host) : () => {};
    const baseCinemaCatalog = typeof host.cinemaCatalog === 'function' ? host.cinemaCatalog.bind(host) : () => [];
    const baseOpenCinema = typeof host.openCinemaTheater === 'function' ? host.openCinemaTheater.bind(host) : null;

    host.__sciencePatched = true;

    host.list = function () {
      const seen = new Set();
      const out = [];
      const baseItems = baseList();
      for (let i = 0; i < baseItems.length; i++) {
        seen.add(baseItems[i].id);
        out.push(baseItems[i]);
      }
      const sciItems = sciList();
      for (let j = 0; j < sciItems.length; j++) {
        if (!seen.has(sciItems[j].id)) out.push(sciItems[j]);
      }
      return out;
    };

    host.getById = function (labId) {
      if (SCIENCE_BUILDERS[labId]) return sciGetById(labId);
      return baseGetById(labId);
    };

    host.unmount = function (containerEl) {
      sciUnmount(containerEl);
      baseUnmount(containerEl);
    };

    host.mount = function (containerEl, labId, callbacks) {
      if (SCIENCE_BUILDERS[labId]) {
        baseUnmount(containerEl);
        return sciMount(containerEl, labId, callbacks);
      }
      sciUnmount(containerEl);
      if (!baseMount) throw new Error(`TranaLabs.mount: unknown labId "${labId}"`);
      return baseMount(containerEl, labId, callbacks);
    };

    host.cinemaCatalog = function () {
      const byCode = new Map();
      const baseEps = baseCinemaCatalog();
      for (let i = 0; i < baseEps.length; i++) {
        byCode.set(String(baseEps[i].code).padStart(2, '0'), baseEps[i]);
      }
      for (let j = 0; j < SCIENCE_CINEMA_CATALOG.length; j++) {
        const ep = localizedCinema(SCIENCE_CINEMA_CATALOG[j]);
        byCode.set(ep.code, ep);
      }
      return Array.from(byCode.values()).sort((a, b) => Number(a.code) - Number(b.code));
    };

    host.openCinemaTheater = function (epInput, callbacks) {
      const extra = getScienceCinema(epInput);
      const merged = extra
        ? (typeof epInput === 'object' && epInput
          ? { ...extra, ...epInput, title: epInput.title || extra.title, chapters: (epInput.chapters && epInput.chapters.length) ? epInput.chapters : extra.chapters }
          : extra)
        : epInput;
      return baseOpenCinema ? baseOpenCinema(merged, callbacks) : null;
    };

    host.science = TranaScienceLabs;
  }

  const TranaScienceLabs = {
    version: '1.0.0',
    labs: SCIENCE_LABS_BASE.map((m) => ({ ...m })),
    list: sciList,
    getById: sciGetById,
    mount: sciMount,
    unmount: sciUnmount,
    cinemaCatalogScience: SCIENCE_CINEMA_CATALOG.map((ep) => ({ ...ep })),
    getScienceCinema,
    attachToTranaLabs,
    // Exposed pure science solvers for testing & AI tutor integration
    chemistry: {
      ELEMENTS_18,
      computeShells,
      analyzeAtom,
      checkCombustionBalance,
      computeTitrationPH,
      phToIndicatorColor,
    },
    physics: {
      computeInclineForces,
      solveCircuit,
      solveSnell,
      wavelengthToRgb,
    },
  };

  if (typeof window !== 'undefined') {
    window.TranaScienceLabs = TranaScienceLabs;
    attachToTranaLabs(window.TranaLabs);
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => attachToTranaLabs(window.TranaLabs), { once: true });
    }
  } else if (typeof globalThis !== 'undefined') {
    globalThis.TranaScienceLabs = TranaScienceLabs;
  }
})();
