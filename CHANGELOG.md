# Changelog

All notable changes to `trana-blood` (`cell:trana`, `ce://trana`, 100% open-source MIT) are documented here.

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
