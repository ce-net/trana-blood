# Changelog

All notable changes to `trana-blood` (`cell:trana`, `ce://trana`, 100% open-source MIT) are documented here.

## [v2.7.0] - 2026-12-30
### Added & Upgraded — Distributed Individually-Hosted Content, Zero-Upload `DirectPeerFilesystem`, Verified Mirrors & Instant Cryptographic Revocation (`TRANA-DIST-CONTENT-1.0`)
- **Pure Blood `0.0.26` Distributed Content, Redistribution & Revocation Engine (`src/content_distribution.blood`, `src/content_distribution_tests.blood`, `src/server.blood`):**
  - **Zero-Upload `DirectPeerFilesystem` Origin Mode (`ContentHostingMode.DirectPeerFilesystem`):** Owners host videos, HTML apps, progress docs, datasets, and files directly on their own machine inside an explicitly granted root mount (`origin_node_did`, `peer_fs_mount_id`, `relative_path`, `blake3_cid`, `required_cap`, `scope`) — zero central uploading or copying to Ocean. **`ce://ocean`** consumes `GET /api/content/catalog` directly as its viewer (`ocean_viewer_compatible: true`, `ocean_viewer_uri: "ce://ocean/cid/<cid>"`).
  - **Capability-Gated Direct Peer FS Read (`authorize_direct_fs_read`, `POST`/`GET /api/content/direct-read`):** Requires a valid attenuated Ed25519 capability grant matching `required_cap` (missing/escalated -> fail-closed **`403 MissingContentCapability`**; revoked -> **`410 ContentRevoked`**; path traversal/raw OS paths -> **`403 PathTraversalDenied`** / **`400 InvalidMountId`**; 10-family secrets/PII -> **`400 SecretRejected`**).
  - **Individually-Hosted Origin Registry (`HostedContentOrigin`, `POST /api/content/publish`):** Supports any machine (`did:ce:<pub16>`), pure `ce://` URIs ONLY (`LoopbackForbidden`, `RawHttpForbidden`, `PathTraversalDenied`, 10-family boundary-aware `SecretRejected`), `CE-SCOPE-20` visibility, and `RedistributionPolicy` (`AllowOpenMirror`, `AllowAttenuatedMirror`, `OriginOnly`, `CapabilityPaidMirror`).
  - **Verified Multi-Machine Redistribution & Failover (`MirrorReplica`, `POST /api/content/mirror`, `POST /api/content/health`, `GET /api/content/resolve?cid=<cid>`):** Enforces bit-for-bit BLAKE3-256 verification (`400 MirrorDigestMismatch` on tampered mirrors), policy & attenuated mirror grants (`403 RedistributionDenied` / `403 MissingMirrorGrant`), and lowest-latency failover (`failover_used: true` when origin goes offline).
  - **Instant Cryptographic Revocation Cascade & Hardware Passkey Purge Lock (`RevocationTombstone`, `POST /api/content/revoke`, `POST /api/content/tombstone/apply`, `POST /api/content/purge`):** Owner-signed monotonic revocation flips origin + ALL mirrors immediately to **`HTTP 410 Gone` (`ContentRevoked`)**, blocks unrelated revokers (`403 UnauthorizedRevoker`), blocks stale mirror replays (`410 StaleEpochRevoked`), and strictly requires `passkey:PermanentDelete:*` at **`ce://approve`** for hard purge (`403 PasskeyRequiredPermanentDelete`).
  - **Self-Describing Capability & Live UI (`GET /.well-known/ce-capability.json`, `GET /api/content/catalog`, `web/index.html`, `web/app.js`):** Added the sleek **"Distributed Content, Mirrors & Revocation"** live control panel in `ce://trana` (`#tab-networks` + quick jump from `#tab-watch`) with live resolve/direct-FS probing, tombstone verification, and `ce://approve` passkey lock control while preserving 100% of existing Trana UI & features.
  - **Zero-Loss `v2.6.0 -> v2.7.0` State Migration:** Added `@std.Json(default) content_dist` to `TranaNodeState`, preserving 100% of existing rooms, messages, grants, and dynamic `TRANA-CAP-CONTENT-1.0` providers across `debian` and `leif-desk` (`28/28` exact parity).

### Verification Proof
- `blood check`: `ok: check`
- `blood lint src/content_distribution.blood src/content_distribution_tests.blood`: **`ok: 0 lint findings`**
- `blood test --engine vm` (`leif-desk`): **`83/83 passed, 0 failed, 0 skipped, 0 refused`** (63 existing + 20 new distribution/DirectPeerFilesystem/revocation/passkey tests).
- `node --check web/app.js`: PASS (`0` errors).
- Native binary SHA-256 (`bin/trana-blood-core.v2.7.0`, Linux x86_64 built with `blood 0.0.26 --release --opt 3 --lto full`, `BLOOD_CC=/usr/bin/clang-19`): `3f0d6537e2397493ca7270a1a566bbb66adb11669705c78391898786f9f56eb5`.
- Live Cross-Machine E2E Proof (`leif-desk` origin `hero-loop-16x9.mp4`, `5,678,512 B`, `cid=blake3:7ed9bad945d27c09a748fa323a48cdd945446a82019149f6b27dfe516948a936` <-> `debian` verified mirror, verified from `macbook` 2nd device):
  - Anonymous publish -> `401 MissingGrant`; Direct Peer FS without cap -> `403 MissingContentCapability`; with attenuated Ed25519 cap -> `200 OK` (`zero_upload: true`, `transport: ce-scale-pqc-direct-peer-fs`); tampered mirror -> `400 MirrorDigestMismatch`; unauthorized revoke -> `403 UnauthorizedRevoker`; hard purge without passkey -> `403 PasskeyRequiredPermanentDelete` (`ce://approve`); failover when `leif-desk` offline -> `200 OK` (`failover_used: true`, `selected: debian`); owner-signed revoke + cascade -> **`HTTP 410 ContentRevoked`** on BOTH `debian` AND `leif-desk` (`tombstone_id=tomb-7`, `epoch=2`) AND from `macbook` over PQC `ce-scale`.
  - Dynamic provider parity: `debian=28`, `leif-desk=28` (exact 100% parity); `ce-scale-deploy verify trana --json`: `200 OK`, `fail_closed_pqc: true`; `https://app.trana.app/api/public/capabilities/content`: `HTTP/2 200`.
