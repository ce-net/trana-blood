# Trana (`trana-blood`) — 100% Open-Source, Capability-Based Communications, Media, Learn & Federation Engine in Blood

> **100% Open Source (MIT) & Forkable · 100% Capability-Based (Default Deny) · Hosted on `ce://trana` · All Networks Combine Over `ce-net`**

Trana is the unified **trust, communications, messaging, YouTube + TikTok + live streaming, universal data/knowledge sharing, and Trana Learn + Kindly AI + Foreman Dream-to-Reality platform** built in **Blood 0.0.23** (`std` only, zero external runtime dependencies), interoperating seamlessly with existing working Rust `ce-net` cells (`trana.vote`, `trana.space`, `trana.feed`, `trana.ask`, `trana.link`, `trana.org-feed`, `thread.live`, `state.store`).

See [VISION-VERBATIM.md](./VISION-VERBATIM.md) for Leif's complete verbatim mandate.

## Architecture

- **Pure Blood 0.0.23 Core & Native HTTP Server (`trana-blood-core`):**
  - `src/types.blood` — Typed domain models for Capabilities, Trust Vouches, Sovereign Accounts, Messaging Rooms/DMs, YouTube Videos, TikTok Shorts, Live Streams, Trana Learn Paths & Lessons, Kindly AI Mentor & Foreman Dream Builder, and All-Networks Federation Envelopes.
  - `src/cap.blood` — Strict fail-closed default-deny capability gate with mathematical attenuation on delegation (`delegate_grant`), instant revocation (`revoke_grant`), space/network scope enforcement, and trust vouch graph.
  - `src/ops.blood` — State machine, durable disk + `state.store` replication hooks, and Rust cell bridge (`ce cell call trana.feed / trana.vote / trana.space / thread.live`).
  - `src/server.blood` — Native Blood HTTP/1.1 API + static web app server built directly on `std.sys.Net` (zero Python, zero Node runtime).
  - `web/` — Mobile-first unified Trana app: **Learn Feed** (designed so Leif's little brother can create an account in seconds, learn complex topics, talk to AI & Kindly, and launch real business/game projects with `ce-net` & Foreman), **Shorts (TikTok)**, **Watch & Live (YouTube + Streams)**, **Chat & Trust**, and **All-Networks Federation**.

## Build, Test, Run & Fork

```bash
# Test everything in Blood VM
blood test --engine vm

# Static check & lint
blood check && blood lint

# Build native binary
blood build -o ./bin/trana-blood-core

# Run standalone (binds 127.0.0.1:18780 by default)
./bin/trana-blood-core serve 18780 ./web ./data

# Deploy privately on your ce-scale mesh as ce://trana
ce-scale-deploy trana 127.0.0.1:18780
ce-scale-deploy open trana
```

## Fork & Combine Networks Over `ce-net`

1. Fork this repository and start your own Trana node (`./bin/trana-blood-core serve ... --network my-network`).
2. Mint a scoped `FederateSync` capability grant for peer networks.
3. Export or import signed `FederationBundle` manifests via `POST /api/federation/import` and `GET /api/federation/bundle` (or `ce://trana` over `ce-scale`). All networks combine over `ce-net` while each node retains 100% capability sovereignty.
