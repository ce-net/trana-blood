# Trana Fleet Distribution, Schema Sync & Real Cinema Media Blueprint

> Operational blueprint for scaling `trana-blood` (`ce://trana`) from single-node hosting to 3-node High Availability (`debian`, `foreman-ops-1`, `leif-desk`), closing `trana.space` schema drift across the fleet, and wiring the 6 real self-hosted interactive 3D Cinema films (plus `night-shift`) from `~/dev/trana-web/site/videos.json` with BLAKE3 CID content-addressing and cursor-based P2P gossip replay.

---

## 1. Live Fleet Baseline (Verified 2026-12-28)

### Core Cell Placement (`net.find` & `ce cell call`)

| Cell API | Version | Live Schema Hash | Replicas Observed | Notes |
|---|---|---|---|---|
| `trana.space` | `v1` | `0x47be7b6d0df0fe76` (`5169705130583457398`) | 3 (`debian`, `foreman-ops-1`, `leif-desk`) | Live on all 3 Linux nodes; `macbook` has no local cell binary and drifted git checkout |
| `thread.live` | `v1` | `0xe4480ee188c652e4` (`16450073996506679556`) | 3 (`debian`, `foreman-ops-1`, `leif-desk`) | Healthy 3-node quorum across Linux fleet |
| `state.store` | `v2` | `0x054ec037110d20c1` (`382471968695947201`) | 4 (`debian`, `foreman-ops-1`, `leif-desk`, `macbook`) | Replicated across all 4 mesh nodes |
| `ce://trana` (`trana-blood`) | `1.0.0` | HTTP / `ce-scale` PQC (`100.98.158.89:18720`) | 1 (`debian` only) | Single-node SPOF today; expand to `foreman-ops-1` + `leif-desk` via gossip cursors |

### Host Resource & Toolchain Readiness

| Node | Arch | Disk Free | Blood 0.0.23 | Role in Trana HA |
|---|---|---|---|---|
| `debian` | `x86_64` | 46 GB free (90% used of 456 GB) | Installed (`/home/asdfghj/.local/bin/blood`) | Primary hub + x86_64 builder + `ce://trana` origin |
| `foreman-ops-1` | `aarch64` (16c / 32 GB) | Cloud primary worker | Build with `BLOOD_CPU=generic` on linux-arm64 | Secondary HA cloud replica + heavy media/index offload |
| `leif-desk` | `x86_64` | **2.1 GB free (95% used of 38 GB)** | **Not installed** | Tertiary HA replica — **ship prebuilt x86_64 binary from `debian`; do NOT compile locally before freeing disk** |
| `macbook` | `arm64` | Interactive Mac | Dev / UI presentation only | Never run heavy Rust/Blood release builds here |

---

## 2. Closing `trana.space` Schema Drift Across the Fleet

### Observed Drift

| Node | `~/dev/trana-space` HEAD | SDK Schema Hash | Op 7 `Move` (`trana.space:move`) | `idle_stop` / `disk_bytes` |
|---|---|---|---|---|
| `debian` | `2c90199` | `0x47be7b6d0df0fe76` | Present | `idle_stop = true`, `disk_bytes = "256M"`, `doc.stamp` |
| `macbook` | `da27ae5` (snapshot over `06e8ee5`) | `0x8d8fb22794fd75da` (**STALE**) | **Missing** | Missing |
| `leif-desk` | `06e8ee5` | `0x8d8fb22794fd75da` (**STALE**) | **Missing** | Missing (live running binary is newer than checkout) |

Any client generated from `macbook` or `leif-desk`'s stale checkout fails the wire handshake with `Refused("Schema", server 0x47be7b6d0df0fe76 != client 0x8d8fb22794fd75da)`.

### Exact Schema Sync Commands

1. **Publish canonical `debian` HEAD (`2c90199`) to the shared remote (if not already pushed):**
   ```sh
   ssh debian 'cd ~/dev/trana-space && git status -sb && git push origin main'
   ```

2. **Reconcile `macbook` checkout safely (preserving `da27ae5` snapshot ref before fast-forwarding):**
   ```sh
   cd ~/dev/trana-space
   git branch backup/macbook-da27ae5 HEAD
   git fetch origin
   git checkout main
   git reset --hard origin/main
   head -n 3 sdk/py/trana_space.py
   # Expect: schema 0x47be7b6d0df0fe76
   ```

3. **Fast-forward `leif-desk` checkout (zero local compile needed unless rebuilding):**
   ```sh
   ssh leif-desk 'cd ~/dev/trana-space && git fetch origin && git merge --ff-only origin/main && head -n 3 sdk/py/trana_space.py'
   ```

4. **Verify uniform schema across all 3 Linux cell replicas:**
   ```sh
   ce cell call net.find Find '{"name":"trana.space","major":1}' --on debian
   # Confirm every replica reports schema_hash 5169705130583457398 (0x47be7b6d0df0fe76)
   for n in debian foreman-ops-1 leif-desk; do
     echo "=== $n ==="
     ce cell call trana.space HealthOp '{}' --on "$n"
   done
   ```