- Live atomic rollback drill on `leif-desk`: `v2.7.0` (110 msgs, 28 providers) -> `v2.6.0.bak` (110 msgs) -> `v2.7.0` (110 msgs, 28 providers, `active`).

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.6.0.bak` (`3e9ec3ad2dc07908f3b1b633432e709c142fcae18c7dac43577348a183246ff8`, preserved on both `debian` and `leif-desk`).
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.6.0.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.6.0] - 2026-12-30
### Added & Upgraded — Decentralized `ce://` Capability Content Architecture (`TRANA-CAP-CONTENT-1.0`)
- **Zero Monolith Hardcoding (`src/cap_registry.blood`, `src/cap_registry_tests.blood`, `src/server.blood`):**
  - Enforced Leif's constitutional scalability rule: every content unit (labs, graphs, 3D cinema, video factory, games, community lessons) is hosted as its own independent `ce://<slug>` capability exposing `/.well-known/ce-capability.json` + `/api/trana/catalog`, NOT hardcoded inside `trana-blood`.
  - Deployed 3 brand-new live independent `ce://` content capabilities across all mesh peers via `ce-scale-deploy`: **`ce://trana-labs`** (`net.scale:app:trana-labs`), **`ce://trana-graphs`** (`net.scale:app:trana-graphs`), and **`ce://trana-cinema`** (`net.scale:app:trana-cinema`), alongside **`ce://content-factory`** and **`ce://games`**.
  - Added `GET /api/public/capabilities/content` (returns live mounted `ce://` capability directory with verified BLAKE3 CIDs and zero loopback leaks), `GET /api/public/capabilities/catalog?slug=<slug>` (SSRF-allowlisted live non-blocking fetch from any registered `ce://<slug>` capability), and fail-closed capability-gated `POST /api/capabilities/register` (`Right.MediaPublish`, strictly rejects `http://`, `127.0.0.1`, `..`, and secrets).
  - Wired `GET /api/public/tutor/graph` and Trana Learn (`web/learn_graphs.js`, `web/index.html`) to fetch live from **`ce://trana-graphs`** and display the **Live Federated `ce://` Content Capabilities Strip** (`ce://trana-labs`, `ce://trana-graphs`, `ce://trana-cinema`, `ce://content-factory`, `ce://games`, plus any newly registered `ce://<slug>`).

## [v2.5.0] - 2026-12-30
### Added & Upgraded
- **Conversational Qwen4-35B-A3B Learn Observatory — Zero Tedious Forms (`web/index.html`, `web/learn_graphs.css`, `web/learn_graphs.js`):**
  - Replaced the rigid dropdown/multi-field forms at the top of `#tab-learn` with a conversational **Qwen4-35B-A3B Omnibox** (voice mic + bilingual SV/EN + 1-tap STEM/Founder/Feature-Request chips + rich conversational stream with inline interactive quizzes, 1-click Plot Live Graph, Launch Playable Lab, Read Aloud via offline neural Piper TTS, and 1-click Send Idea to Our Team). Preserved legacy manual forms cleanly inside a collapsed `<details>` disclosure for 100% backward compatibility.
- **Interactive Concept Knowledge Graph (`GET /api/public/tutor/graph`, `src/ai_tutor.blood`, `web/learn_graphs.js`):**
  - 12 STEM & Builder concept nodes and 15 directed conceptual links across Physics, Chemistry, AI/Code, and Builder/Founder domains; clicking any node highlights connected concepts, switches the live formula plotter to its matching curve, and supports dynamic Qwen4-35B-A3B node expansion right onto the live SVG graph.
- **Live 60-FPS Scientific Function & Data Grapher + Learner Mastery Radar (`web/learn_graphs.js`, `web/learn_graphs.css`):**
  - HiDPI Canvas plotter with 6 interactive presets (`Projectile Trajectory`, `Ohm's Law & Power`, `Acid-Base pH Titration`, `Maxwell-Boltzmann Molecular Speed`, `Neural Net Loss Curve`, `Founder Compound Growth`), live parameter sliders, hover/touch coordinate crosshair readout (`tabular-nums`), and a live 6-axis hexagonal Mastery Radar SVG.
