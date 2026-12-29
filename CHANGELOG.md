# Changelog

All notable changes to `trana-blood` (`cell:trana`, `ce://trana`, 100% open-source MIT) are documented here.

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