---

## 3. Replicating `trana-blood` Across `debian` + `foreman-ops-1` + `leif-desk`

### Replacing Cloudflare D1 Polling With Cursor-Based P2P Gossip (`src/cid_gossip.blood`)

Instead of polling a central D1 database, every `trana-blood` node maintains:
- A **`CidStore`** keyed by deterministic domain-separated BLAKE3-256 digests (`cid:trana-<64-hex>`) covering `.cedoc` docs, 3D CAD/Three.js scenes, runnable Blood/Rust cells, datasets, videos, shorts, and live manifests. Every replicated object is checked via `verify_rich_object` fail-closed before insertion.
- A **`GossipLog`** with monotonic `local_seq` cursors and per-peer `PeerCursor` watermarks. Peers exchange cursor-bounded `GossipDelta` batches via `pull_since_cursor(log, since_cursor, limit)` and `apply_gossip_delta_authorized(st, mut log, grant_opt, delta, now_s)` (requiring `Right.FederateSync`). Deduplication by globally unique `event_id` makes multi-hop mesh cycles (`debian -> foreman-ops-1 -> leif-desk -> debian`) and out-of-order replays 100% idempotent.
- **5 Open-Source Pluggable Rankers** (`Chronological`, `CommunityVoted`, `LearnMastery`, `TopicCurated`, `KindlyResearch`) run identically and deterministically on every replica with transparent score reasons.

### Step-by-Step 3-Node HA Deployment

1. **Test & build on `debian` (x86_64 primary):**
   ```sh
   ssh debian 'cd ~/dev/trana-blood && blood test --engine vm && blood check && blood build -o /tmp/trana-blood-x86_64'
   ```

2. **Deploy primary replica on `debian` (`ce://trana`):**
   ```sh
   ssh debian 'install -m 0755 /tmp/trana-blood-x86_64 ~/.local/bin/trana-blood && rm -f /tmp/trana-blood-x86_64'
   # Restart local trana-blood service and verify ce-scale tunnel:
   ssh debian 'ce-scale-deploy verify trana'
   ```

3. **Deploy secondary HA replica on `foreman-ops-1` (16-core ARM64 cloud):**
   Use `node-run` / authorized `foreman-ops-1` shell (direct Mac SSH may hit `mac-gate: refused` when invoked outside admitted channels; run via `debian` or `node-run` with `BLOOD_CPU=generic` on Linux arm64):
   ```sh
   # Sync source repo to foreman-ops-1 (preserving remote state)
   ssh debian 'rsync -az --exclude .blood --exclude target ~/dev/trana-blood/ foreman-ops-1:~/dev/trana-blood/'
   # Build ARM64 binary with BLOOD_CPU=generic and expose on ce-scale
   ssh debian 'ssh foreman-ops-1 "cd ~/dev/trana-blood && BLOOD_CPU=generic blood test --engine vm && BLOOD_CPU=generic blood build -o ~/.local/bin/trana-blood"'
   ssh debian 'ssh foreman-ops-1 "ce-scale-deploy trana-ops 127.0.0.1:18720 && ce-scale-deploy verify trana-ops"'
   ```

4. **Deploy tertiary HA replica on `leif-desk` (x86_64 — ship prebuilt binary from `debian`):**
   > **Disk Hygiene Gate:** `leif-desk` is at 95% disk usage (2.1 GB free). Reclaim space first via `fleet.hygiene` / cold cache offload before copying large media assets; ship only the prebuilt x86_64 binary + `web/` static bundle (~15 MB).
   ```sh
   # 1. Check & reclaim disk space on leif-desk first
   ssh leif-desk 'df -h / && du -sh ~/.cache /tmp ~/dev/*/target 2>/dev/null | sort -hr | head -n 10'
   # 2. Ship prebuilt x86_64 binary from debian (no Blood toolchain needed on leif-desk)
   ssh debian 'scp ~/.local/bin/trana-blood leif-desk:~/.local/bin/trana-blood'
   ssh debian 'rsync -az ~/dev/trana-blood/web/ leif-desk:~/dev/trana-blood/web/'
   # 3. Start replica & register private ce:// route
   ssh leif-desk 'ce-scale-deploy trana-desk 127.0.0.1:18720 && ce-scale-deploy verify trana-desk'
   ```

5. **Verify 3-node health & anonymous fail-closed denial from a second device (`macbook`):**
   ```sh
   ce-scale-deploy verify trana
   curl -fsS http://127.0.0.1:7780/ce/trana/api/health
   # Anonymous / missing-grant mutation MUST fail closed (401/403):
   curl -i -X POST http://127.0.0.1:7780/ce/trana/api/messages -H 'Content-Type: application/json' -d '{"text":"anon"}'
   ```

---

## 4. Wiring the Real Cinema Catalog (`~/dev/trana-web/site/videos.json`)

Inspecting `~/dev/trana-web/site/videos.json` and `~/dev/trana-web/site/cinema/` reveals **6 self-hosted interactive 3D Three.js + audio Cinema films** (`07`–`12`, ~129 MB total on disk) plus **1 flagship YouTube film** (`night-shift`, 7 entries total):