- **Two-Way AI-to-Team Feature Request Bridge (`POST`/`GET /api/public/tutor/request-feature`, `GET /api/public/tutor/requests`, `src/ai_tutor.blood`, `src/server.blood`):**
  - Auto-detects bilingual (EN/SV) user feature/lesson/lab/game wishes inside `TutorChatResp` (`graph_preset` + `team_request_suggestion`), enforces fail-closed secret scrubbing (`sk-`, `ghp_`, `BEGIN PRIVATE KEY`, `Bearer `, etc.) + kid-safety + `trana.public:off` kill-switch, persists requests durably in `TutorState.feature_requests`, and mirrors sanitized `[TRANA-USER-IDEA untrusted]` notices directly into internal team room `room:ce-net-5` so `ceo`, `content-director`, `engineering`, and Foreman act on user ideas.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm` (`leif-desk`): **`61/61 passed, 0 failed, 0 skipped, 0 refused`**.
- `node --check web/learn_graphs.js`: PASS (`0` errors).
- Native binary SHA-256 (`bin/trana-blood-core.v2.5.0`, Linux x86_64 built with `blood 0.0.26 --release --opt 3 --lto full`, deployed identically on `debian` & `leif-desk`): `0ef6e09cd325d4688d4e5208130a985e3b281bed448b4d147c4cb415b3087389`.
- Live atomic rollback drill on `debian`: `v2.5.0` (87 msgs) -> `v2.4.1.bak` (87 msgs) -> `v2.5.0` (87 msgs, `active`).

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.4.1.bak` (`6391fed506ffab3395eac029c98542d4c8d7e837dabb7b4b49a9fe5bb5b0dbda`, preserved on both `debian` and `leif-desk`).
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.4.1.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.4.1] - 2026-12-29
### Added & Fixed
- **Twinton Observatory Precision Surface Upgrade (`web/styles.css`, designed with `gpt-6.3-astra`):**
  - Added 14px glassmorphic navigation blur (`@supports`), subtle specular top edges, theme-calibrated shadows, WCAG AA light-mode amber/sage ink tokens, `tabular-nums` across telemetry/XP/science readouts, hardware-keyboard `:focus-visible` amber rings, cinema dark-scrim vignette + hover-pointer-only `1.025x` zoom (stationery badges), crisp `.voice-player` theming, safe-area-aware `.toast`, and `prefers-reduced-motion` parity.
- **5/5 Preserved Rust Cells Live — Fixed `/api/rust-cells` Background Probe Timeout (`src/voice_public.blood`):**
  - Raised non-blocking background refresher per-cell timeout from `1.2s` to `6.0s` (`per_call_ns: 6000000000`), eliminating false `offline` flaps on `trana.feed`, `trana.vote`, and `thread.live` under host load.
  - Updated HTTP response headers to `X-Trana-Engine: blood-0.0.26` and `X-Trana-Version: 2.4.1`.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm` (`leif-desk`): **`59/59 passed, 0 failed, 0 skipped, 0 refused`**.
- Native binary SHA-256 (`bin/trana-blood-core.v2.4.1`, Linux x86_64 built with `blood 0.0.26 --release --opt 3 --lto full`, deployed identically on `debian` & `leif-desk`): `6391fed506ffab3395eac029c98542d4c8d7e837dabb7b4b49a9fe5bb5b0dbda`.
- Live atomic rollback drill on `debian`: `v2.4.1` (84 msgs) -> `v2.4.0.bak` (84 msgs) -> `v2.4.1` (84 msgs, `active`).
- Live `/api/rust-cells`: **`5/5` live** (`foreman.feed`, `trana.feed`, `trana.vote`, `trana.space`, `thread.live`).
- `trana-soak-watch`: **`HEALTHY`**, `failed_checks: []`, `debian=2.4.1`, `leif-desk=2.4.1`, `local_health_ms=3.18ms`, `burst_5x_max_ms=4.49ms`, `7.2 MB` RSS, `gossip_lag=0`, `thread_live_ok=true`, zero Rust-cell warnings.

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.4.0.bak` (`ae915dd18e98ac709c01b11d5cebbd97587e861bebb1cecb30ebde0f12ad56cd`, preserved on both `debian` and `leif-desk`).
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.4.0.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.4.0] - 2026-12-29
### Added & Upgraded
- **Live `Qwen4-35B-A3B` Educational AI Tutor Through Our `ce-net` API (`src/ai_tutor.blood`, `src/ai_tutor_tests.blood`, `src/server.blood`):**
  - Routed strictly server-side through our `ce-net` `llm-gateway` (`http://127.0.0.1:19777/v1/chat/completions`, `model: "ce-net/qwen4-35b-a3b"`, `"reasoning": {"effort": "none"}`, scoped `trana-tutor` lane token at `chmod 600 ~/.config/trana-blood/llm-gateway.token`, honoring daily spend cap & credit floor) with automatic fallback to local `qwen3.5-4b` (`127.0.0.1:8081`) and deep offline Pure-Blood Socratic STEM lessons.
  - Executes strictly OUTSIDE the `ServerBox` mutex (zero head-of-line blocking). Supports both `POST` and public iPad `GET` on `/api/public/tutor/chat` & `/api/public/tutor/speak` (seamless behind `ce-gate` on `https://app.trana.app/` AND private `ce://trana`).
  - Synthesizes cached BLAKE3-addressed offline neural Swedish & English voice replies (`piper` `sv_SE-nst-medium.onnx` / `en_US-lessac-medium.onnx`, `-14 LUFS` AAC) served lock-free with iPad Safari `Range: bytes=0-1` (`206 Partial Content`) at `/api/public/tutor/audio/<file>`.
- **Real Physics & Chemistry Educational Labs — Zero Brainrot (`web/science_labs.js`, `web/science_labs.css`, `src/content_engine.blood`):**
  - `atom-chemistry-lab` (default featured lab): Real Periodic Table (H–Ar), Bohr electron shells (`2,8,8`), ionic (`Na⁺Cl⁻`) & covalent (`H₂O`, `CO₂`, `CH₄`) bonding, and stoichiometry balancer (`2H₂ + O₂ → 2H₂O`, `ΔH = -572 kJ`).
  - `newton-energy-lab`: Live Free-Body vectors (`Fg`, `FN`, `Ff`, `Fnet = ma`), Earth/Moon/Mars gravity, and Conservation of Energy bars (`Ep = mgh`, `Ek = ½mv²`, thermal loss).
  - `circuit-ohm-lab`: Series/Parallel DC circuits, `Req`, `I = V/Req`, `P = VI`, blowable `0.5 A` fuse, and `9 V → 20 mA` LED (`350 Ω`) calculation challenge.
  - `acid-base-optics-lab`: Exact `Kw = 10⁻¹⁴` `HCl + NaOH` pH titration + Snell's Law laser optics (`n1 sin θ1 = n2 sin θ2`, critical angle & TIR).
