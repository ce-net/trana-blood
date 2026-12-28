# Root-Cause Diagnosis: Why `https://app.trana.app/` Returns HTTP 401 / Login Wall

**Date:** 2026-12-28
**Scope:** Live probe of `https://app.trana.app/` vs `https://trana.app/`, `~/dev/ce-fleet/door/gate.py`, and upstream `trana-web` (`debian:~/dev/trana-web/src/serve.rs`, `debian:127.0.0.1:8851`).
**Live secrets modified:** None (strictly read-only inspection).

---

## Executive Summary

`https://app.trana.app/` currently blocks every unauthenticated caller at **two independent layers** (both the outer `ce-fleet` gate AND the upstream `trana-web` server):

1. **Layer 1 — Outer Edge Gate (`~/dev/ce-fleet/door/gate.py`):**
   - `app.trana.app` is registered in `HOSTS` (line 204) and `HOST_PORTS` (line 213) as a **session-gated host** (`"app.trana.app": ("127.0.0.1", 8851)`), and is **not** matched by any public pass-through rule (`public_asset` / `KINDLY_PUBLIC` / `HOTLIST_PUBLIC` at lines 3513–3517).
   - When an anonymous visitor hits `https://app.trana.app/` without a `ce_gate` host cookie (`if not rec:` at lines 3765–3788):
     - **`HEAD`, `POST`, `PUT`, `DELETE`, or WebSocket** returns **`HTTP/2 401 Unauthorized`** with plain-text body `sign in first` (`gate.py:3787`).
     - **`GET`** returns **`HTTP/2 302 Found`** -> `Location: https://apps.ce-net.com/__gate/hop?to=https%3A%2F%2Fapp.trana.app%2F` (`gate.py:3768`) -> `302 Found` -> `https://apps.ce-net.com/login?next=...` (`work.show` login wall).
2. **Layer 2 — Upstream App (`debian:~/dev/trana-web/src/serve.rs`, listening on `debian:127.0.0.1:8851`):**
   - Even when bypassing the outer gate directly on `debian` (`curl -i http://127.0.0.1:8851/`), `trana-web` returns **`HTTP/1.1 401 Unauthorized`** with JSON body `{"error":"sign in first"}`.
   - Cause: `serve.rs:108-111` enforces an unconditional check:
     ```rust
     if person.is_empty() {
         return reply(s, "401 Unauthorized", "application/json", "no-store", br#"{"error":"sign in first"}"#).await;
     }
     ```
     where `person` is populated exclusively from the `X-CE-Person` header injected by `ce-fleet/door/gate.py` after verifying a `ce_gate` session cookie (`gate.py:3824`).
   - Additionally, `serve.rs:122-124` rejects every non-`GET`/`HEAD` request with `405 Method Not Allowed` (`{"error":"read-only"}`) — a temporary stopgap noted in `gate.py:203`: *"Read-only until the per-person ce-gate grant lands"*.

Meanwhile, `https://trana.app/` (root apex) returns **`HTTP/2 200 OK`** because `wrangler.jsonc` deploys static assets on Cloudflare Workers only for `trana.app`, `www.trana.app`, and `trana.ce-net.com` — **not** `app.trana.app`, which routes through the Cloudflare Tunnel into `ce-fleet/door/gate.py`.

---

## Verified Live Evidence (2026-12-28 UTC)

| Probe | Target | Observed HTTP Status | Response / Location | Layer Responsible |
|---|---|---|---|---|
| `curl -I` (`HEAD`) | `https://app.trana.app/` | **`401 Unauthorized`** | Body: `sign in first` | `ce-fleet/door/gate.py:3787` |
| `curl -X POST` | `https://app.trana.app/` | **`401 Unauthorized`** | Body: `sign in first` | `ce-fleet/door/gate.py:3787` |
| `curl` (`GET`) | `https://app.trana.app/` | `302 Found` -> `302` -> `200` | `apps.ce-net.com/__gate/hop` -> `/login` | `ce-fleet/door/gate.py:3768` |
| `curl` (`GET`) | `https://app.trana.app/api/health` | `302 Found` | `apps.ce-net.com/__gate/hop?to=...` | `ce-fleet/door/gate.py:3768` |
| `curl` (`GET` direct) | `debian:http://127.0.0.1:8851/` | **`401 Unauthorized`** | `{"error":"sign in first"}` | `trana-web/src/serve.rs:110` |
| `curl -I` (`HEAD`) | `https://trana.app/` | `200 OK` | Cloudflare Worker (`trana-web`, static `site/`) | `trana-web/wrangler.jsonc` |