| ID | Title | Runtime | Chapters | Playback Source | Assets on Disk (`trana-web/site/cinema/`) |
|---|---|---:|---:|---|---|
| `07` | Can One Man With a Shovel Beat a Million Robots? | 865 s (14:25) | 5 | `/cinema/07/Live.html` | `mix.m4a` (20.2 MB), `film.js` (35 KB), `Thirteen.js` (25 KB), `07.jpg` (349 KB), `transcript.md` |
| `08` | What If We Built a Machine Bigger Than the Sun? | 973 s (16:13) | 6 | `/cinema/08/Live.html` | `mix.m4a` (22.4 MB), `film.js` (38 KB), `08.jpg` (397 KB), `transcript.md` |
| `09` | What If Everyone on Earth Lived in One Building? | 759 s (12:39) | 6 | `/cinema/09/Live.html` | `mix.m4a` (17.6 MB), `film.js` (38 KB), `09.jpg` (355 KB), `transcript.md` |
| `10` | Earth After 1,000 Years With and Without Humans | 971 s (16:11) | 6 | `/cinema/10/Live.html` | `mix.m4a` (22.5 MB), `film.js` (29 KB), `10.jpg` (421 KB), `transcript.md` |
| `11` | What Could 8 Billion People Build in One Day? | 812 s (13:32) | 6 | `/cinema/11/Live.html` | `mix.m4a` (18.9 MB), `film.js` (44 KB), `11.jpg` (406 KB), `transcript.md` |
| `12` | What If We Built the Same City on All 8 Planets? | 1028 s (17:08) | 9 | `/cinema/12/Live.html` | `mix.m4a` (23.9 MB), `film.js` (44 KB), `12.jpg` (357 KB), `transcript.md` |
| `night-shift` | How did a factory get in there? *(bonus 7th entry)* | 343 s (05:43) | 9 | `https://youtu.be/Q36hCVXGHcM` | `night-shift/dock-v2.jpg` (323 KB) — **fix `0700`/`0600` perms before serving!** |

Shared interactive 3D renderer lives in `/cinema/Studio/` (`Factory.js` 980 KB, `Map.js` 108 KB, `Screen.js` 7.4 KB, `THREE-LICENSE.txt`).

### Exact Commands to Stage, CID-Index & Wire Real Cinema Media

1. **Normalize permissions on `night-shift/` and sync `/cinema/` + `videos.json` to `debian` (and `foreman-ops-1`):**
   ```sh
   chmod 0755 ~/dev/trana-web/site/cinema/night-shift
   chmod 0644 ~/dev/trana-web/site/cinema/night-shift/dock-v2.jpg
   rsync -az ~/dev/trana-web/site/videos.json debian:~/dev/trana-blood/web/videos.json
   rsync -az ~/dev/trana-web/site/cinema/ debian:~/dev/trana-blood/web/cinema/
   # Replicate to foreman-ops-1 (skip leif-desk until >5 GB disk is reclaimed; offload cold audio to Cloudflare R2)
   ssh debian 'rsync -az ~/dev/trana-blood/web/videos.json foreman-ops-1:~/dev/trana-blood/web/videos.json'
   ssh debian 'rsync -az ~/dev/trana-blood/web/cinema/ foreman-ops-1:~/dev/trana-blood/web/cinema/'
   ```

2. **Offload heavy `mix.m4a` audio tracks (~126 MB) to Cloudflare R2 for cold/edge replication (Fleet Hygiene):**
   ```sh
   # Keep lightweight Live.html + film.js + jpg + transcript.md (<4 MB total) on every node,
   # and mirror the 6 mix.m4a audio tracks to private/public R2 media bucket via media.store:
   for ep in 07 08 09 10 11 12; do
     echo "Ready to mirror /cinema/$ep/mix.m4a (verified SHA-256):"
     shasum -a 256 ~/dev/trana-web/site/cinema/$ep/mix.m4a
   done
   ```

3. **Index each Cinema episode as a content-addressed `RichObject` (`ObjectKind.VideoAsset`) + companion `ObjectKind.Cad3DScene` in `CidStore`:**
   - Compute deterministic `cid = compute_cid(ObjectKind.VideoAsset, episode_manifest_json)` (referencing `player`, `thumbnail`, `chapters`, `runtime_seconds`, and `transcript.md` CID in `parent_cids`).
   - Emit a `GossipEventKind.MediaPublished` event via `append_gossip_event` so `foreman-ops-1` and `leif-desk` ingest the catalog automatically on their next `pull_since_cursor` cycle without D1 polling.
   - Surface all 6 interactive Cinema films through all 5 pluggable rankers (`rank_feed_items`) via `media_item_to_candidate` / `rich_object_to_candidate` (chapters map cleanly to `citation_count` & `learn_mastery_level`, allowing `CommunityVoted`, `LearnMastery`, `TopicCurated`, and `KindlyResearch` to rank real Defab Cinema episodes transparently).