- **4 Additional 60-FPS Playable Builder Labs + Bilingual `🇸🇪 SV / 🇬🇧 EN` Engine + Shareable Remix Seeds (`web/feed_labs_v2.js`, `web/feed_labs_v2.css`, `web/i18n_sv.js`):**
  - Added `tnt-voxel-arena`, `fpv-drone-race`, `game-maker-studio` (`TRANA-LVL1-...` seeds), `synth-beat-lab` (`TRANA-BEAT1-...` seeds) -> **14 total labs**, 219 bilingual SV/EN UI keys, and topbar `🇸🇪 SV | 🇬🇧 EN` switcher.
- **Pure-Blood Multi-Language Dubbing Engine (`src/dubbing.blood`, `src/dubbing_tests.blood`) + Bilingual 3D Science Cinema (`cinema/07..18`):**
  - `GET /api/public/dubs?media_id=...&lang=sv`, fail-closed `POST /api/dubs/register` (`Right.MediaPublish` + `-14 LUFS` bounds), `.vtt` (`text/vtt`) & `.webmanifest` MIME types, and `trana-video-stage/site/cinema` priority resolution.
  - Added 6 brand-new bilingual (`🇸🇪 SV` + `🇬🇧 EN`) interactive 3D Cinema episodes (`17` Real Chemistry `184.8s`, `18` Real Physics `196.8s`, `13` Structural Voxel Physics, `14` Self-Landing Rocket Kinematics, `15` Unit Economics Micro-Factory, `16` Neural Nets & Backpropagation) plus Swedish neural dubs on `07`–`09` (`10`–`12` queued via `cf-dub-engine`), with `Range: bytes=0-1` (`206 Partial Content`) verified live.
  - Integrated the full video creation & multi-language dubbing pipeline into **`ce://content-factory` `v0.3.0`** (`~/dev/content-factory-cell`: `src/video_pipeline.blood`, `bin/cf-dub-engine`, `bin/cf-video-pipeline`, `/api/pipeline/spec`, `/api/pipeline/videos`).
- **iPad & All-Devices Universal PWA Engine (`web/ipad_tutor.js`, `web/ipad_tutor.css`, `web/manifest.webmanifest`):**
  - Full iPad Safari WebKit hardening (`viewport-fit=cover`, `100dvh`, `env(safe-area-inset-*)`, `touch-action: manipulation`, `>=44px` Apple HIG targets, `16px` zero-zoom inputs, first-tap `AudioContext.resume()`, Add-to-Home-Screen PWA manifest, voice mic input + neural Swedish read-aloud).
- **Zero-Loss `v2.3.0 -> v2.4.0` Migration (`TranaNodeStateV23`):** Preserves all live accounts, rooms, 75+ messages, grants, and `org_groups`.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm`: **`59/59 passed, 0 failed, 0 skipped, 0 refused`** (includes 6 `dubbing_tests.blood` + 6 `ai_tutor_tests.blood` + all 47 prior tests).
- JS validation: `node --check` passed on all 6 modules (`i18n_sv.js`, `feed_labs.js`, `feed_labs_v2.js`, `science_labs.js`, `ipad_tutor.js`, `app.js`).
- Native binary SHA-256 (`bin/trana-blood-core.v2.4.0`, Linux x86_64 built with `blood 0.0.26`, deployed identically on `debian` & `leif-desk`): `ae915dd18e98ac709c01b11d5cebbd97587e861bebb1cecb30ebde0f12ad56cd`
- Live rollback drill on `debian`: `v2.4.0` (75 msgs) -> `v2.3.0.bak` (75 msgs) -> `v2.4.0` (75/82 msgs, `active`).
- Live public iPad `https://app.trana.app/api/public/tutor/chat` -> `200 OK`, `engine_used: "qwen4-35b-a3b"` in Swedish Chemistry (`oktettregeln`, `H₂O`, interactive quiz, matched `atom-chemistry-lab`) + offline `piper` Swedish `-14 LUFS` speech synthesis + iPad `Range: bytes=0-1` `206 Partial Content` verified live.

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.3.0.bak` (`6db22ae47f335b222fa18bdb481caa9285a42293ade8e18b9f84d3cfa3b9c9a8`, preserved on both `debian` and `leif-desk`)
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.3.0.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.3.0] - 2026-12-29
### Added & Upgraded
- **Pure-Blood Distributed Content & Curiosity Engine (`src/content_engine.blood`, `src/content_engine_tests.blood`):**
  - Seeds **19 curated interactive items + 5 Builder Quests** across all **6 real interactive 3D Cinema films (`cinema-07`..`cinema-12`, matching exact chapters/artwork/durations)**, **6 playable 60-FPS mini-labs** (`lab-voxel-physics`, `lab-rocket-orbit`, `lab-robot-pwm`, `lab-weekend-biz`, `lab-ai-gradient`, `lab-planet-gravity`), **3 visual shorts**, **3 playable `ce-net` games** (`Everbrick 3D Physics`, `Ridgeworks`, `The Dungeon`), and **1 live studio card**.
  - **Transparent Open-Source Curiosity Recommender (`GET /api/public/discover`, `GET /api/feed/for-you`):** Zero dark-pattern engagement traps; every card carries an honest `why_recommended` explanation, exploration-bandit surfacing for untried topics, difficulty matching, and immediate skip demotion (with recovery on later Like/Complete).
  - **Anti-Farming Builder XP, Levels, Ranks, Streaks & Quests (`POST /api/feed/engage`):** 6 progression ranks (`Curious Explorer` -> `Lab Tinkerer` -> `3D World Builder` -> `Game Maker` -> `Young Founder` -> `Mesh Architect`), daily streak tracking, automatic quest completion bonuses, and strict 0-XP anti-farming idempotency on repeated solves/completions/likes.
  - **BLAKE3-Verified Distributed `ContentPack` Federation (`GET /api/feed/packs`, `POST /api/feed/packs/publish`, `POST /api/feed/packs/ingest`):** Deterministic `cid:pack-<64hex>` hashing over all items & quests with single-byte tamper rejection, fail-closed `Right.MediaPublish` / `Right.FederateSync` capability gates, and idempotent re-ingestion across peer networks.
- **6 Real 60-FPS Zero-Dependency Playable Mini-Labs & 3D Cinema Theater (`web/feed_labs.js`, `web/feed_labs.css`):**
  - Built 6 instant-play HiDPI HTML5 Canvas mini-labs with Web Audio SFX + mute + `IntersectionObserver` auto-pause (`voxel-physics` destructible 3D-isometric block & cannon physics, `rocket-orbit` orbital mechanics launch & booster staging, `robot-pwm` servo/PWM control loop tuner, `weekend-biz` 10-day young founder lemonade/3D-print business simulator, `ai-gradient` interactive neural-network gradient descent playground, `planet-gravity` N-body slingshot sandbox) plus a fullscreen dark 3D Cinema Theater Overlay for all 6 episodes (`07`–`12`).
- **`For You` Default Discovery Hub & TikTok-Style Vertical Snap Shorts/Labs (`web/index.html`, `web/app.js`, `src/server.blood`, `src/voice_public.blood`):**
  - Added **`For You` (`tab-discover`)** as the default landing tab featuring Builder XP/Rank/Streak HUD, Quest strip, Featured Playable Lab Stage with 6-lab switcher, 6-Film 3D Cinema Poster Shelf (`/cinema/07..12/XX.jpg`), and Curiosity Feed with format filters + Like/Skip/Play/Watch/Kindly/Foreman actions.
  - Upgraded `Shorts & Labs` to vertical snap-scroll cards while preserving 100% of prior tabs (`learn`, `watch`, `chat`, `networks`, `org_groups`, voice notes).
  - Served `/assets/feed_labs.js` & `/assets/feed_labs.css` lock-free alongside `/api/public/feed` (`content_items` + `quests`, ZERO grants/private leaks) and `/api/public/discover` for seamless `https://app.trana.app/` + `ce://trana` support.