Note also that `debian:127.0.0.1:18780` is already listening with `trana-blood-core` (PID 3754383), while `app.trana.app` is still pointed at the legacy read-only Rust `trana-web` binary on `127.0.0.1:8851` (PID 3026).

---

## Exact Fix Plan (Aligned with `TRANA-PUBLIC-PLAN-2026-11-01.md` & Default-Deny)

Per Leif's rule (*"open to use through capabilities, always default deny"*), do **not** simply strip auth from `gate.py` globally. Instead, move public authorization from the legacy `ce_gate` cookie wall into the capability-backed **`trana-blood` Public Gate** (`src/public_gate.blood`):

### Step 1: Point `app.trana.app` at `trana-blood` (with `public.broadcast` capability enforcement)
In `~/dev/ce-fleet/door/gate.py`:
1. Update `HOST_PORTS["app.trana.app"]` (line 213) and `HOSTS["app.trana.app"]` (line 204) from legacy `127.0.0.1:8851` (`trana-web`) to the `trana-blood` HTTP port (`127.0.0.1:18780` once `server.blood` wires `public_gate.blood`), OR proxy `trana-web` public read endpoints through `trana-blood`.
2. Add an explicit, narrow public pass-through rule for `host == "app.trana.app"` (analogous to `KINDLY_PUBLIC` / `HOTLIST_PUBLIC` at lines 279–285 & 3513–3517) **only** for public Trana endpoints:
   - `GET`/`HEAD` static UI shell & public read routes (`/`, `/assets/*`, `/api/health`, `/api/public/*`, `/api/pow/challenge`)
   - `POST` capability/PoW-gated public endpoints (`/api/public/register`, `/api/public/post`, `/api/public/flag`), stripping any `Cookie` / `X-CE-Person` headers on unauthenticated pass-through so a stranger can never spoof a fleet identity.
   - Keep `org-*`, `/api/admin/*`, and private spaces strictly behind `ce_gate` session + capability checks (default deny).

### Step 2: Enforce `public.broadcast` + `trana.public:off` inside `trana-blood` (`src/public_gate.blood`)
- Every public request hitting `trana-blood` MUST pass `is_public_open(gate, required_right, target_space, now_s)`:
  - When `public.broadcast` ("everyone") grant is active and `trana.public:off` is NOT engaged: serves public spaces (`global`, `learn`, `games`, `business`, `ce-net`) with PoW registration, New-vs-Established rate limits, and 3-flag community moderation.
  - When lead/Leif triggers `set_public_switch(..., false, ...)` (`trana.public:off`): **immediately revokes every `everyone` grant** and fails closed (`403`/`PublicClosed`) for all non-fleet callers without needing a Cloudflare or `gate.py` restart.
  - Private/`org-*` spaces are unconditionally rejected by `is_private_space()` even when `public_enabled == true`.

### Step 3: If keeping legacy `trana-web` (`127.0.0.1:8851`) temporarily as fallback
- In `debian:~/dev/trana-web/src/serve.rs:108-111`, replace the unconditional `if person.is_empty() { return 401 }` with an explicit `public.broadcast` capability check for `GET`/`HEAD` on public assets and `/data/world.json`, while preserving `401` on `/api/me` and private routes.

### Step 4: Post-Change Verification Checklist
1. `curl -i https://app.trana.app/` -> `200 OK` (no `302` to `/login`, no `401`).
2. `curl -I https://app.trana.app/` -> `200 OK` (fixes `HEAD` `401`).
3. `curl -i https://app.trana.app/api/public/space/org-twinton` -> `403 Forbidden` (default-deny verified for private spaces).
4. Toggle `trana.public:off` -> anonymous `GET`/`POST` to `https://app.trana.app/api/public/*` immediately fails closed; toggle back on -> recovers without restart.
5. Verify from a second authorized device and an anonymous incognito session (CE-SCOPE-20).
