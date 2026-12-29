/* ==========================================================================
   window.TranaI18n — Bilingual Swedish (🇸🇪 Svenska) & English (🇬🇧 English)
   Zero-dependency i18n engine for ce://trana (Twinton Observatory + Labs)
   Persists in localStorage['trana_lang'], supports ?lang=sv|en override,
   auto-detects sv* browsers, dispatches CustomEvent('trana:langchange').
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'trana_lang';
  const SUPPORTED = ['sv', 'en'];

  // Complete, natural, idiomatic Swedish & English dictionary
  const DICT = {
    en: {
      // Language controls
      'lang.code': 'en',
      'lang.name': 'English',
      'lang.sv_pill': '🇸🇪 SV',
      'lang.en_pill': '🇬🇧 EN',
      'lang.switch_aria': 'Switch language between Swedish and English',

      // Navigation tabs
      'nav.for_you': 'For You',
      'nav.shorts_labs': 'Shorts & Labs',
      'nav.learn': 'Learn',
      'nav.learn_kindly': 'Learn & Kindly',
      'nav.watch_cinema': 'Watch & 3D Cinema',
      'nav.cinema_live': '3D Cinema & Live',
      'nav.chat_voice': 'Chat & Voice',
      'nav.chat_gov': 'Chat & Gov',
      'nav.networks': 'Networks',
      'nav.orgs_search': 'Orgs & Search',
      'nav.mobile_for_you': 'For You',
      'nav.mobile_shorts': 'Shorts',
      'nav.mobile_cinema': 'Cinema',
      'nav.mobile_learn': 'Kindly',
      'nav.mobile_chat': 'Chat',
      'nav.mobile_networks': 'Mesh',

      // Builder HUD & 6 Ranks
      'hud.builder_xp': 'Builder XP',
      'hud.streak': 'Streak',
      'hud.streak_days': '{n}d streak',
      'hud.level_short': 'Lv {n}',
      'hud.xp_total': '{xp} XP',
      'hud.mastered': 'MASTERED ✓',
      'hud.paused': 'PAUSED',
      'hud.idle': 'IDLE',
      'hud.challenge_complete': 'Challenge Complete!',
      'rank.1': 'Curious Explorer',
      'rank.2': 'Lab Tinkerer',
      'rank.3': '3D World Builder',
      'rank.4': 'Game Maker',
      'rank.5': 'Young Founder',
      'rank.6': 'Mesh Architect',

      // Common Buttons & Actions
      'btn.play_60fps': 'Play 60 FPS',
      'btn.watch_cinema': 'Watch 3D Cinema',
      'btn.sv_dub': 'Swedish Dub',
      'btn.en_audio': 'English',
      'btn.ask_kindly': 'Ask Kindly',
      'btn.build_foreman': 'Build in Foreman',
      'btn.like': 'Like',
      'btn.skip': 'Skip',
      'btn.share_remix': 'Share Remix Seed',
      'btn.copy_seed': 'Copy Shareable Seed',
      'btn.load_seed': 'Load Seed',
      'btn.apply_seed': 'Load Into Lab',
      'btn.cancel': 'Cancel',
      'btn.close': 'Close',
      'btn.reset': 'Reset',
      'btn.sfx_on': 'SFX On',
      'btn.sfx_off': 'SFX Off',
      'btn.sfx_muted': 'Muted',
      'btn.theme': 'Theme',
      'btn.create_account': 'Create Account (5s)',
      'btn.open_tab': 'Open Tab ↗',
      'btn.mark_watched': 'Mark Watched',
      'btn.all_videos_live': 'All Videos & Live →',

      // Section Headings & Filters
      'section.featured_lab': 'Featured Playable Lab',
      'section.featured_lab_eyebrow': 'PLAY RIGHT NOW · 60 FPS INTERACTIVE MINI-LABS (BETTER THAN PASSIVE VIDEOS)',
      'section.cinema_10': '3D Cinema — 10 Interactive Films',
      'section.cinema_eyebrow': 'ORIGINAL INTERACTIVE 3D CINEMA · SELF-HOSTED ON CE://TRANA',
      'section.for_you_feed': 'Your For You Feed',
      'section.for_you_sub': 'Every card explains why it was picked. Like, play, watch, or skip to teach the open-source recommender.',
      'section.why_picked': 'Why:',
      'section.chapters': 'Chapters',
      'filter.all': 'All',
      'filter.playable_labs': 'Playable Labs',
      'filter.cinema_3d': '3D Cinema',
      'filter.shorts_60s': '60s Shorts',
      'filter.cenet_games': 'ce-net Games',
      'badge.sv_dub': '🇸🇪 SV DUB',
      'badge.interactive_3d': '3D THEATER',
      'badge.discovery_pick': '✨ Discovery Pick',

      // 10 Interactive 3D Cinema Films (cinema-07 .. cinema-16)
      'cinema.07.title': '1 Human vs 1,000,000 Robots in 24 Hours',
      'cinema.07.hook': 'One human with a shovel vs 1,000,000 robots sharing one map — watch what breaks when robot #13 arrives!',
      'cinema.08.title': 'From a Tiny House to a Machine Bigger Than the Sun',
      'cinema.08.hook': 'One brass hinge on a roof scales all the way to a solar megastructure bigger than the Sun — where does engineering break?',
      'cinema.09.title': 'What If Everyone on Earth Lived in One Building?',
      'cinema.09.hook': 'All 8 billion humans under ONE roof — follow Mina’s morning commute and the wild water & food supply puzzle!',
      'cinema.10.title': 'Earth After 1,000 Years With and Without Humans',
      'cinema.10.hook': 'Same rain, two subway stations, 1,000 years — watch one brass strip decide which world survives!',
      'cinema.11.title': 'What Could 8 Billion People Build in One Day?',
      'cinema.11.hook': '8 billion builders, 24 hours on the clock, and ONE narrow bridge deciding how many towns get built before the rain!',
      'cinema.12.title': 'What If We Built the Same City on All 8 Planets?',
      'cinema.12.hook': 'Where do you even put the floor on Saturn? Tour floating Venus streets, Mars workshops, and every planet in 3D!',
      'cinema.13.title': 'Inside a Minecraft World Made of 1 Billion Real Physics Voxels',
      'cinema.13.hook': 'What happens when every single block actually obeys gravity, structural stress, and chain-reaction TNT shockwaves?',
      'cinema.14.title': 'How a 14-Year-Old Built a Drone Swarm & Micro-Factory From Spare Parts',
      'cinema.14.hook': 'From $2 salvaged power-tool cells to an autonomous racing quadcopter fleet — see how real hardware builders skip the hype!',
      'cinema.15.title': 'How 100 Lines of Code Create an Infinite Living Planet',
      'cinema.15.hook': 'Watch procedural noise, hydraulic river carving, and 60 FPS LOD chunks grow an entire playable world from one tiny seed!',
      'cinema.16.title': 'What If Every Kid on Earth Could Launch a Real Company in One Weekend?',
      'cinema.16.hook': 'Zero middlemen, open blueprints, local 3D printers, and global mesh markets — tour the creator economy of 2030!',

      // All 10 Playable Mini-Labs (Base 6 + V2 4)
      'lab.voxel-physics.title': 'Smash a 3D-Style Voxel Tower — Live 60 FPS Physics',
      'lab.voxel-physics.short': 'Voxel Physics Smash',
      'lab.voxel-physics.hook': 'Tap to drop glowing 2.5D voxels, warp gravity from Zero-G to Jupiter, and trigger a shockwave smash.',
      'lab.rocket-orbit.title': 'Escape Earth Gravity — Rocket Thrust Lab',
      'lab.rocket-orbit.short': 'Rocket Orbit Lab',
      'lab.rocket-orbit.hook': 'Balance thrust, fuel mass, and rocket staging to break past the 100 km Kármán line into 200 km orbit.',
      'lab.robot-pwm.title': 'Overclock a Robot Wheel Without Blowing the Fuse',
      'lab.robot-pwm.short': 'Robot PWM Overclock',
      'lab.robot-pwm.hook': 'Dial Voltage, Resistance, and PWM Duty on a live oscilloscope to hit 220+ RPM without tripping the 3.0 A fuse.',
      'lab.weekend-biz.title': '$0 to First $500 Weekend Business Simulator',
      'lab.weekend-biz.short': 'Weekend Business Sim',
      'lab.weekend-biz.hook': 'Pick a real starter venture, tune price vs. craft quality, and run a 7-day launch with live customer reactions.',
      'lab.ai-gradient.title': 'Train an AI Brain Live — Gradient Descent',
      'lab.ai-gradient.short': 'AI Gradient Descent',
      'lab.ai-gradient.hook': 'Drop an AI weight marble onto a neural loss landscape and tune learning rate to reach the global minimum.',
      'lab.planet-gravity.title': 'How High Can You Jump on All 8 Planets?',
      'lab.planet-gravity.short': '8-Planet Gravity Jump',
      'lab.planet-gravity.hook': 'Jump across Mercury, Mars, Earth, Jupiter, Saturn, Uranus, and Neptune with real gravitational physics.',

      // New V2 Lab 7: TNT Voxel Destruction Arena
      'lab.tnt-voxel-arena.title': 'TNT Voxel Destruction Arena — 3D Isometric Chain Explosions',
      'lab.tnt-voxel-arena.short': 'TNT Voxel Arena',
      'lab.tnt-voxel-arena.badge': '3D VOXEL SANDBOX',
      'lab.tnt-voxel-arena.hook': 'Build stone towers, wire up TNT chain reactions, fire cannonballs, mix Water + Lava into Obsidian, and collapse the castle!',
      'lab.tnt-voxel-arena.goal': 'Goal: Reach 75% Collapse OR Build Lava Bridge',
      'lab.tnt-voxel-arena.tool_block': '🧱 Place Block',
      'lab.tnt-voxel-arena.tool_tnt': '💣 Place TNT',
      'lab.tnt-voxel-arena.tool_detonate': '🔥 Detonate Chain!',
      'lab.tnt-voxel-arena.tool_cannon': '💥 Cannon Shot',
      'lab.tnt-voxel-arena.tool_fluid': '🌊 Water/Lava',
      'lab.tnt-voxel-arena.fluid_water': '💧 Water',
      'lab.tnt-voxel-arena.fluid_lava': '🌋 Lava',
      'lab.tnt-voxel-arena.rebuild': '🏰 Rebuild Castle',
      'lab.tnt-voxel-arena.win_collapse': 'Castle Demolished ({pct}% Collapse)!',
      'lab.tnt-voxel-arena.win_bridge': 'Lava Moat Bridge Built!',
      'lab.tnt-voxel-arena.hud_collapse': 'COLLAPSE',
      'lab.tnt-voxel-arena.hud_tnt': 'TNT ARMED',
      'lab.tnt-voxel-arena.hud_debris': 'DEBRIS',
      'lab.tnt-voxel-arena.hud_obsidian': 'OBSIDIAN',
      'lab.tnt-voxel-arena.hint': 'Tap castle to build, drop TNT, shoot cannonballs, or pour Water onto Lava to forge Obsidian!',

      // New V2 Lab 8: FPV Quadcopter Ring Race
      'lab.fpv-drone-race.title': 'FPV Quadcopter Ring Race — 60 FPS Flight Physics',
      'lab.fpv-drone-race.short': 'FPV Drone Race',
      'lab.fpv-drone-race.badge': 'FPV FLIGHT SIM',
      'lab.fpv-drone-race.hook': 'Fly an acrobatic FPV drone through 8 neon rings and turbo boost gates — race your own personal best ghost!',
      'lab.fpv-drone-race.goal': 'Goal: Clear All 8 Neon Rings',
      'lab.fpv-drone-race.bank_left': '◀ Bank Left',
      'lab.fpv-drone-race.thrust': '▲ Thrust',
      'lab.fpv-drone-race.bank_right': '▶ Bank Right',
      'lab.fpv-drone-race.boost': '⚡ Boost',
      'lab.fpv-drone-race.restart': '🏁 Restart Lap',
      'lab.fpv-drone-race.clear_ghost': '👻 Clear PB',
      'lab.fpv-drone-race.win': '8-Ring FPV Course Cleared in {time}s!',
      'lab.fpv-drone-race.hud_ring': 'RING',
      'lab.fpv-drone-race.hud_time': 'TIME',
      'lab.fpv-drone-race.hud_speed': 'SPEED',
      'lab.fpv-drone-race.hud_pb': 'BEST',
      'lab.fpv-drone-race.hint': 'WASD / Arrows / Space OR touch-drag anywhere on canvas to fly through rings & cyan boost gates!',

      // New V2 Lab 9: Instant Platformer Game Maker
      'lab.game-maker-studio.title': 'Instant Platformer Game Maker — Paint & Play in <100ms',
      'lab.game-maker-studio.short': 'Game Maker Studio',
      'lab.game-maker-studio.badge': 'GAME MAKER',
      'lab.game-maker-studio.hook': 'Paint ground, lava, bounce springs, coins, and patrol bots — hit PLAY instantly and share your Remix Seed!',
      'lab.game-maker-studio.goal': 'Goal: Beat Your Custom Level (Reach 🚩 Flag)',
      'lab.game-maker-studio.play': '▶ PLAY MY GAME',
      'lab.game-maker-studio.edit': '✏️ EDIT LEVEL',
      'lab.game-maker-studio.tile_ground': '🧱 Ground',
      'lab.game-maker-studio.tile_lava': '🔥 Lava',
      'lab.game-maker-studio.tile_spring': '⬆️ Bounce Spring',
      'lab.game-maker-studio.tile_coin': '🪙 Coin',
      'lab.game-maker-studio.tile_enemy': '👾 Patrol Enemy',
      'lab.game-maker-studio.tile_flag': '🚩 Flag Goal',
      'lab.game-maker-studio.tile_erase': '🧹 Erase',
      'lab.game-maker-studio.preset_starter': 'Starter',
      'lab.game-maker-studio.preset_gauntlet': 'Lava Run',
      'lab.game-maker-studio.preset_sky': 'Sky Springs',
      'lab.game-maker-studio.clear': 'Clear',
      'lab.game-maker-studio.win': 'Custom Level Cleared! ({coins} coins)',
      'lab.game-maker-studio.seed_placeholder': 'Paste TRANA-LVL1-... seed code here',
      'lab.game-maker-studio.seed_copied': 'Shareable level seed copied! Send it to challenge a friend!',
      'lab.game-maker-studio.seed_loaded': 'Loaded challenge level from Remix Seed! Hit PLAY!',
      'lab.game-maker-studio.seed_invalid': 'Invalid level seed code — check that you copied the full TRANA-LVL1 code.',
      'lab.game-maker-studio.hint_edit': 'Click or drag on the grid to paint tiles · Right-click erases · Hit ▶ PLAY MY GAME!',
      'lab.game-maker-studio.hint_play': 'WASD / Arrows / Space or tap pads below · Stomp 👾 bots · Grab 🪙 coins · Reach 🚩 Flag!',

      // New V2 Lab 10: Game Music & Phonk Beat Sequencer
      'lab.synth-beat-lab.title': 'Game Music & Phonk Beat Sequencer — Live Web Audio Synth',
      'lab.synth-beat-lab.short': 'Synth Beat Lab',
      'lab.synth-beat-lab.badge': 'WEB AUDIO SYNTH',
      'lab.synth-beat-lab.hook': 'Craft 16-step Boss Battle, Minecraft Chill, and Cyber Phonk beats with 808 kicks & cowbells — export your Beat Seed!',
      'lab.synth-beat-lab.goal': 'Goal: Edit 3+ Steps & Drop a Full Bar (or Export Seed)',
      'lab.synth-beat-lab.play': '▶ Play Beat',
      'lab.synth-beat-lab.stop': '⏸ Stop',
      'lab.synth-beat-lab.export_seed': '🔗 Export Beat Seed',
      'lab.synth-beat-lab.load_seed': '📥 Load Beat',
      'lab.synth-beat-lab.preset_boss': '⚔️ Boss Battle',
      'lab.synth-beat-lab.preset_chill': '🌲 Minecraft Chill',
      'lab.synth-beat-lab.preset_phonk': '🏎️ Cyber Phonk',
      'lab.synth-beat-lab.randomize': '🎲 Remix',
      'lab.synth-beat-lab.clear': '🧹 Clear',
      'lab.synth-beat-lab.track_kick': '808 Kick',
      'lab.synth-beat-lab.track_snare': 'Snare',
      'lab.synth-beat-lab.track_hat': 'Hi-Hat',
      'lab.synth-beat-lab.track_cowbell': 'Phonk Cowbell',
      'lab.synth-beat-lab.track_bass': 'Chiptune Bass',
      'lab.synth-beat-lab.track_arp': 'Lead Arp',
      'lab.synth-beat-lab.win': 'Original Game Beat Dropped ({bpm} BPM)!',
      'lab.synth-beat-lab.seed_placeholder': 'Paste TRANA-BEAT1-... beat seed here',
      'lab.synth-beat-lab.seed_copied': 'Beat Seed copied! Share your track with friends!',
      'lab.synth-beat-lab.seed_loaded': 'Loaded remix beat ({bpm} BPM)! Press Play!',
      'lab.synth-beat-lab.seed_invalid': 'Invalid beat seed — check the full TRANA-BEAT1 code.',
      'lab.synth-beat-lab.hint': 'Tap pads to program 16 steps · Tap track names to mute · Load presets or export your Beat Seed!',

      // All Builder Quests (5 base + 4 v2 quests)
      'quest.quest-first-cinema.title': '3D Cinema Explorer',
      'quest.quest-first-cinema.hook': 'Finish any Interactive 3D Cinema episode to unlock your Explorer badge and +50 bonus XP!',
      'quest.quest-voxel-smasher.title': 'Physics Tower Smasher',
      'quest.quest-voxel-smasher.hook': 'Beat the 3D Voxel Physics mini-lab to earn your first 60 FPS Game Physics badge!',
      'quest.quest-orbit-commander.title': 'Orbit Commander',
      'quest.quest-orbit-commander.hook': 'Solve any Space mini-lab without burning up on reentry for +75 bonus XP!',
      'quest.quest-weekend-founder.title': 'First $500 Founder',
      'quest.quest-weekend-founder.hook': 'Beat the $0 to $500 Weekend Business Simulator and launch your founder streak!',
      'quest.quest-mesh-remixer.title': 'Remix & Ship on ce-net',
      'quest.quest-mesh-remixer.hook': 'Remix any game, mini-lab, or 3D episode into your own open-source ce-net build!',
      'quest.quest-tnt-demolition.title': 'TNT Chain Master',
      'quest.quest-tnt-demolition.hook': 'Collapse 75%+ of the 3D voxel castle or build a lava bridge in TNT Voxel Arena!',
      'quest.quest-fpv-ace.title': 'FPV Ring Ace',
      'quest.quest-fpv-ace.hook': 'Clear all 8 glowing neon rings in the FPV Quadcopter Ring Race!',
      'quest.quest-level-architect.title': 'Level Architect',
      'quest.quest-level-architect.hook': 'Build, beat, and share your own platformer Remix Seed in Game Maker Studio!',
      'quest.quest-beat-producer.title': 'Phonk Beat Producer',
      'quest.quest-beat-producer.hook': 'Compose a 16-step game soundtrack and export your Beat Seed in Synth Beat Lab!',
    },

    sv: {
      // Språkval
      'lang.code': 'sv',
      'lang.name': 'Svenska',
      'lang.sv_pill': '🇸🇪 SV',
      'lang.en_pill': '🇬🇧 EN',
      'lang.switch_aria': 'Byt språk mellan svenska och engelska',

      // Navigeringsflikar
      'nav.for_you': 'För dig',
      'nav.shorts_labs': 'Kortisar & Labb',
      'nav.learn': 'Lär dig',
      'nav.learn_kindly': 'Lär dig & Kindly',
      'nav.watch_cinema': '3D-Bio & Video',
      'nav.cinema_live': '3D-Bio & Live',
      'nav.chat_voice': 'Chatt & Röst',
      'nav.chat_gov': 'Chatt & Röst',
      'nav.networks': 'Nätverk',
      'nav.orgs_search': 'Grupper & Sök',
      'nav.mobile_for_you': 'För dig',
      'nav.mobile_shorts': 'Kortisar',
      'nav.mobile_cinema': '3D-Bio',
      'nav.mobile_learn': 'Kindly',
      'nav.mobile_chat': 'Chatt',
      'nav.mobile_networks': 'Nätverk',

      // Byggar-HUD & 6 Ranker
      'hud.builder_xp': 'Byggar-XP',
      'hud.streak': 'Svit',
      'hud.streak_days': '{n}d svit',
      'hud.level_short': 'Nivå {n}',
      'hud.xp_total': '{xp} XP',
      'hud.mastered': 'KLARAD ✓',
      'hud.paused': 'PAUSAD',
      'hud.idle': 'VILA',
      'hud.challenge_complete': 'Utmaning avklarad!',
      'rank.1': 'Nyfiken Utforskare',
      'rank.2': 'Labb-Uppfinnare',
      'rank.3': '3D-Världsbyggare',
      'rank.4': 'Spelskapare',
      'rank.5': 'Ung Grundare',
      'rank.6': 'Nätverksarkitekt',

      // Knappar & Åtgärder
      'btn.play_60fps': 'Spela 60 FPS',
      'btn.watch_cinema': 'Se i 3D-Bio',
      'btn.sv_dub': '🇸🇪 Svensk röst',
      'btn.en_audio': '🇬🇧 Engelska',
      'btn.ask_kindly': 'Fråga Kindly',
      'btn.build_foreman': 'Bygg i Foreman',
      'btn.like': 'Gilla',
      'btn.skip': 'Hoppa över',
      'btn.share_remix': 'Dela Remix-kod',
      'btn.copy_seed': 'Kopiera Delningskod',
      'btn.load_seed': 'Ladda Kod',
      'btn.apply_seed': 'Ladda i Labbet',
      'btn.cancel': 'Avbryt',
      'btn.close': 'Stäng',
      'btn.reset': 'Återställ',
      'btn.sfx_on': 'Ljud På',
      'btn.sfx_off': 'Ljud Av',
      'btn.sfx_muted': 'Tyst',
      'btn.theme': 'Tema',
      'btn.create_account': 'Skapa konto (5s)',
      'btn.open_tab': 'Öppna flik ↗',
      'btn.mark_watched': 'Markera sedd',
      'btn.all_videos_live': 'Alla filmer & Live →',

      // Sektioner & Filter
      'section.featured_lab': 'Utvalt Spel-Labb',
      'section.featured_lab_eyebrow': 'SPELA DIREKT · 60 FPS INTERAKTIVA SPEL-LABB (ROLIGARE ÄN VANLIG VIDEO)',
      'section.cinema_10': '3D-Bio — 10 Interaktiva Filmer',
      'section.cinema_eyebrow': 'ORIGINAL INTERAKTIV 3D-BIO · DIREKT PÅ CE://TRANA',
      'section.for_you_feed': 'Ditt För dig-flöde',
      'section.for_you_sub': 'Varje kort visar varför det valdes. Gilla, spela, titta eller hoppa över för att träna det öppna flödet.',
      'section.why_picked': 'Varför:',
      'section.chapters': 'Kapitel',
      'filter.all': 'Alla',
      'filter.playable_labs': 'Spel-Labb',
      'filter.cinema_3d': '3D-Bio',
      'filter.shorts_60s': '60s Kortisar',
      'filter.cenet_games': 'ce-net-Spel',
      'badge.sv_dub': '🇸🇪 SVENSK RÖST',
      'badge.interactive_3d': '3D-BIO',
      'badge.discovery_pick': '✨ Upptäckartips',

      // Alla 10 Interaktiva 3D-Bio-Filmer (cinema-07 .. cinema-16)
      'cinema.07.title': '1 Människa mot 1 000 000 Robotar på 24 Timmar',
      'cinema.07.hook': 'En människa med spade mot en miljon robotar på samma karta — se vad som brakar ihop när robot #13 dyker upp!',
      'cinema.08.title': 'Från ett Litet Hus till en Maskin Större än Solen',
      'cinema.08.hook': 'Ett litet mässingsgångjärn på ett tak skalas upp till en solmaskin större än solen — var brister tekniken?',
      'cinema.09.title': 'Tänk om Alla på Jorden Bodde i Ett Enda Hus?',
      'cinema.09.hook': 'Alla 8 miljarder människor under ETT tak — följ Minas morgonväg till skolan och det galna vatten- och matpusslet!',
      'cinema.10.title': 'Jorden Efter 1 000 År Med och Utan Människor',
      'cinema.10.hook': 'Samma regn, två tunnelbanestationer, 1 000 år — se en enda mässingslist avgöra vilken värld som överlever!',
      'cinema.11.title': 'Vad Kan 8 Miljarder Människor Bygga på En Dag?',
      'cinema.11.hook': '8 miljarder byggare, 24 timmar på klockan och EN smal bro som avgör hur många hus som står klara före regnet!',
      'cinema.12.title': 'Hur Skulle Samma Stad Se Ut på Alla 8 Planeter?',
      'cinema.12.hook': 'Var lägger man ens golvet på Saturnus? Utforska svävande gator på Venus, verkstäder på Mars och alla planeter i 3D!',
      'cinema.13.title': 'Inuti en Minecraft-Värld av 1 Miljard Riktiga Fysik-Voxlar',
      'cinema.13.hook': 'Vad händer när varenda block faktiskt lyder gravitation, bärighet och kedjereaktioner från TNT-tryckvågor?',
      'cinema.14.title': 'Hur en 14-Åring Byggde en Drönarsvärm & Mikrofabrik av Reservdelar',
      'cinema.14.hook': 'Från billiga skrotbatterier till en egen racingdrönarflotta — se hur riktiga uppfinnare bygger på riktigt!',
      'cinema.15.title': 'Hur 100 Rader Kod Skapar en Oändlig Levande Planet',
      'cinema.15.hook': 'Se hur procedur-brus, floder och 60 FPS-block växer till en hel spelbar planet ur en enda liten kodnyckel!',
      'cinema.16.title': 'Tänk om Varje Ungdom på Jorden Kunde Starta Företag på En Helg?',
      'cinema.16.hook': 'Inga mellanhänder, öppna ritningar, lokala 3D-skrivare och globala marknader — häng med till 2030 års skaparekonomi!',

      // Alla 10 Spelbara Mini-Labb (6 bas + 4 nya v2)
      'lab.voxel-physics.title': 'Krossa ett 3D-Voxeltorn — Live 60 FPS Fysik',
      'lab.voxel-physics.short': 'Voxel-Fysik',
      'lab.voxel-physics.hook': 'Tryck för att släppa glödande block, vrid gravitationen från noll-G till Jupiter och smäll av tryckvågen!',
      'lab.rocket-orbit.title': 'Rymdraket till Omloppsbana — Dragkraftslabb',
      'lab.rocket-orbit.short': 'Raket-Labb',
      'lab.rocket-orbit.hook': 'Balansera dragkraft, bränsle och raketsteg för att spränga 100 km-gränsen och nå omloppsbana på 200 km.',
      'lab.robot-pwm.title': 'Överklocka ett Robothjul Utan att Säkringen Går',
      'lab.robot-pwm.short': 'Robot-PWM',
      'lab.robot-pwm.hook': 'Rattta spänning, resistans och PWM på ett live-oscilloskop för 220+ RPM utan att bränna 3,0 A-säkringen.',
      'lab.weekend-biz.title': '0 kr till Första 5 000 kr — Helgföretag-Simulator',
      'lab.weekend-biz.short': 'Helgföretag',
      'lab.weekend-biz.hook': 'Välj din första produkt, trimma pris mot kvalitet och kör en 7-dagars lansering med riktiga kundreaktioner.',
      'lab.ai-gradient.title': 'Träna en AI-Hjärna Live — Gradient Descent',
      'lab.ai-gradient.short': 'AI-Hjärna',
      'lab.ai-gradient.hook': 'Släpp en AI-kula i ett förlustlandskap och ställ in inlärningstakten så den hittar dalens botten.',
      'lab.planet-gravity.title': 'Hur Högt Kan Du Hoppa på Alla 8 Planeter?',
      'lab.planet-gravity.short': '8 Planeter',
      'lab.planet-gravity.hook': 'Hoppa på Merkurius, Mars, Jorden, Jupiter, Saturnus, Uranus och Neptunus med äkta gravitationsfysik.',

      // Nytt V2-Labb 7: TNT-Voxel-Arena
      'lab.tnt-voxel-arena.title': 'TNT-Voxel-Arena — 3D-Isometriska Kedjeexplosioner',
      'lab.tnt-voxel-arena.short': 'TNT-Voxel-Arena',
      'lab.tnt-voxel-arena.badge': '3D VOXEL-SANDBLÅDA',
      'lab.tnt-voxel-arena.hook': 'Bygg borgar, rigga TNT-kedjor, skjut kanonkulor, blanda Vatten + Lava till Obsidian och jämna slottet med marken!',
      'lab.tnt-voxel-arena.goal': 'Mål: Nå 75% Ras ELLER Bygg Bro över Lavan',
      'lab.tnt-voxel-arena.tool_block': '🧱 Bygg Block',
      'lab.tnt-voxel-arena.tool_tnt': '💣 Placera TNT',
      'lab.tnt-voxel-arena.tool_detonate': '🔥 Spräng Kedja!',
      'lab.tnt-voxel-arena.tool_cannon': '💥 Kanonskott',
      'lab.tnt-voxel-arena.tool_fluid': '🌊 Vatten/Lava',
      'lab.tnt-voxel-arena.fluid_water': '💧 Vatten',
      'lab.tnt-voxel-arena.fluid_lava': '🌋 Lava',
      'lab.tnt-voxel-arena.rebuild': '🏰 Bygg om Slottet',
      'lab.tnt-voxel-arena.win_collapse': 'Slottet Sprängt ({pct}% Ras)!',
      'lab.tnt-voxel-arena.win_bridge': 'Lavabro Färdigbyggd!',
      'lab.tnt-voxel-arena.hud_collapse': 'RAS',
      'lab.tnt-voxel-arena.hud_tnt': 'RIGGAD TNT',
      'lab.tnt-voxel-arena.hud_debris': 'SPLITTER',
      'lab.tnt-voxel-arena.hud_obsidian': 'OBSIDIAN',
      'lab.tnt-voxel-arena.hint': 'Tryck på slottet för att bygga, placera TNT, skjuta kanon eller hälla Vatten på Lava till Obsidian!',

      // Nytt V2-Labb 8: FPV-Drönarrace
      'lab.fpv-drone-race.title': 'FPV-Drönarrace — 60 FPS Flygfysik & Spökvarv',
      'lab.fpv-drone-race.short': 'FPV-Drönarrace',
      'lab.fpv-drone-race.badge': 'FPV-FLYGSIMULATOR',
      'lab.fpv-drone-race.hook': 'Flyg en snabb FPV-drönare genom 8 glödande neonringar och turbo-portar — tävla mot ditt eget rekordspöke!',
      'lab.fpv-drone-race.goal': 'Mål: Flyg Igenom Alla 8 Neonringar',
      'lab.fpv-drone-race.bank_left': '◀ Luta Vänster',
      'lab.fpv-drone-race.thrust': '▲ Gas / Lyft',
      'lab.fpv-drone-race.bank_right': '▶ Luta Höger',
      'lab.fpv-drone-race.boost': '⚡ Turbo',
      'lab.fpv-drone-race.restart': '🏁 Starta om Varv',
      'lab.fpv-drone-race.clear_ghost': '👻 Rensa Rekord',
      'lab.fpv-drone-race.win': 'Alla 8 FPV-Ringar Klarade på {time}s!',
      'lab.fpv-drone-race.hud_ring': 'RING',
      'lab.fpv-drone-race.hud_time': 'TID',
      'lab.fpv-drone-race.hud_speed': 'FART',
      'lab.fpv-drone-race.hud_pb': 'REKORD',
      'lab.fpv-drone-race.hint': 'WASD / Piltangenter / Mellanslag ELLER dra med finger/mus direkt på skärmen för att styra!',

      // Nytt V2-Labb 9: Bygg Ditt Eget Spel
      'lab.game-maker-studio.title': 'Bygg Ditt Eget Spel — Måla & Spela Direkt (<100ms)',
      'lab.game-maker-studio.short': 'Bygg Ditt Eget Spel',
      'lab.game-maker-studio.badge': 'SPELSKAPARSTUDIO',
      'lab.game-maker-studio.hook': 'Måla mark, lava, studsfjädrar, mynt och fiender — klicka SPELA direkt och dela din Remix-kod!',
      'lab.game-maker-studio.goal': 'Mål: Klara Din Egen Bana (Nå 🚩 Målflaggan)',
      'lab.game-maker-studio.play': '▶ SPELA MITT SPEL',
      'lab.game-maker-studio.edit': '✏️ REDIGERA BANA',
      'lab.game-maker-studio.tile_ground': '🧱 Mark',
      'lab.game-maker-studio.tile_lava': '🔥 Lava',
      'lab.game-maker-studio.tile_spring': '⬆️ Studsfjäder',
      'lab.game-maker-studio.tile_coin': '🪙 Mynt',
      'lab.game-maker-studio.tile_enemy': '👾 Fiende',
      'lab.game-maker-studio.tile_flag': '🚩 Målflagga',
      'lab.game-maker-studio.tile_erase': '🧹 Sudda',
      'lab.game-maker-studio.preset_starter': 'Startbana',
      'lab.game-maker-studio.preset_gauntlet': 'Lavabana',
      'lab.game-maker-studio.preset_sky': 'Himmelshopp',
      'lab.game-maker-studio.clear': 'Rensa',
      'lab.game-maker-studio.win': 'Din Egen Bana Avklarad! ({coins} mynt)',
      'lab.game-maker-studio.seed_placeholder': 'Klistra in TRANA-LVL1-... kod här',
      'lab.game-maker-studio.seed_copied': 'Delningskod kopierad! Skicka den och utmana någon att klara banan!',
      'lab.game-maker-studio.seed_loaded': 'Laddade utmaningsbana från Remix-kod! Tryck på SPELA!',
      'lab.game-maker-studio.seed_invalid': 'Ogiltig bankod — kolla att hela TRANA-LVL1-koden kom med.',
      'lab.game-maker-studio.hint_edit': 'Klicka eller dra på rutnätet för att måla · Högerklick suddar · Tryck ▶ SPELA MITT SPEL!',
      'lab.game-maker-studio.hint_play': 'WASD / Piltangenter / Mellanslag eller knappar nedan · Hoppa på 👾 · Samla 🪙 · Nå 🚩!',

      // Nytt V2-Labb 10: Spelmusik-Studio
      'lab.synth-beat-lab.title': 'Spelmusik-Studio — 16-Stegs Phonk & Chiptune Synth',
      'lab.synth-beat-lab.short': 'Spelmusik-Studio',
      'lab.synth-beat-lab.badge': 'WEB AUDIO SYNTH',
      'lab.synth-beat-lab.hook': 'Skapa egna 16-stegs Boss Battle-, Minecraft Chill- och Cyber Phonk-beats med 808 & koskälla — exportera Beat-kod!',
      'lab.synth-beat-lab.goal': 'Mål: Ändra 3+ Steg & Spela 1 Takt (eller Exportera Kod)',
      'lab.synth-beat-lab.play': '▶ Spela Beat',
      'lab.synth-beat-lab.stop': '⏸ Stoppa',
      'lab.synth-beat-lab.export_seed': '🔗 Exportera Beat-kod',
      'lab.synth-beat-lab.load_seed': '📥 Ladda Beat',
      'lab.synth-beat-lab.preset_boss': '⚔️ Boss Battle',
      'lab.synth-beat-lab.preset_chill': '🌲 Minecraft Chill',
      'lab.synth-beat-lab.preset_phonk': '🏎️ Cyber Phonk',
      'lab.synth-beat-lab.randomize': '🎲 Slumpa',
      'lab.synth-beat-lab.clear': '🧹 Rensa',
      'lab.synth-beat-lab.track_kick': '808 Bas',
      'lab.synth-beat-lab.track_snare': 'Virvel',
      'lab.synth-beat-lab.track_hat': 'Hi-Hat',
      'lab.synth-beat-lab.track_cowbell': 'Phonk-Koskälla',
      'lab.synth-beat-lab.track_bass': 'Chiptune-Bas',
      'lab.synth-beat-lab.track_arp': 'Lead-Arp',
      'lab.synth-beat-lab.win': 'Eget Spel-Beat Släppt ({bpm} BPM)!',
      'lab.synth-beat-lab.seed_placeholder': 'Klistra in TRANA-BEAT1-... beat-kod här',
      'lab.synth-beat-lab.seed_copied': 'Beat-kod kopierad! Dela ditt beat med kompisar!',
      'lab.synth-beat-lab.seed_loaded': 'Laddade remix-beat ({bpm} BPM)! Tryck Spela!',
      'lab.synth-beat-lab.seed_invalid': 'Ogiltig beat-kod — kolla att hela TRANA-BEAT1-koden kom med.',
      'lab.synth-beat-lab.hint': 'Tryck på rutorna för 16 steg · Tryck på spårnamn för mute · Testa presets eller exportera Beat-kod!',

      // Alla Byggar-Uppdrag (5 bas + 4 nya v2)
      'quest.quest-first-cinema.title': '3D-Bio-Utforskare',
      'quest.quest-first-cinema.hook': 'Se klart valfri interaktiv 3D-biofilm för att låsa upp ditt Utforskar-märke och +50 bonus-XP!',
      'quest.quest-voxel-smasher.title': 'Fysiktorn-Krossare',
      'quest.quest-voxel-smasher.hook': 'Klara 3D-Voxelfysiklabbet och ta ditt första 60 FPS Spelfysik-märke!',
      'quest.quest-orbit-commander.title': 'Rymdkommendör',
      'quest.quest-orbit-commander.hook': 'Klara ett rymdlabb utan att brinna upp vid återinträdet för +75 bonus-XP!',
      'quest.quest-weekend-founder.title': 'Första Helggrundaren',
      'quest.quest-weekend-founder.hook': 'Klara Helgföretag-simulatorn och starta din grundarsvit!',
      'quest.quest-mesh-remixer.title': 'Remixa & Skeppa på ce-net',
      'quest.quest-mesh-remixer.hook': 'Remixa ett spel, labb eller 3D-avsnitt till ditt eget öppna ce-net-bygge!',
      'quest.quest-tnt-demolition.title': 'TNT-Kedjemästare',
      'quest.quest-tnt-demolition.hook': 'Spräng 75%+ av 3D-voxelslottet eller bygg en säker bro över lavan i TNT-Voxel-Arenan!',
      'quest.quest-fpv-ace.title': 'FPV-Ringess',
      'quest.quest-fpv-ace.hook': 'Flyg igenom alla 8 glödande neonringar i FPV-Drönarracet!',
      'quest.quest-level-architect.title': 'Ban-Arkitekt',
      'quest.quest-level-architect.hook': 'Bygg, klara och dela din egen plattformsbana med en Remix-kod i Bygg Ditt Eget Spel!',
      'quest.quest-beat-producer.title': 'Phonk-Beatproducent',
      'quest.quest-beat-producer.hook': 'Skapa ett 16-stegs spelbeat och exportera din Beat-kod i Spelmusik-Studion!',
    },
  };

  // Alias map: allows direct lookup by exact English display label (e.g. t('For You') -> 'För dig')
  const LITERAL_ALIASES = {
    'For You': 'nav.for_you',
    'Shorts & Labs': 'nav.shorts_labs',
    'Learn': 'nav.learn',
    'Learn & Kindly': 'nav.learn_kindly',
    'Watch & 3D Cinema': 'nav.watch_cinema',
    '3D Cinema & Live': 'nav.cinema_live',
    'Chat & Voice': 'nav.chat_voice',
    'Chat & Gov': 'nav.chat_gov',
    'Networks': 'nav.networks',
    'Orgs & Search': 'nav.orgs_search',
    'Builder XP': 'hud.builder_xp',
    'Streak': 'hud.streak',
    'Curious Explorer': 'rank.1',
    'Lab Tinkerer': 'rank.2',
    '3D World Builder': 'rank.3',
    'Game Maker': 'rank.4',
    'Young Founder': 'rank.5',
    'Mesh Architect': 'rank.6',
    'Play 60 FPS': 'btn.play_60fps',
    'Watch 3D Cinema': 'btn.watch_cinema',
    'Swedish Dub': 'btn.sv_dub',
    'English': 'btn.en_audio',
    'Ask Kindly': 'btn.ask_kindly',
    'Build in Foreman': 'btn.build_foreman',
    'Like': 'btn.like',
    'Skip': 'btn.skip',
    'Share Remix Seed': 'btn.share_remix',
    'Featured Playable Lab': 'section.featured_lab',
    '3D Cinema — 10 Interactive Films': 'section.cinema_10',
    'Copy Shareable Seed': 'btn.copy_seed',
    'Load Seed': 'btn.load_seed',
  };

  function normalizeLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (s === 'sv' || s.startsWith('sv-') || s.startsWith('sv_') || s === 'swedish' || s === 'svenska') {
      return 'sv';
    }
    if (s === 'en' || s.startsWith('en-') || s.startsWith('en_') || s === 'english' || s === 'engelska') {
      return 'en';
    }
    return null;
  }

  function readUrlLang() {
    try {
      if (typeof window === 'undefined' || !window.location || !window.location.search) return null;
      const params = new URLSearchParams(window.location.search);
      return normalizeLang(params.get('lang'));
    } catch (_) {
      return null;
    }
  }

  function readStoredLang() {
    try {
      if (typeof localStorage === 'undefined') return null;
      return normalizeLang(localStorage.getItem(STORAGE_KEY));
    } catch (_) {
      return null;
    }
  }

  function detectBrowserLang() {
    try {
      if (typeof navigator === 'undefined') return 'en';
      const candidates = [];
      if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
      if (navigator.language) candidates.push(navigator.language);
      for (let i = 0; i < candidates.length; i++) {
        const norm = normalizeLang(candidates[i]);
        if (norm === 'sv') return 'sv';
        if (norm === 'en') return 'en';
      }
    } catch (_) {}
    return 'en';
  }

  function resolveInitialLang() {
    return readUrlLang() || readStoredLang() || detectBrowserLang() || 'en';
  }

  let currentLang = resolveInitialLang();

  function interpolate(str, vars) {
    if (!vars || typeof vars !== 'object') return str;
    return String(str).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, k) => (
      Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : match
    ));
  }

  function resolveKey(key) {
    if (!key) return '';
    if (DICT.en[key] !== undefined || DICT.sv[key] !== undefined) return key;
    if (LITERAL_ALIASES[key]) return LITERAL_ALIASES[key];
    return key;
  }

  function getLang() {
    return currentLang;
  }

  function tLang(lang, key, fallback, vars) {
    const l = normalizeLang(lang) || currentLang;
    const resolved = resolveKey(key);
    const table = DICT[l] || DICT.en;
    let out = table[resolved];
    if (out === undefined) out = DICT.en[resolved];
    if (out === undefined) out = fallback !== undefined ? fallback : key;
    return interpolate(out, vars);
  }

  function t(key, fallback, vars) {
    // Allow t(key, varsObj) convenience signature when 2nd arg is plain object
    if (fallback && typeof fallback === 'object' && vars === undefined) {
      return tLang(currentLang, key, undefined, fallback);
    }
    return tLang(currentLang, key, fallback, vars);
  }

  function translateRank(rankOrLevel) {
    if (typeof rankOrLevel === 'number') {
      const clamped = Math.max(1, Math.min(6, Math.floor(rankOrLevel)));
      return t(`rank.${clamped}`);
    }
    const raw = String(rankOrLevel || '').trim();
    if (LITERAL_ALIASES[raw]) return t(LITERAL_ALIASES[raw]);
    return t(raw, raw);
  }

  function getCinemaMeta(codeOrId, lang) {
    const code = String(codeOrId || '').replace(/^cinema-/, '').padStart(2, '0');
    const titleKey = `cinema.${code}.title`;
    const hookKey = `cinema.${code}.hook`;
    if (!DICT.en[titleKey]) return null;
    return {
      code,
      media_id: `cinema-${code}`,
      title: tLang(lang || currentLang, titleKey),
      hook: tLang(lang || currentLang, hookKey),
    };
  }

  function getLabMeta(labId, lang) {
    const id = String(labId || '').replace(/^lab-/, '');
    const titleKey = `lab.${id}.title`;
    if (!DICT.en[titleKey]) return null;
    return {
      id,
      title: tLang(lang || currentLang, titleKey),
      shortTitle: tLang(lang || currentLang, `lab.${id}.short`, id),
      hook: tLang(lang || currentLang, `lab.${id}.hook`, ''),
    };
  }

  function getQuestMeta(questId, lang) {
    const titleKey = `quest.${questId}.title`;
    if (!DICT.en[titleKey]) return null;
    return {
      quest_id: questId,
      title: tLang(lang || currentLang, titleKey),
      hook: tLang(lang || currentLang, `quest.${questId}.hook`, ''),
    };
  }

  function updateElementTextSafe(el, text) {
    // Preserve element node & all attached event listeners; if element has a dedicated
    // .i18n-text span or only text nodes, update cleanly without nuking sibling icons/badges.
    const explicitSpan = el.querySelector && el.querySelector(':scope > .i18n-text');
    if (explicitSpan) {
      explicitSpan.textContent = text;
      return;
    }
    const hasElementChildren = el.children && el.children.length > 0;
    if (!hasElementChildren) {
      el.textContent = text;
      return;
    }
    // Find first non-empty text node and update it, or append a text node
    let updated = false;
    for (let i = 0; i < el.childNodes.length; i++) {
      const node = el.childNodes[i];
      if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim().length > 0) {
        node.nodeValue = text;
        updated = true;
        break;
      }
    }
    if (!updated) {
      el.textContent = text;
    }
  }

  function applyDomTranslations(root) {
    const scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
    let count = 0;

    // 1. Standard [data-i18n] elements
    const nodes = scope.querySelectorAll('[data-i18n]');
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const key = el.getAttribute('data-i18n');
      if (!key) continue;
      const fallback = el.getAttribute('data-i18n-fallback') || undefined;
      const translated = t(key, fallback);
      const targetAttr = el.getAttribute('data-i18n-attr');
      if (targetAttr) {
        el.setAttribute(targetAttr, translated);
      } else {
        updateElementTextSafe(el, translated);
      }
      count++;
    }

    // 2. Attribute-specific i18n hooks (placeholder, title, aria-label)
    const attrPairs = [
      ['data-i18n-placeholder', 'placeholder'],
      ['data-i18n-title', 'title'],
      ['data-i18n-aria-label', 'aria-label'],
    ];
    for (let p = 0; p < attrPairs.length; p++) {
      const [dataAttr, domAttr] = attrPairs[p];
      const els = scope.querySelectorAll(`[${dataAttr}]`);
      for (let j = 0; j < els.length; j++) {
        const el = els[j];
        const key = el.getAttribute(dataAttr);
        if (key) {
          el.setAttribute(domAttr, t(key, el.getAttribute(domAttr) || ''));
          count++;
        }
      }
    }

    // 3. Sync any SV / EN language pill switcher buttons
    const pills = scope.querySelectorAll('[data-lang-pick]');
    for (let k = 0; k < pills.length; k++) {
      const btn = pills[k];
      const isAct = normalizeLang(btn.getAttribute('data-lang-pick')) === currentLang;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }

    return count;
  }

  function dispatchLangChange(lang, prev) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    let ev = null;
    try {
      if (typeof CustomEvent === 'function') {
        ev = new CustomEvent('trana:langchange', { detail: { lang, prev } });
      }
    } catch (_) {}
    if (!ev && typeof document !== 'undefined' && typeof document.createEvent === 'function') {
      try {
        ev = document.createEvent('CustomEvent');
        ev.initCustomEvent('trana:langchange', false, false, { lang, prev });
      } catch (_) {}
    }
    if (!ev) {
      ev = { type: 'trana:langchange', detail: { lang, prev } };
    }
    try {
      window.dispatchEvent(ev);
    } catch (_) {}
  }

  function setLang(lang) {
    const next = normalizeLang(lang);
    if (!next) return currentLang;
    const prev = currentLang;
    currentLang = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch (_) {}
    try {
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = next;
        document.documentElement.setAttribute('data-lang', next);
      }
    } catch (_) {}
    applyDomTranslations(typeof document !== 'undefined' ? document : null);
    dispatchLangChange(next, prev);
    return next;
  }

  function toggleLang() {
    return setLang(currentLang === 'sv' ? 'en' : 'sv');
  }

  function createLangSwitcher(opts) {
    if (typeof document === 'undefined') return null;
    const cfg = opts || {};
    const wrap = document.createElement('div');
    wrap.className = cfg.floating ? 'trana-lang-float' : 'trana-lang-bar';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', t('lang.switch_aria'));
    wrap.innerHTML =
      `<button type="button" class="trana-lang-btn ${currentLang === 'sv' ? 'active' : ''}" data-lang-pick="sv" aria-pressed="${currentLang === 'sv'}">🇸🇪 SV</button>` +
      `<span class="trana-lang-sep" aria-hidden="true">|</span>` +
      `<button type="button" class="trana-lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang-pick="en" aria-pressed="${currentLang === 'en'}">🇬🇧 EN</button>`;
    wrap.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-lang-pick]') : null;
      if (!btn) return;
      setLang(btn.getAttribute('data-lang-pick'));
    });
    return wrap;
  }

  // Sync <html lang> & apply initial translations cleanly when DOM is ready
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = currentLang;
      document.documentElement.setAttribute('data-lang', currentLang);
    }
    if (typeof document !== 'undefined') {
      const onReady = () => applyDomTranslations(document);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onReady, { once: true });
      } else {
        onReady();
      }
    }
  } catch (_) {}

  const api = {
    version: '2.0.0',
    supported: SUPPORTED.slice(),
    storageKey: STORAGE_KEY,
    getLang,
    setLang,
    toggleLang,
    t,
    tLang,
    translateRank,
    getCinemaMeta,
    getLabMeta,
    getQuestMeta,
    applyDomTranslations,
    createLangSwitcher,
    hasKey(key) {
      const resolved = resolveKey(key);
      return DICT.en[resolved] !== undefined || DICT.sv[resolved] !== undefined;
    },
    keys() {
      return Object.keys(DICT.en);
    },
    dictionary: DICT,
  };

  if (typeof window !== 'undefined') {
    window.TranaI18n = api;
  } else if (typeof globalThis !== 'undefined') {
    globalThis.TranaI18n = api;
  }
})();