- **Unified Auth-Aware BM25F Search (`src/search.blood`, `src/server.blood`):**
  - Wired `GET /api/search` and `POST /api/search` to `search_trana_auth` (`engine: "trana-blood-0.0.23"`, `CE-SCOPE-20` zero-leak enforcement, `trana.public:off` kill-switch respect, private group/org fail-closed `401`/`403`).
- **Zero-Loss `v2.2.0 -> v2.3.0` State Migration (`TranaNodeStateV22`):** Preserved all live accounts, rooms, 73 messages, grants, and `org_groups` across upgrade and rollback.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm`: **`47/47 passed, 0 failed, 0 skipped, 0 refused`** (6 new `content_engine_tests.blood` + 8 `search.blood` + 4 `voice_public_tests.blood` + 5 `org_groups_tests.blood` + 24 core/v2.0/v2.1 tests).
- JS validation: `node --check web/app.js && node --check web/feed_labs.js` -> exit `0`.
- Native binary SHA-256 (`bin/trana-blood-core.v2.3.0`, Linux x86_64, 2.9 MB, deployed identically on `debian` & `leif-desk`): `e64379dfb21ecd2fba0d63b92e8c829ca3ab687679826bb764293eb954b0d696`
- Live rollback drill on `debian`: `v2.2.0` (73 msgs) -> `v2.3.0` (73 msgs) -> `v2.2.0.bak` (73 msgs) -> `v2.3.0` (73 msgs, `active`).
- Live E2E verification (`ce://trana` PQC mesh from `macbook` + public `https://app.trana.app/`): `200 OK`, `x-trana-version: 2.3.0`, `/assets/feed_labs.js` (`130,850B`), `/assets/feed_labs.css` (`23,051B`), all 6 `/cinema/07..12/XX.jpg` (`200 OK`), `/api/public/feed` (`19` items, `5` quests, `LEAKS=0`), `/api/public/discover` (`total_items=19`), spoofed `/api/verify-deny` (`403`), live `POST /api/feed/engage` (`+140 XP`, `Lab Tinkerer`, `quest-voxel-smasher`) + repeat anti-farming (`0 XP`), anonymous `/api/feed/packs/ingest` (`403`), `trana-soak-watch` **`HEALTHY`** (`debian=2.3.0`, `leif-desk=2.3.0`, `local_health_ms=1.32ms`, `15.6 MB` RSS, `gossip_lag=0`).

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.2.0.bak` (`5c9111414b1e53ffee1765a9149c0a1ac42e1cf1b1654b51fd1fd8227f0613a0`, preserved on both `debian` and `leif-desk`)
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.2.0.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.2.0] - 2026-12-29
### Added & Fixed
- **Public Boot Load Fixed (`GET /api/public/feed`, `src/voice_public.blood`, `web/app.js`):**
  - Added unauthenticated sanitized `GET /api/public/feed` returning public Learn cards, public Media/Shorts/3D Cinema/Live streams, public Rooms & Messages (excluding `org*`, `private*`, `internal*`, `foreman*`, `secret*`, `admin*`, `agent*`, and `DirectMessage` rooms), public Governance proposals, public Marketplace listings, public Networks, and `public_enabled` kill-switch state — with **ZERO `grants`, ZERO `revoked_grant_ids`, ZERO `starter_grant_id`, ZERO `everyone_grants`, and ZERO private data**.
  - Updated `web/app.js` `refresh()` to attempt `./api/universe` (`redirect: 'manual'` for zero CORS errors) and seamlessly fall back to `./api/public/feed` when gated (`302`/`401`/`403`/non-JSON HTML), fixing public `https://app.trana.app/` boot load completely.
- **Sub-5ms Cached `/api/rust-cells` (`src/voice_public.blood`, `src/server.blood`):**
  - Replaced blocking per-request subprocess execution (`>10s` timeouts) with an in-memory `Shared<Mutex<RustCellsCache>>` warmed immediately at startup and refreshed asynchronously every 30s with bounded 1.2s per-call timeouts — cutting latency from `>10s` timeouts down to **`0.35ms` (`debian`), `1.05ms` (`leif-desk`), and `159ms–239ms` over Cloudflare HTTPS (`https://app.trana.app/api/rust-cells`)**.
- **Native Pure-Blood Voice Notes (`POST /api/voice`, `GET /api/voice/<cid>`, `HEAD /api/voice/<cid>`):**
  - Upgraded `serve_http` to binary-safe HTTP/1.1 framing (`read_full_http_request_bin`) supporting raw binary audio (`audio/webm`, `audio/mp4`, `audio/ogg`, `audio/wav`, `audio/mpeg`, `audio/aac`) and base64 JSON envelopes (`VoiceUploadJsonReq`), UTF-8 safe Swedish filenames (`åäöÅÄÖ`), fail-closed `Right.ChatPost`/`Right.MediaPublish` gating (`401`/`403` before any disk write), domain-separated BLAKE3 `cid:voice-<64hex>` content addressing, and atomic `std.sys.Fs.write_atomic` persistence under `data/voice/<safe_id>.{bin,meta.json}`.
  - Added lock-free `GET`/`HEAD /api/voice/<cid>` with full HTTP `206 Partial Content` Range streaming (`bytes=start-end`, `bytes=start-`, `bytes=-suffix`, iOS Safari `bytes=0-1` probe), `416 Range Not Satisfiable`, and fail-closed `403 PathTraversalDenied` traversal & symlink containment.
- **Guaranteed Message Delivery Receipts & Async `thread.live PostOnce` Mirror (`src/types.blood`, `src/ops.blood`, `src/server.blood`):**
  - Added `@std.Json(default)` `voice_cid` and `client_msg_id` to `Message` & `PostMessageReq` with 100% backward-compatible state decoding and atomic snapshot persistence (`write_atomic`).
  - Added idempotent deduplication by `(room_id, author, client_msg_id)` returning explicit `MessageDeliveryReceipt` (`{ ok, msg_id, voice_cid, client_msg_id, persisted: true, gossip_seq, deduplicated }`) with zero duplicate rows or duplicate gossip events on retries, plus non-blocking background `thread.live PostOnce` and `state.store` replication.
- **Unified Web/Mobile Voice & Delivery UI (`web/index.html`, `web/app.js`, `web/styles.css`):**
  - Added 1-tap **🎙 Voice** recorder (`MediaRecorder` with automatic iOS Safari `audio/mp4` vs Chrome `audio/webm` selection, live recording timer, automatic retry on transient failure), **📎** audio file upload fallback, inline `<audio controls preload="metadata">` voice players, verified **`Delivered ✓`** receipt badges on every message/voice note, and prefix-safe `./api/...` URLs.
- **Unified with Scoped Orgs, Groups & Pluggable Search (`src/org_groups.blood`, `src/org_groups_tests.blood`):**
  - Preserved all v2.2.0 scoped organization, `ce://trana/groups/foreman-feed`, and `/api/search` routes and UI panels alongside zero-loss `TranaNodeStateV21 -> TranaNodeState` migration.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm`: **`33/33 passed, 0 failed, 0 skipped, 0 refused`** (includes 4 new `src/voice_public_tests.blood` tests + 5 `src/org_groups_tests.blood` tests + all 24 prior tests).
- Native binary SHA-256 (`bin/trana-blood-core.v2.2.0`, Linux x86_64, deployed identically on `debian` & `leif-desk`): `eec9963899af307685fd0bf7a60864ef51a008cbf20973814d11219185eb89fa`
- Live public verification: `https://app.trana.app/api/public/feed` -> `200 OK` (`LEAKS=0`); `https://app.trana.app/api/rust-cells` -> `200 OK` (`159ms–239ms` HTTPS, `0.35ms` `debian` localhost, `1.05ms` `leif-desk` localhost).
- Live E2E voice + Range 206 + guaranteed delivery verified on `debian` AND second device (`macbook` over `ce://trana` PQC mesh via `ce-scale-deploy verify trana`): anon `401 MissingGrant`, read-only `403 InsufficientRight`, traversal `403 PathTraversalDenied`, raw binary + base64 JSON deterministic CID match, `HEAD` `200`, full `GET` SHA-256 exact match, `Range: bytes=0-1` & `16-47` & `0-15` `206 Partial Content`, `POST /api/messages` receipt (`persisted: true`, `deduplicated: false`) -> retry (`deduplicated: true`, identical `msg_id`, 0 duplicates); synthetic test artifacts cleaned after verification.
- Verified live rollback drill on `debian`: `v2.2.0` -> `v2.1.0.bak` (`version: 2.1.0`, 17 msgs intact) -> `v2.2.0` (`version: 2.2.0`, 17 msgs intact, `active`).

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.1.0.bak` (`21b38a7b636cf151bfa06dc262aa41c24f1ab8717bc5ddb6c351e6807907e1ba`, preserved on both `debian` and `leif-desk`)
- Exact atomic rollback command on `debian` / `leif-desk`:
  ```bash
  install -m 755 ~/dev/trana-blood/bin/trana-blood-core.v2.1.0.bak ~/.local/bin/trana-blood-core.tmp && mv -f ~/.local/bin/trana-blood-core.tmp ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.1.0] - 2026-12-29
### Added & Upgraded
- **Concurrent 16-Worker Pure Blood HTTP/1.1 Server (`src/server.blood`, `main.blood`, `package.blood`):**
  - Replaced the single-threaded blocking `accept -> recv -> send` loop with `std.tasks.PoolTasks` + `std.sync.Channel<std.os.Fd>` (16 concurrent OS worker threads) + `Shared<Mutex<ServerBox>>` (`.Scheduler` cap declared in `package.blood` & `.cell/dna.json`).
  - Lock-free fast path for static web assets, `/cinema/...` binary files, and `/api/rust-cells` subprocess bridge — zero head-of-line blocking even while 3.85s `/api/rust-cells` runs concurrently.
  - Binary static file server using `std.sys.Fs.read` (`Vec<u8>`) + `HEAD` + HTTP `Range` (`206 Partial Content` via `Fs.open` + `Fs.read_at` for smooth `.m4a`/`.mp4` streaming), full MIME table (`.html`, `.js`, `.css`, `.json`, `.jpg`, `.jpeg`, `.png`, `.svg`, `.m4a`, `.mp4`, `.wasm`), auto-discovery of `../trana-web/site/cinema` and `../trana-video-stage/site/cinema` (plus optional CLI arg 6 `cinema_dir`), and strict fail-closed path-traversal & symlink-escape refusal (`403 PathTraversalDenied`).
- **Complete v2.1.0 API Wiring + Async `state.store` Replication (`src/server.blood`):**
  - Wired all remaining v2.0.0 endpoints: `GET /api/public/status`, `POST /api/pow/register` (mints scoped starter `CapGrant` + `Account`), `POST /api/moderation/flag` (3-flag community auto-hide), `POST /api/moderation/remove` (`PublicTombstone`), `POST /api/governance/proposal`, `GET /api/governance/tally?proposal_id=...`, `POST /api/marketplace/bid`, `POST /api/marketplace/escrow/fund`, `POST /api/marketplace/escrow/deliver`, `GET /api/gossip/pull?since=&limit=`, and `POST /api/gossip/apply`.
  - Seeded all 4 interactive voting modes (`Quadratic`, `RankedChoice`, `LiquidDemocracy`, `ReasonsFirst`) and 3 founding Established identities (`id:pub:leif`, `id:pub:kindly`, `id:pub:mentor-aria`) via idempotent upgrade-on-load.
  - Added dedicated non-blocking async `state.store` snapshot replication worker (`Channel<str>` with burst coalescing + 3s bounded `ce cell call state.store Put` for `app=trana-blood`, `coll=snapshots`, `key=node:<node_id>`); never fails HTTP requests when ungranted/unreachable and logs once cleanly.
- **Full Interactive v2.1.0 Web & Mobile UI (`web/index.html`, `web/app.js`, `web/styles.css`):**
  - Added **Browser Ed25519 + 2s PoW** identity creation (WebCrypto Ed25519 keygen + exact Pure-Blood-compatible chunked BigInt PoW solver) alongside 5-second onboarding.
  - Added live `trana.public:off / on` kill-switch controls, live `/api/public/status` panel, and interactive **3-flag auto-hide + `PublicTombstone`** moderation controls (with in-feed hidden/tombstone rendering).
  - Added interactive **Cast Cryptographic Ballot** (Quadratic, Ranked-Choice, Liquid Democracy, Reasons-First) + **Delegate Vote** controls updating the live BLAKE3 `tally_digest` immediately.
  - Added interactive **Place Micro-Factory Bid + Fund Escrow + Submit Delivery CID + Test Passkey-Locked Payout** (`403 PasskeySignatureRequired` verification) under In-Thread Marketplace.
  - Added real episode thumbnails + clickable **▶ Launch 3D Interactive Cinema** buttons on episodes `07`, `08`, `12` opening `/cinema/<ep>/Live.html` directly inside `ce://trana`.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm`: `24/24 passed, 0 failed, 0 refused` (added `v21_cinema_path_traversal_refused_and_mime_types`, `v21_http_routes_public_pow_moderation_marketplace_gossip_and_deny`, `v21_governance_voting_and_live_tally_digest_via_http`).
- Native binary SHA-256 (`bin/trana-blood-core.v2.1.0`, Linux x86_64): `21b38a7b636cf151bfa06dc262aa41c24f1ab8717bc5ddb6c351e6807907e1ba`
- Live 10-way concurrent stress test on `debian` (`127.0.0.1:18780`): **10/10 `200 OK`, 0 timeouts, 55 ms total wall time** (`0.65ms–7.12ms` per request across `/api/health`, `/api/universe`, `/api/governance/tally`, `/api/gossip/pull`, `/api/rank?mode=CommunityVoted`, `/cinema/07/07.jpg`, `/cinema/07/Live.html`, `/cinema/08/08.jpg`, `/cinema/12/12.jpg`, `/api/public/status`).
- Live 12-way HOL stress test with simultaneous 3.85s `/api/rust-cells` + 10 fast endpoints + `/api/verify-deny`: all 10 fast endpoints completed in `0.58ms–8.53ms` (`200 OK`), `/api/verify-deny` returned `403 MissingGrant` (`3.31ms`), `/cinema/../../etc/passwd` returned `403 PathTraversalDenied`, and `/cinema/07/mix.m4a` Range `0-65535` returned `206 Partial Content` (`audio/mp4`, `65536B`).
- Live E2E verification confirmed bit-for-bit JS BigInt PoW solver <-> Blood `verify_pow_solution` (`43ms` at 14-bit), `trana.public:off/on`, 3-flag auto-hide + `PublicTombstone`, governance ballot + delegation + BLAKE3 `tally_digest` update, marketplace bid -> escrow fund -> deliver -> `403 PasskeySignatureRequired`, gossip apply, and single clean non-blocking `state.store` log entry.

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v2.0.0` / `bin/trana-blood-core.v2.0.0.bak` (`ee367595ddaf4deb6da97e51917cb6333508cf670a73604dd2229dd653da7c8c`)
- Exact rollback command on `debian`:
  ```bash
  cp ~/dev/trana-blood/bin/trana-blood-core.v2.0.0.bak ~/.local/bin/trana-blood-core.new && chmod +x ~/.local/bin/trana-blood-core.new && mv -f ~/.local/bin/trana-blood-core.new ~/.local/bin/trana-blood-core && XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user restart trana-blood.service
  ```

## [v2.0.0] - 2026-12-29
### Added
- **Plan Area 1 (`src/public_gate.blood` + `src/public_gate_tests.blood`):** Revocable `public.broadcast` ("everyone") grant, `trana.public:off` instant kill switch, browser Ed25519 + 2s Proof-of-Work onboarding, new-vs-established identity rate limits & weighting, 3-flag community auto-hide, and moderator `PublicTombstone` records. Root-caused `app.trana.app` 401 in `docs/APP-TRANA-401-DIAGNOSIS.md`.
- **Plan Area 2 (`src/cid_gossip.blood` + `src/cid_gossip_tests.blood`):** Domain-separated BLAKE3-256 `cid:trana-<64-hex>` tamper-evident content-addressed store for `.cedoc`, 3D CAD, runnable cells, datasets, videos & shorts; 5 pluggable open-source feed rankers (`Chronological`, `CommunityVoted`, `LearnMastery`, `TopicCurated`, `KindlyResearch`); wired real interactive 3D cinema episodes (`07`, `08`, `12` from `trana-web/site/videos.json`).
- **Plan Area 3 (`src/governance.blood` + `src/gov_market_tests.blood`):** Cryptographic verifiable voting engine with Quadratic (`votes^2 <= budget`), Ranked-Choice instant-runoff, Liquid Democracy (transitive delegation + cycle detection + instant revocation), Reasons-First, ALICE/Kindly impact simulation hooks, and deterministic BLAKE3 `tally_digest`.
- **Plan Area 4 (`src/marketplace.blood` + `src/gov_market_tests.blood`):** In-thread native social marketplace (`Tip`, `Bounty`, `GpuRental`, `HardwareRoyalty`, `MicroFactoryBid`, `DatasetAccess`, `GameAsset`) with full escrow lifecycle and fail-closed `PasskeySignatureRequired` lock on external/fiat payouts.
- **Plan Area 5 (`src/cid_gossip.blood`, `src/server.blood`, `docs/FLEET-DISTRIBUTION-AND-MEDIA.md`):** Cursor-based P2P gossip replay replacing Cloudflare D1 polling, hardened HTTP `Content-Length` framing in pure Blood `serve_http`, and live `ce://trana` deployment across `debian`, `macbook`, `leif-desk`, and `foreman-ops-1`.
- **Standards, Skills & Core Prompts:** Canonical `TRANA-CE-STD-1.0` (`foreman/standards/trana-ce-standard.md`), permanent ECC skill (`~/.gemini/skills/trana/SKILL.md` synced to `debian` & `leif-desk`), rank-#1 `ce-find` tool catalogue registration, core prompt block (`trana-ce-standard-v1` via `OUTPUT-STYLE.md` + `style-install`), and Foreman long-term goals/trackers in `Agent-Results/Trana-Master-Plan.md` & `Trana-Status.html`.

### Verification Proof
- `blood check`: `ok: check`
- `blood test --engine vm`: `21/21 passed, 0 failed, 0 refused`
- Native binary SHA-256 (`bin/trana-blood-core.v2.0.0`, Linux x86_64): `ee367595ddaf4deb6da97e51917cb6333508cf670a73604dd2229dd653da7c8c`
- Verified rollback drill from `v2.0.0` -> `v1.0.0.bak` -> `v2.0.0` on `debian` + second-device verification from `macbook` + anonymous PQC & `/api/verify-deny` fail-closed denial.

### Rollback Target
- Previous verified binary: `bin/trana-blood-core.v1.0.0.bak` (`0b60ceef802232d462b21b47e4df70b0d3119c01e6628193d02994846629e2dc`)
- Exact rollback command on `debian`:
  ```bash
  kill $(pgrep -f "/.local/bin/trana-blood-core") && cp ~/dev/trana-blood/bin/trana-blood-core.v1.0.0.bak ~/.local/bin/trana-blood-core && nohup ~/.local/bin/trana-blood-core serve 18780 ~/dev/trana-blood/web ~/dev/trana-blood/data debian ce-net-main > ~/dev/trana-blood/data/server.log 2>&1 < /dev/null &
  ```

## [v1.0.0] - 2026-12-29
### Added
- Initial pure Blood 0.0.23 core + native HTTP/1.1 server (`src/types.blood`, `src/cap.blood`, `src/ops.blood`, `src/server.blood`, `main.blood`, `web/`) bridging preserved Rust cells (`trana.vote`, `trana.space`, `trana.feed`, `trana.ask`, `trana.link`, `trana.org-feed`, `thread.live`, `state.store`).
- Binary SHA-256: `0b60ceef802232d462b21b47e4df70b0d3119c01e6628193d02994846629e2dc`.
