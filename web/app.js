(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  let state = null;
  let universe = null;
  let activeRoom = 'room:global';
  let activeTopic = 'ALL';
  let selectedProposalId = '';
  let powPubkeyHex = '';
  let session = JSON.parse(localStorage.getItem('trana.blood.session') || 'null') || {
    account_id: 'guest',
    display_name: 'Guest (Onboarding Grant)',
    grant_id: 'g-public-onboarding',
  };

  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._tm);
    toast._tm = setTimeout(() => { t.hidden = true; }, 3400);
  }

  async function api(path, method = 'GET', body = null, grantOverride = undefined) {
    const headers = { 'Content-Type': 'application/json' };
    const gid = grantOverride === undefined ? session.grant_id : grantOverride;
    if (gid) headers['X-Trana-Grant'] = gid;
    const res = await fetch('.' + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { json = { ok: false, raw: text }; }
    return { status: res.status, json };
  }

  // ===========================================================================
  // Pure-Blood-Compatible Deterministic PoW Solver + Browser Ed25519 Keygen
  // Matches src/public_gate.blood::pow_compute_digest bit-for-bit!
  // ===========================================================================
  const U64 = 0xffffffffffffffffn;
  const POW_PRIME = 0x100000001b3n;
  const POW_M1 = 0xbf58476d1ce4e5b9n;
  const POW_M2 = 0x94d049bb133111ebn;
  const utf8Enc = new TextEncoder();

  function mix64(x) {
    x = ((x ^ (x >> 30n)) * POW_M1) & U64;
    x = ((x ^ (x >> 27n)) * POW_M2) & U64;
    return (x ^ (x >> 31n)) & U64;
  }

  function hashLanePrefix(seed, firstStr, secondStr) {
    let h = seed & U64;
    const b1 = utf8Enc.encode(firstStr);
    for (let i = 0; i < b1.length; i++) {
      h = ((h ^ BigInt(b1[i])) * POW_PRIME) & U64;
      h = mix64(h ^ BigInt(i + 1));
    }
    h = mix64(h ^ 0x1f1f1f1f1f1f1f1fn);
    const b2 = utf8Enc.encode(secondStr);
    for (let j = 0; j < b2.length; j++) {
      h = ((h ^ BigInt(b2[j])) * POW_PRIME) & U64;
      h = mix64(h ^ BigInt(j + 131));
    }
    return mix64(h ^ 0x2e2e2e2e2e2e2e2en);
  }

  function hashLaneFinish(prefixH, counter) {
    let h = prefixH;
    for (let k = 0n; k < 8n; k++) {
      const byteVal = (counter >> (k * 8n)) & 0xffn;
      h = ((h ^ byteVal) * POW_PRIME) & U64;
    }
    return mix64(h ^ counter);
  }

  function u64ToHex16(v) {
    return (v & U64).toString(16).padStart(16, '0');
  }

  function leadingZeroBitsHex(hex) {
    let bits = 0;
    for (let i = 0; i < hex.length; i++) {
      const n = parseInt(hex[i], 16);
      if (n === 0) { bits += 4; continue; }
      if (n === 1) return bits + 3;
      if (n <= 3) return bits + 2;
      if (n <= 7) return bits + 1;
      return bits;
    }
    return bits;
  }

  async function solvePowAsync(nonceSeed, pubkeyHex, difficultyBits, onProgress) {
    const prefA = hashLanePrefix(0xcbf29ce484222325n, nonceSeed, pubkeyHex);
    const prefB = hashLanePrefix(0x84222325cbf29ce4n, pubkeyHex, nonceSeed);
    const shiftCheck = difficultyBits < 64 ? (64n - BigInt(difficultyBits)) : 0n;
    const t0 = performance.now();
    let counter = 0n;
    const chunk = 4096n;
    while (counter < 40000000n) {
      const end = counter + chunk;
      for (; counter < end; counter++) {
        const laneA = hashLaneFinish(prefA, counter);
        if (difficultyBits === 0 || (laneA >> shiftCheck) === 0n) {
          const laneB = hashLaneFinish(prefB, (counter ^ 0x9e3779b97f4a7c15n) & U64);
          const digest = u64ToHex16(laneA) + u64ToHex16(laneB);
          if (leadingZeroBitsHex(digest) >= difficultyBits) {
            return {
              counter: Number(counter),
              digest_hex: digest,
              elapsed_ms: Math.round(performance.now() - t0),
            };
          }
        }
      }
      if (onProgress) onProgress(Number(counter), Math.round(performance.now() - t0));
      await new Promise((r) => setTimeout(r, 0));
    }
    throw new Error('PoW search exceeded iteration budget');
  }

  function bytesToHex(u8) {
    return Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function generateBrowserEd25519Key() {
    try {
      if (window.crypto && crypto.subtle && crypto.subtle.generateKey) {
        const kp = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
        const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
        if (raw.length === 32) {
          powPubkeyHex = bytesToHex(raw);
          localStorage.setItem('trana.blood.ed25519.pub', powPubkeyHex);
          $('pow-pubkey-preview').textContent = `ed25519:${powPubkeyHex.slice(0, 16)}…${powPubkeyHex.slice(-8)} (WebCrypto)`;
          return powPubkeyHex;
        }
      }
    } catch (_) {}
    const rnd = new Uint8Array(32);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(rnd);
    else for (let i = 0; i < 32; i++) rnd[i] = Math.floor(Math.random() * 256);
    powPubkeyHex = bytesToHex(rnd);
    localStorage.setItem('trana.blood.ed25519.pub', powPubkeyHex);
    $('pow-pubkey-preview').textContent = `ed25519:${powPubkeyHex.slice(0, 16)}…${powPubkeyHex.slice(-8)}`;
    return powPubkeyHex;
  }

  function cinemaEpisodeCode(v) {
    if (v.media_id && v.media_id.startsWith('cinema-')) return v.media_id.slice('cinema-'.length);
    const m = String(v.stream_url || '').match(/\/cinema\/([^/]+)\/Live\.html/);
    return m ? m[1] : null;
  }

  function setTab(name) {
    document.querySelectorAll('.tab-panel').forEach((el) => el.classList.toggle('active', el.id === 'tab-' + name));
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    if (name === 'chat') {
      loadRustCells();
      loadPublicStatus();
    }
  }

  function updateIdentityBar() {
    $('active-account-label').textContent = session.display_name || session.account_id;
    $('active-grant-badge').textContent = session.grant_id || 'none';
    if (state) {
      $('stat-summary').textContent =
        `v${state.version} · ${state.accounts.length} accounts · ${state.learn_cards.length} learn · ${state.media.length} media/cinema · ${state.messages.length} msgs · ${state.networks.length} networks`;
    }
  }

  function renderLearn() {
    const cards = (state.learn_cards || []).filter((c) => activeTopic === 'ALL' || c.topic === activeTopic);
    const doneSet = new Set((state.learn_progress || []).filter((p) => p.completed && p.account_id === session.account_id).map((p) => p.card_id));
    $('learn-grid').innerHTML = cards.map((c) => {
      const done = doneSet.has(c.card_id);
      return `
        <article class="card">
          <div class="card-meta">
            <span class="pill pill-amber mono">${esc(c.topic)}</span>
            <span class="pill mono">${esc(c.difficulty)} · ${c.duration_min}m</span>
          </div>
          <h3>${esc(c.title)}</h3>
          <p class="muted sm">${esc(c.summary)}</p>
          <div class="code-box"><strong>Core Idea:</strong> ${esc(c.core_idea)}</div>
          <p class="sm"><strong>Build Challenge:</strong> ${esc(c.project_challenge)}</p>
          <div class="btn-row">
            <button class="btn btn-sm ${done ? 'btn-live' : 'btn-ghost'}" data-complete-card="${esc(c.card_id)}">${done ? 'Mastered ✓' : 'Mark Learned'}</button>
            <button class="btn btn-sm btn-ghost" data-ask-card="${esc(c.topic)}|${esc(c.title)}">Ask Kindly</button>
          </div>
        </article>`;
    }).join('');

    $('dream-list').innerHTML = (state.dreams || []).length === 0
      ? '<div class="muted sm">No dream projects yet—create your first business or game dream on the left!</div>'
      : state.dreams.slice().reverse().map((d) => `
          <div class="card">
            <div class="card-meta">
              <span class="pill pill-amber mono">${esc(d.kind)}</span>
              <span class="pill pill-green mono">${esc(d.foreman_status)}</span>
            </div>
            <h3>${esc(d.title)}</h3>
            <p class="muted sm">${esc(d.vision)}</p>
            <div class="mono sm muted">Foreman Goal: ${esc(d.foreman_goal_id)} · Owner: ${esc(d.owner_account)}</div>
            <ul class="chapters">${(d.milestones || []).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
          </div>`).join('');
  }

  function renderShorts() {
    const shorts = (state.media || []).filter((m) => m.kind === 'ShortClip' || m.kind === 'GameDemo');
    const themes = ['', 'emerald', 'cobalt'];
    $('shorts-feed').innerHTML = shorts.map((m, idx) => `
      <article class="short-card">
        <div class="short-stage ${themes[idx % themes.length]}">
          <div class="card-meta">
            <span class="pill pill-amber mono">${esc(m.space)}</span>
            <span class="pill mono">${m.duration_s || 45}s · ${esc(m.cid)}</span>
          </div>
          <div>
            <h3>${esc(m.title)}</h3>
            <p class="sm" style="color:#d0d6ce">${esc(m.description)}</p>
          </div>
          <div class="mono sm" style="color:#9bd16b">Creator: ${esc(m.creator)} · ${m.views} views</div>
        </div>
        <div class="short-footer">
          <span class="mono sm">♥ ${m.likes}</span>
          <div class="btn-row">
            <button class="btn btn-sm btn-ghost" data-jump-room="${esc(m.chat_room_id || 'room:global')}">Discuss</button>
            <button class="btn btn-sm btn-amber" data-share-cid="${esc(m.cid)}">Share ce://</button>
          </div>
        </div>
      </article>`).join('');
  }

  function renderWatch() {
    const lives = (state.media || []).filter((m) => m.is_live || m.kind === 'LiveStream');
    $('live-banner-wrap').innerHTML = lives.map((l) => `
      <div class="live-banner">
        <div>
          <div class="mono sm" style="color:var(--live)">● LIVE NOW · ${esc(l.creator)} · ${esc(l.stream_url)}</div>
          <h3>${esc(l.title)}</h3>
          <p class="muted sm">${esc(l.description)}</p>
        </div>
        <button class="btn btn-live" data-jump-room="${esc(l.chat_room_id || 'room:stream-workshop')}">Join Live Stream Chat</button>
      </div>`).join('');

    const vids = (state.media || []).filter((m) => m.kind === 'LongVideo' || m.kind === 'KnowledgeCard');
    $('watch-grid').innerHTML = vids.map((v) => {
      const ep = cinemaEpisodeCode(v);
      const cinemaThumb = ep ? `
        <div class="cinema-thumb-wrap">
          <img class="cinema-thumb" src="./cinema/${esc(ep)}/${esc(ep)}.jpg" alt="${esc(v.title)}" loading="lazy">
          <span class="cinema-badge">3D CINEMA · EP ${esc(ep)}</span>
        </div>` : '';
      const cinemaBtn = ep ? `
        <button class="btn btn-sm btn-amber" data-launch-cinema="./cinema/${esc(ep)}/Live.html" data-cinema-title="${esc(v.title)}">▶ Launch 3D Interactive Cinema</button>` : '';
      return `
        <article class="card">
          ${cinemaThumb}
          <div class="card-meta">
            <span class="pill pill-amber mono">${ep ? '3D Cinema · EP ' + esc(ep) : esc(v.kind)}</span>
            <span class="pill mono">${Math.round((v.duration_s || 0) / 60)} min · ${v.views} views</span>
          </div>
          <h3>${esc(v.title)}</h3>
          <p class="muted sm">${esc(v.description)}</p>
          <div class="mono sm muted">Creator: ${esc(v.creator)} · ${esc(v.stream_url)}</div>
          ${(v.chapters || []).length ? `<ul class="chapters">${v.chapters.map((ch) => `<li>▶ ${Math.floor(ch.start_s/60)}:${String(ch.start_s%60).padStart(2,'0')} — ${esc(ch.title)}</li>`).join('')}</ul>` : ''}
          <div class="btn-row">
            ${cinemaBtn}
            <button class="btn btn-sm btn-ghost" data-jump-room="${esc(v.chat_room_id || 'room:global')}">Open Comments</button>
            <button class="btn btn-sm btn-ghost" data-share-cid="${esc(v.cid)}">Copy CID</button>
          </div>
        </article>`;
    }).join('');
  }

  function syncBallotControls() {
    const proposals = (universe && universe.governance && universe.governance.proposals) || [];
    const prop = proposals.find((p) => p.proposal_id === selectedProposalId) || proposals[0];
    if (!prop) return;
    selectedProposalId = prop.proposal_id;
    const opts = prop.options || [];
    const optsHtml = opts.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
    $('ballot-choice').innerHTML = optsHtml;
    $('rank-1').innerHTML = optsHtml;
    $('rank-2').innerHTML = optsHtml;
    $('rank-3').innerHTML = optsHtml;
    if (opts.length >= 2) $('rank-2').selectedIndex = 1;
    if (opts.length >= 3) $('rank-3').selectedIndex = 2;

    const isRanked = prop.mode === 'RankedChoice';
    const isQuad = prop.mode === 'Quadratic';
    $('ballot-choice-wrap').hidden = isRanked;
    $('ballot-rankings-wrap').hidden = !isRanked;
    $('ballot-weight').disabled = !isQuad;
    $('ballot-weight').value = isQuad ? '2' : '1';
    $('ballot-weight').placeholder = isQuad ? `Weight (w² <= ${prop.credit_budget})` : 'Weight = 1';
    $('ballot-reason').placeholder = prop.mode === 'ReasonsFirst'
      ? 'REQUIRED (>= 20 chars): Explain why this policy serves the community...'
      : `Optional reasoning (${prop.mode})...`;
    if (prop.topic && $('del-topic')) $('del-topic').value = prop.topic;
  }

  async function refreshTally(proposalId) {
    const pid = proposalId || selectedProposalId;
    const url = pid ? '/api/governance/tally?proposal_id=' + encodeURIComponent(pid) : '/api/governance/tally';
    const { status, json } = await api(url);
    if (status === 200) {
      const optSummary = (json.options || []).map((o) => `${o.option}: ${o.votes}v (direct=${o.direct_ballots}, del=${o.delegated_votes})`).join(' | ');
      $('tally-box').textContent =
        `Proposal: ${json.proposal_id} · Mode: ${json.mode} · Ballots: ${json.total_ballots} · Effective Votes: ${json.total_effective_votes} · Winner: ${json.winner || 'open/tie'}\n` +
        `Options: ${optSummary}\n` +
        `BLAKE3 ballot_chain_root: ${json.ballot_chain_root}\n` +
        `BLAKE3 tally_digest:      ${json.tally_digest}`;
    } else {
      $('tally-box').textContent = `HTTP ${status}: ${JSON.stringify(json)}`;
    }
  }

  async function loadPublicStatus() {
    const box = $('public-status-box');
    if (!box) return;
    const { status, json } = await api('/api/public/status');
    if (status !== 200 || !json) {
      box.textContent = `Public status HTTP ${status}: ${JSON.stringify(json)}`;
      return;
    }
    const badge = json.public_enabled
      ? '<span class="pill pill-green mono">PUBLIC: OPEN</span>'
      : '<span class="pill pill-danger mono">PUBLIC: KILLED (trana.public:off)</span>';
    box.innerHTML =
      `${badge} global_read=${json.global_read_open} · global_post=${json.global_post_open} · private_org=${json.private_org_open}\n` +
      `everyone_grants: ${json.active_everyone_grants} active / ${json.revoked_everyone_grants} revoked · PoW identities: ${json.browser_identities} · flags: ${json.flags_count} · hidden: ${(json.hidden_content_ids || []).length} · tombstones: ${json.tombstones_count}` +
      (json.kill_switch_reason ? `\nReason (${esc(json.kill_switch_updated_by)}): ${esc(json.kill_switch_reason)}` : '');
  }

  function renderChat() {
    const rooms = state.rooms || [];
    if (!rooms.some((r) => r.room_id === activeRoom) && rooms.length) activeRoom = rooms[0].room_id;
    const cur = rooms.find((r) => r.room_id === activeRoom) || { name: 'Global', topic: '', space: 'global' };
    $('chat-room-title').textContent = cur.name;
    $('chat-room-topic').textContent = cur.topic;
    $('chat-room-space').textContent = 'space:' + cur.space;

    $('room-list').innerHTML = rooms.map((r) => `
      <button class="room-btn ${r.room_id === activeRoom ? 'active' : ''}" data-room="${esc(r.room_id)}">
        <div><strong>${esc(r.name)}</strong></div>
        <div class="mono sm muted">${esc(r.kind)} · ${esc(r.space)}</div>
      </button>`).join('');

    const hiddenSet = new Set((universe && universe.public_gate && universe.public_gate.hidden_content_ids) || []);
    const tombMap = new Map(((universe && universe.public_gate && universe.public_gate.tombstones) || []).map((t) => [t.content_id, t]));

    const msgs = (state.messages || []).filter((m) => m.room_id === activeRoom);
    $('message-list').innerHTML = msgs.length
      ? msgs.map((m) => {
          const tomb = tombMap.get(m.msg_id);
          const hidden = hiddenSet.has(m.msg_id);
          if (tomb) {
            return `
              <div class="msg msg-tombstone">
                <div class="msg-head mono">
                  <strong>${esc(m.author)}</strong>
                  <span>TOMBSTONE ${esc(tomb.tombstone_id)} · ${esc(m.msg_id)}</span>
                </div>
                <div class="mono sm" style="color:var(--danger)">[Removed — PublicTombstone by ${esc(tomb.moderator)}: ${esc(tomb.reason)}]</div>
              </div>`;
          }
          if (hidden) {
            return `
              <div class="msg msg-hidden">
                <div class="msg-head mono">
                  <strong>${esc(m.author)}</strong>
                  <span>AUTO-HIDDEN · ${esc(m.msg_id)}</span>
                </div>
                <div class="mono sm" style="color:var(--amber)">[Auto-hidden pending review: reached 3 distinct Established community flags]</div>
              </div>`;
          }
          return `
            <div class="msg">
              <div class="msg-head mono">
                <strong>${esc(m.author)}</strong>
                <span>${esc(m.network)} · ${esc(m.msg_id)}</span>
              </div>
              <div>${esc(m.text)}</div>
              ${m.media_cid ? `<div class="mono sm muted mt-sm">CID: ${esc(m.media_cid)}</div>` : ''}
            </div>`;
        }).join('')
      : '<div class="muted sm">No messages in this room yet. Say hello!</div>';

    $('vouch-list').innerHTML = (state.vouches || []).slice().reverse().map((v) => `
      <div class="code-box"><strong>${esc(v.from_account)}</strong> vouched for <strong>${esc(v.to_account)}</strong> (+${v.weight}, ${esc(v.scope)}): ${esc(v.reason)}</div>`).join('');

    $('grant-list').innerHTML = (state.grants || []).slice(-6).reverse().map((g) => `
      <div class="code-box"><strong>${esc(g.grant_id)}</strong> → ${esc(g.subject)} (${g.rights.length} rights, spaces: ${esc(g.allowed_spaces.join(','))})</div>`).join('');

    // Cryptographic Voting
    if (universe && universe.governance) {
      const proposals = universe.governance.proposals || [];
      if (!selectedProposalId && proposals.length) selectedProposalId = proposals[0].proposal_id;
      $('gov-proposals').innerHTML = proposals.map((p) => {
        const count = (universe.governance.ballots || []).filter((b) => b.proposal_id === p.proposal_id).length;
        return `
          <div class="code-box">
            <strong>${esc(p.title)}</strong> <span class="pill pill-amber mono">${esc(p.mode)}</span> <span class="pill mono">${count} ballots</span><br>
            <span class="muted">${esc(p.description)}</span><br>
            <span>ID: <code>${esc(p.proposal_id)}</code> · Topic: <code>${esc(p.topic)}</code> · Options: ${esc((p.options || []).join(' · '))}${p.credit_budget ? ` · Budget: ${p.credit_budget}` : ''}</span>
          </div>`;
      }).join('') || '<div class="muted sm">No proposals yet.</div>';

      $('ballot-proposal').innerHTML = proposals.map((p) =>
        `<option value="${esc(p.proposal_id)}" ${p.proposal_id === selectedProposalId ? 'selected' : ''}>[${esc(p.mode)}] ${esc(p.title)}</option>`
      ).join('');
      syncBallotControls();

      const dels = (universe.governance.delegations || []).filter((d) => !d.revoked);
      $('delegation-list').innerHTML = dels.length
        ? dels.slice().reverse().map((d) =>
            `<div class="code-box"><strong>${esc(d.delegator)}</strong> → <strong>${esc(d.delegatee)}</strong> (topic: <code>${esc(d.topic)}</code>, space: ${esc(d.space)})</div>`
          ).join('')
        : '<div class="muted sm">No active vote delegations yet.</div>';
    }

    // In-Thread Social Marketplace (Listings + Bids + Escrows)
    if (universe && universe.marketplace) {
      const listings = universe.marketplace.listings || [];
      const bids = universe.marketplace.bids || [];
      const escrows = universe.marketplace.escrows || [];

      $('market-listings').innerHTML = listings.map((l) => `
        <div class="code-box">
          <strong>${esc(l.title)}</strong> <span class="pill pill-green mono">${esc(l.kind)} · $${((l.price_cents||0)/100).toFixed(2)} ${esc(l.currency)}</span><br>
          <span class="muted">ID: ${esc(l.listing_id)} · Thread: ${esc(l.thread_id)} · Passkey Lock: ${l.external_payout ? 'REQUIRED' : 'internal'}</span>
        </div>`).join('') || '<div class="muted sm">No marketplace listings yet.</div>';

      const prevSel = $('bid-listing').value;
      $('bid-listing').innerHTML = listings.map((l) =>
        `<option value="${esc(l.listing_id)}" ${l.listing_id === prevSel ? 'selected' : ''}>${esc(l.title)} ($${((l.price_cents||0)/100).toFixed(2)} ${esc(l.currency)})</option>`
      ).join('');

      $('market-bids').innerHTML = bids.length
        ? bids.slice().reverse().map((b) => `
            <div class="code-box">
              <strong>Bid ${esc(b.bid_id)}</strong> by <strong>${esc(b.provider_account)}</strong> — $${((b.price_cents||0)/100).toFixed(2)} · ${b.turnaround_hours}h
              ${b.accepted ? '<span class="pill pill-green mono">ACCEPTED</span>' : '<span class="pill mono">OPEN</span>'}<br>
              <span class="muted">Proof: ${esc(b.capability_proof)}</span>
            </div>`).join('')
        : '<div class="muted sm">No micro-factory bids placed yet.</div>';

      $('market-escrows').innerHTML = escrows.length
        ? escrows.slice().reverse().map((e) => `
            <div class="code-box">
              <div>
                <strong>${esc(e.escrow_id)}</strong>
                <span class="pill ${e.status === 'Delivered' ? 'pill-amber' : (e.status === 'Released' ? 'pill-green' : '')} mono">${esc(e.status)}</span>
                <span class="pill ${e.external_payout ? 'pill-danger' : 'pill-green'} mono">$${((e.amount_cents||0)/100).toFixed(2)} ${esc(e.currency)} · ${e.external_payout ? 'PASSKEY LOCK' : 'INTERNAL'}</span>
              </div>
              <div class="muted sm mt-sm">Buyer: ${esc(e.buyer_account)} → Provider: ${esc(e.provider_account)}${e.delivery_cid ? ` · Delivery: ${esc(e.delivery_cid)}` : ''}</div>
              <div class="btn-row mt-sm">
                ${e.status === 'Funded' || e.status === 'InProgress'
                  ? `<button type="button" class="btn btn-sm btn-ghost" data-deliver-escrow="${esc(e.escrow_id)}">Submit Delivery CID</button>`
                  : ''}
                <button type="button" class="btn btn-sm btn-danger" data-test-passkey-release="${esc(e.escrow_id)}">Test Passkey-Locked Payout (No Passkey)</button>
              </div>
            </div>`).join('')
        : '<div class="muted sm">No funded escrows yet—place a bid or click Fund Escrow above.</div>';
    }
  }

  function renderNetworks() {
    $('network-grid').innerHTML = (state.networks || []).map((n) => `
      <article class="card">
        <div class="card-meta">
          <span class="pill pill-green mono">${esc(n.trust_level)}</span>
          <span class="pill mono">${n.synced_items} synced</span>
        </div>
        <h3>${esc(n.name)}</h3>
        <div class="mono sm">ID: ${esc(n.network_id)} · Route: <code>${esc(n.ce_uri)}</code></div>
        <div class="mono sm muted">Operator: ${esc(n.operator)} · Combined over ce-net</div>
      </article>`).join('');
  }

  async function loadRustCells() {
    const box = $('rust-cells-box');
    const { json } = await api('/api/rust-cells');
    if (!json || !json.cells) { box.innerHTML = '<div class="muted sm">Rust bridge unavailable</div>'; return; }
    box.innerHTML = json.cells.map((c) => `
      <div class="code-box">
        <span style="color:${c.status === 'live' ? 'var(--live)' : 'var(--amber)'}">●</span>
        <strong>${esc(c.cell_name)}</strong> (${esc(c.host_node)}) — ${esc(c.status)}
      </div>`).join('');
  }

  async function refresh() {
    const { status, json } = await api('/api/universe');
    if (status !== 200 || !json || !json.state) { toast('Failed loading Trana Blood universe'); return; }
    universe = json;
    state = json.state;
    updateIdentityBar();
    renderLearn();
    renderShorts();
    renderWatch();
    renderChat();
    renderNetworks();
    loadPublicStatus();
  }

  // Global click delegation
  document.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }

    const jumpTab = e.target.closest('[data-jump-tab]');
    if (jumpTab) { setTab(jumpTab.dataset.jumpTab); return; }

    const roomBtn = e.target.closest('[data-room]');
    if (roomBtn) { activeRoom = roomBtn.dataset.room; renderChat(); return; }

    const jumpRoom = e.target.closest('[data-jump-room]');
    if (jumpRoom) { activeRoom = jumpRoom.dataset.jumpRoom; setTab('chat'); renderChat(); return; }

    const accModeBtn = e.target.closest('[data-acc-mode]');
    if (accModeBtn) {
      const mode = accModeBtn.dataset.accMode;
      document.querySelectorAll('[data-acc-mode]').forEach((b) => b.classList.toggle('active', b === accModeBtn));
      $('account-form').hidden = mode !== 'fast';
      $('pow-account-form').hidden = mode !== 'pow';
      if (mode === 'pow' && !powPubkeyHex) generateBrowserEd25519Key();
      return;
    }

    const launchCinema = e.target.closest('[data-launch-cinema]');
    if (launchCinema) {
      const url = launchCinema.dataset.launchCinema;
      const title = launchCinema.dataset.cinemaTitle || '3D Interactive Cinema';
      $('cinema-modal-title').textContent = title;
      $('cinema-direct-link').href = url;
      $('cinema-frame').src = url;
      $('modal-cinema').hidden = false;
      return;
    }

    const deliverBtn = e.target.closest('[data-deliver-escrow]');
    if (deliverBtn) {
      const eid = deliverBtn.dataset.deliverEscrow;
      const gid = session.grant_id === 'g-public-onboarding' ? 'g-root-cenet' : session.grant_id;
      const { status, json } = await api('/api/marketplace/escrow/deliver', 'POST', {
        grant_id: gid,
        escrow_id: eid,
        delivery_cid: 'cid:delivery-qa-' + Date.now(),
        delivery_notes: 'Manufactured & verified on ce-net micro-factory',
      }, gid);
      $('escrow-result').textContent = `Deliver ${eid} → HTTP ${status}: ${JSON.stringify(json)}`;
      if (status === 200) { toast('Delivery CID submitted! Ready to test passkey lock.'); await refresh(); }
      else toast('Deliver failed: ' + (json.error || status));
      return;
    }

    const testPasskeyBtn = e.target.closest('[data-test-passkey-release]');
    if (testPasskeyBtn) {
      const eid = testPasskeyBtn.dataset.testPasskeyRelease;
      const gid = session.grant_id === 'g-public-onboarding' ? 'g-root-cenet' : session.grant_id;
      const { status, json } = await api('/api/marketplace/escrow/release', 'POST', {
        grant_id: gid,
        escrow_id: eid,
        owner_passkey_signed: false,
        owner_passkey_id: '',
      }, gid);
      $('escrow-result').textContent = `Passkey Lock Verification (${eid}, owner_passkey_signed=false) → HTTP ${status}\n${JSON.stringify(json, null, 2)}`;
      toast(status === 403 ? `Fail-closed enforced: ${json.error}` : `HTTP ${status}`);
      return;
    }

    const chip = e.target.closest('#learn-filters .chip');
    if (chip) {
      activeTopic = chip.dataset.topic;
      document.querySelectorAll('#learn-filters .chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderLearn();
      return;
    }

    const completeBtn = e.target.closest('[data-complete-card]');
    if (completeBtn) {
      const { status, json } = await api('/api/learn/progress', 'POST', {
        grant_id: session.grant_id,
        card_id: completeBtn.dataset.completeCard,
        completed: true,
        notes: 'Completed in Trana Learn',
      });
      if (status === 200) { toast('Progress saved in Blood core!'); await refresh(); }
      else toast('Capability needed: ' + (json.error || status));
      return;
    }

    const askCard = e.target.closest('[data-ask-card]');
    if (askCard) {
      const [topic, title] = askCard.dataset.askCard.split('|');
      $('kindly-topic').value = topic;
      $('kindly-q').value = `Break down "${title}" simply and give me my first tiny project step!`;
      $('kindly-q').focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const shareBtn = e.target.closest('[data-share-cid]');
    if (shareBtn) {
      const cid = shareBtn.dataset.shareCid;
      try { await navigator.clipboard.writeText(`ce://trana/${cid}`); } catch (_) {}
      toast(`Copied ce://trana/${cid}`);
      return;
    }

    if (e.target.closest('[data-close-modal]')) {
      document.querySelectorAll('.modal').forEach((m) => { m.hidden = true; });
      if ($('cinema-frame')) $('cinema-frame').src = 'about:blank';
    }
  });

  // Theme switch
  $('btn-theme').onclick = () => {
    const r = document.documentElement;
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
  };

  // Account modal (Fast 5s + Browser Ed25519 + 2s PoW)
  const openAcc = () => {
    $('modal-account').hidden = false;
    if (!powPubkeyHex) generateBrowserEd25519Key();
    $('acc-handle').focus();
  };
  $('btn-account').onclick = openAcc;
  $('hero-join-btn').onclick = openAcc;
  $('btn-regen-ed25519').onclick = () => generateBrowserEd25519Key();

  $('account-form').onsubmit = async (e) => {
    e.preventDefault();
    const interests = $('acc-interests').value.split(',').map((s) => s.trim()).filter(Boolean);
    const { status, json } = await api('/api/accounts', 'POST', {
      grant_id: 'g-public-onboarding',
      handle: $('acc-handle').value,
      display_name: $('acc-name').value,
      role: $('acc-role').value,
      bio: $('acc-bio').value || 'Learning & building on Trana + ce-net',
      interests: interests.length ? interests : ['learn', 'games', 'business'],
    }, 'g-public-onboarding');
    if (status === 200 && json.ok) {
      session = {
        account_id: json.account.account_id,
        display_name: json.account.display_name,
        grant_id: json.starter_grant.grant_id,
      };
      localStorage.setItem('trana.blood.session', JSON.stringify(session));
      $('modal-account').hidden = true;
      toast(`Welcome ${session.display_name}! Capability key minted.`);
      await refresh();
    } else {
      toast('Account error: ' + (json.error || status));
    }
  };

  $('pow-account-form').onsubmit = async (e) => {
    e.preventDefault();
    const handle = $('pow-handle').value.trim();
    const diff = Number($('pow-difficulty').value) || 18;
    const prog = $('pow-progress');
    const btn = $('btn-pow-submit');
    prog.hidden = false;
    btn.disabled = true;
    try {
      if (!powPubkeyHex) await generateBrowserEd25519Key();
      prog.textContent = `Requesting ${diff}-bit PoW challenge from Blood core...`;
      const clientAddr = 'browser:' + powPubkeyHex.slice(0, 12);
      const chRes = await api('/api/pow/challenge', 'POST', {
        client_addr: clientAddr,
        difficulty_bits: diff,
      }, 'g-public-onboarding');
      if (chRes.status !== 200 || !chRes.json.challenge_id) {
        prog.textContent = `Challenge refused (HTTP ${chRes.status}): ${JSON.stringify(chRes.json)}`;
        toast('PoW challenge refused: ' + (chRes.json.error || chRes.status));
        return;
      }
      const ch = chRes.json;
      prog.textContent = `Solving ${ch.difficulty_bits}-bit PoW (challenge ${ch.challenge_id})...`;
      const solved = await solvePowAsync(ch.nonce_seed, powPubkeyHex, ch.difficulty_bits, (hashes, ms) => {
        prog.textContent = `Mining ${ch.difficulty_bits}-bit PoW... ${hashes.toLocaleString()} hashes (${ms} ms)`;
      });
      prog.textContent = `Solved in ${solved.elapsed_ms} ms (counter=${solved.counter}, digest=${solved.digest_hex.slice(0, 16)}…) · Registering...`;

      const regRes = await api('/api/pow/register', 'POST', {
        handle,
        pubkey_ed25519: powPubkeyHex,
        client_addr: clientAddr,
        solution: {
          challenge_id: ch.challenge_id,
          pubkey_ed25519: powPubkeyHex,
          counter: solved.counter,
          digest_hex: solved.digest_hex,
        },
      }, 'g-public-onboarding');

      if (regRes.status === 200 && regRes.json.ok) {
        session = {
          account_id: regRes.json.identity.identity_id,
          display_name: `${regRes.json.identity.handle} (Ed25519 PoW)`,
          grant_id: regRes.json.starter_grant.grant_id,
          pubkey_ed25519: powPubkeyHex,
        };
        localStorage.setItem('trana.blood.session', JSON.stringify(session));
        $('modal-account').hidden = true;
        toast(`Registered sovereign Ed25519 PoW identity ${session.account_id} in ${solved.elapsed_ms}ms!`);
        await refresh();
      } else {
        prog.textContent = `Register refused (HTTP ${regRes.status}): ${JSON.stringify(regRes.json)}`;
        toast('PoW register refused: ' + (regRes.json.error || regRes.status));
      }
    } catch (err) {
      prog.textContent = `Error: ${err.message}`;
    } finally {
      btn.disabled = false;
    }
  };

  // Kindly AI Mentor
  $('btn-prefill-biz').onclick = () => {
    $('kindly-topic').value = 'Start a Business';
    $('kindly-q').value = 'How do I start my first real business from scratch as a young builder?';
  };
  $('btn-prefill-game').onclick = () => {
    $('kindly-topic').value = 'Build Games';
    $('kindly-q').value = 'How do I build my own 3D game and play it with friends on ce-net?';
  };
  $('btn-ask-kindly').onclick = async () => {
    if (session.grant_id === 'g-public-onboarding') {
      toast('Create your 5-second or Ed25519 PoW account first to unlock Kindly AI & Foreman!');
      openAcc();
      return;
    }
    const { status, json } = await api('/api/kindly/ask', 'POST', {
      grant_id: session.grant_id,
      topic: $('kindly-topic').value,
      question: $('kindly-q').value,
    });
    const out = $('kindly-output');
    if (status === 200) {
      out.classList.add('show');
      out.innerHTML = `<strong>Kindly:</strong> ${esc(json.kindly_reply)}<ul class="chapters">${(json.next_steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
      await refresh();
    } else {
      toast('Kindly denied: ' + (json.error || status));
    }
  };

  // Dream Builder -> Foreman
  $('dream-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    const { status, json } = await api('/api/dreams', 'POST', {
      grant_id: session.grant_id,
      title: $('dream-title').value,
      kind: $('dream-kind').value,
      vision: $('dream-vision').value,
    });
    if (status === 200) {
      $('dream-title').value = '';
      $('dream-vision').value = '';
      toast(`Dream "${json.title}" sent to Foreman (${json.foreman_goal_id})!`);
      await refresh();
    } else toast('Denied: ' + (json.error || status));
  };

  // Media / Short / Live modals
  const openMedia = (kind, title) => {
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    $('med-kind').value = kind;
    $('media-modal-title').textContent = title;
    $('modal-media').hidden = false;
  };
  $('btn-open-publish-short').onclick = () => openMedia('ShortClip', 'Post 60-Second Short');
  $('btn-open-publish-video').onclick = () => openMedia('LongVideo', 'Upload Long Video');
  $('btn-open-go-live').onclick = () => openMedia('LiveStream', 'Start Live Stream');

  $('media-form').onsubmit = async (e) => {
    e.preventDefault();
    const kind = $('med-kind').value;
    const { status, json } = await api('/api/media', 'POST', {
      grant_id: session.grant_id,
      kind,
      title: $('med-title').value,
      description: $('med-desc').value,
      space: $('med-space').value || 'global',
      duration_s: kind === 'ShortClip' ? 45 : (kind === 'LiveStream' ? 0 : 600),
      stream_url: $('med-url').value || '',
      tags: [kind.toLowerCase(), 'ce-net'],
    });
    if (status === 200) {
      $('modal-media').hidden = true;
      $('med-title').value = '';
      $('med-desc').value = '';
      toast(`Published "${json.title}" (${json.cid})!`);
      await refresh();
    } else toast('Publish denied: ' + (json.error || status));
  };

  // Chat send & new room
  $('message-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    const cur = (state.rooms || []).find((r) => r.room_id === activeRoom) || { space: 'global' };
    const { status, json } = await api('/api/messages', 'POST', {
      grant_id: session.grant_id,
      room_id: activeRoom,
      space: cur.space,
      text: $('message-input').value,
      reply_to: '',
      media_cid: '',
    });
    if (status === 200) { $('message-input').value = ''; await refresh(); }
    else toast('Send denied: ' + (json.error || status));
  };

  $('btn-new-room').onclick = async () => {
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    const name = prompt('New room or DM name:');
    if (!name) return;
    const { status, json } = await api('/api/rooms', 'POST', {
      grant_id: session.grant_id,
      name,
      space: 'global',
      kind: 'GroupChat',
      topic: 'Capability-gated room on ce://trana',
    });
    if (status === 200) { activeRoom = json.room_id; toast(`Created room ${json.name}`); await refresh(); }
    else toast('Room denied: ' + (json.error || status));
  };

  // Trust vouch
  $('vouch-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    const { status, json } = await api('/api/trust/vouch', 'POST', {
      grant_id: session.grant_id,
      to_account: $('vouch-to').value,
      scope: 'community.trust',
      weight: 20,
      reason: $('vouch-reason').value,
    });
    if (status === 200) { $('vouch-to').value = ''; $('vouch-reason').value = ''; toast('Trust vouch signed!'); await refresh(); }
    else toast('Vouch denied: ' + (json.error || status));
  };

  // Verify default deny + trana.public:off / on kill switch + 3-flag / PublicTombstone
  $('btn-test-deny').onclick = async () => {
    const { status, json } = await api('/api/verify-deny', 'GET', null, '');
    $('deny-result').textContent = `HTTP ${status} → ${JSON.stringify(json)}`;
  };

  $('btn-public-off').onclick = async () => {
    const { status, json } = await api('/api/public/switch', 'POST', {
      grant_id: 'g-root-cenet',
      enabled: false,
      reason: 'trana.public:off kill switch engaged from UI',
    }, 'g-root-cenet');
    $('deny-result').textContent = `trana.public:off → HTTP ${status} ${JSON.stringify(json)}`;
    toast(status === 200 ? 'trana.public:off engaged — public.broadcast grants revoked!' : `Error ${status}`);
    await refresh();
  };

  $('btn-public-on').onclick = async () => {
    const { status, json } = await api('/api/public/switch', 'POST', {
      grant_id: 'g-root-cenet',
      enabled: true,
      reason: 'trana.public:on restored from UI',
    }, 'g-root-cenet');
    $('deny-result').textContent = `trana.public:on → HTTP ${status} ${JSON.stringify(json)}`;
    toast(status === 200 ? 'trana.public:on restored — fresh public.broadcast grants minted!' : `Error ${status}`);
    await refresh();
  };

  $('flag-form').onsubmit = async (e) => {
    e.preventDefault();
    const sel = $('flag-flagger').value;
    const isSelf = sel === 'SELF';
    const gid = isSelf ? session.grant_id : 'g-root-cenet';
    const flaggerId = isSelf ? session.account_id : sel;
    const { status, json } = await api('/api/moderation/flag', 'POST', {
      grant_id: gid,
      flagger_identity_id: flaggerId,
      content_id: $('flag-content-id').value.trim(),
      reason: $('flag-reason').value.trim(),
    }, gid);
    $('mod-result').textContent = `Flag (${flaggerId}) → HTTP ${status}\n${JSON.stringify(json, null, 2)}`;
    if (status === 200) {
      toast(json.auto_hidden ? `Content ${json.content_id} AUTO-HIDDEN (${json.distinct_established_flags}/3 flags)!` : `Flag recorded (${json.distinct_established_flags}/3)`);
      await refresh();
    } else {
      toast('Flag rejected: ' + (json.error || status));
    }
  };

  $('btn-mod-remove').onclick = async () => {
    const { status, json } = await api('/api/moderation/remove', 'POST', {
      grant_id: 'g-root-cenet',
      content_id: $('flag-content-id').value.trim(),
      reason: $('flag-reason').value.trim() || 'moderator removal',
    }, 'g-root-cenet');
    $('mod-result').textContent = `PublicTombstone → HTTP ${status}\n${JSON.stringify(json, null, 2)}`;
    if (status === 200) {
      toast(`PublicTombstone ${json.tombstone_id} emitted for ${json.content_id}!`);
      await refresh();
    } else {
      toast('Tombstone rejected: ' + (json.error || status));
    }
  };

  // Peer network & Federation bundle
  $('network-form').onsubmit = async (e) => {
    e.preventDefault();
    const { status, json } = await api('/api/networks', 'POST', {
      grant_id: 'g-root-cenet',
      network_id: $('net-id').value,
      name: $('net-name').value,
      ce_uri: $('net-uri').value,
      trust_level: 'federated-capability',
    }, 'g-root-cenet');
    if (status === 200) { $('net-id').value = ''; $('net-name').value = ''; $('net-uri').value = ''; toast('Network peered!'); await refresh(); }
    else toast('Peer denied: ' + (json.error || status));
  };

  $('btn-export-bundle').onclick = async () => {
    const { status, json } = await api('/api/federation/bundle', 'GET', null, 'g-root-cenet');
    const out = $('bundle-output');
    out.hidden = false;
    out.textContent = status === 200 ? JSON.stringify(json, null, 2).slice(0, 2200) + '\n...' : JSON.stringify(json);
  };

  $('btn-view-vision').onclick = async () => {
    $('modal-vision').hidden = false;
    const res = await fetch('./vision');
    $('vision-text').textContent = await res.text();
  };

  // Pluggable open-source feed ranker
  const rankSel = $('ranker-select');
  if (rankSel) {
    rankSel.onchange = async () => {
      const { status, json } = await api('/api/rank?mode=' + encodeURIComponent(rankSel.value));
      if (status === 200 && Array.isArray(json)) {
        const order = new Map(json.map((r, i) => [r.item_id, i]));
        state.media.sort((a, b) => (order.get(a.media_id) ?? 999) - (order.get(b.media_id) ?? 999));
        renderWatch();
        toast(`Ranked feed by ${rankSel.value}`);
      }
    };
  }

  // Cryptographic Voting: Proposal change, Cast Ballot, Delegate Vote, Live BLAKE3 Tally
  $('ballot-proposal').onchange = async () => {
    selectedProposalId = $('ballot-proposal').value;
    syncBallotControls();
    await refreshTally(selectedProposalId);
  };

  $('btn-verify-tally').onclick = () => refreshTally($('ballot-proposal').value);

  $('ballot-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') {
      toast('Create a 5s or Ed25519 PoW account first to cast a signed cryptographic ballot!');
      openAcc();
      return;
    }
    const proposals = (universe && universe.governance && universe.governance.proposals) || [];
    const pid = $('ballot-proposal').value;
    const prop = proposals.find((p) => p.proposal_id === pid);
    if (!prop) return;

    const isRanked = prop.mode === 'RankedChoice';
    const rankings = isRanked
      ? Array.from(new Set([$('rank-1').value, $('rank-2').value, $('rank-3').value].filter(Boolean)))
      : [];
    const choice = isRanked ? (rankings[0] || '') : $('ballot-choice').value;
    const weight = prop.mode === 'Quadratic' ? (Number($('ballot-weight').value) || 1) : 1;
    const reasoning = $('ballot-reason').value.trim();

    const { status, json } = await api('/api/governance/ballot', 'POST', {
      grant_id: session.grant_id,
      proposal_id: pid,
      choice,
      rankings,
      weight,
      reasoning,
    });
    if (status === 200) {
      toast(`Ballot ${json.ballot_id} cast! Updating BLAKE3 tally_digest...`);
      await refresh();
      await refreshTally(pid);
    } else {
      $('tally-box').textContent = `Ballot rejected (HTTP ${status}): ${JSON.stringify(json)}`;
      toast('Ballot rejected: ' + (json.error || status));
    }
  };

  $('delegate-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') {
      toast('Create an account first to delegate voting power!');
      openAcc();
      return;
    }
    const { status, json } = await api('/api/governance/delegate', 'POST', {
      grant_id: session.grant_id,
      delegatee: $('del-target').value.trim(),
      topic: $('del-topic').value.trim(),
      space: 'global',
    });
    if (status === 200) {
      toast(`Delegated vote to ${json.delegatee} on topic "${json.topic}"!`);
      await refresh();
      await refreshTally($('ballot-proposal').value);
    } else {
      toast('Delegation rejected: ' + (json.error || status));
    }
  };

  // In-thread social marketplace: Create listing, Place micro-factory bid, Fund escrow
  $('market-form').onsubmit = async (e) => {
    e.preventDefault();
    if (session.grant_id === 'g-public-onboarding') { openAcc(); return; }
    const { status, json } = await api('/api/marketplace/list', 'POST', {
      grant_id: session.grant_id,
      kind: 'Bounty',
      title: $('mkt-title').value,
      description: 'Posted directly inside Trana thread',
      thread_id: activeRoom,
      asset_cid: 'cid:thread-bounty-' + Date.now(),
      space: 'global',
      price_cents: Number($('mkt-price').value) || 5000,
      currency: 'USD',
      external_payout: true,
    });
    if (status === 200) { $('mkt-title').value = ''; toast('Marketplace bounty attached to thread!'); await refresh(); }
    else toast('Listing denied: ' + (json.error || status));
  };

  $('bid-form').onsubmit = async (e) => {
    e.preventDefault();
    const gid = session.grant_id === 'g-public-onboarding' ? 'g-root-cenet' : session.grant_id;
    const lid = $('bid-listing').value;
    if (!lid) { toast('Select a listing first'); return; }
    const { status, json } = await api('/api/marketplace/bid', 'POST', {
      grant_id: gid,
      listing_id: lid,
      price_cents: Number($('bid-price').value) || 24000,
      turnaround_hours: Number($('bid-hours').value) || 24,
      capability_proof: $('bid-proof').value.trim(),
      notes: 'Competitive micro-factory bid via ce://trana UI',
    }, gid);
    if (status === 200) {
      $('escrow-result').textContent = `Bid placed: ${json.bid_id} ($${(json.price_cents/100).toFixed(2)}, ${json.turnaround_hours}h)`;
      toast(`Micro-factory bid ${json.bid_id} placed!`);
      await refresh();
    } else {
      $('escrow-result').textContent = `Bid rejected (HTTP ${status}): ${JSON.stringify(json)}`;
      toast('Bid rejected: ' + (json.error || status));
    }
  };

  $('btn-fund-escrow').onclick = async () => {
    const gid = session.grant_id === 'g-public-onboarding' ? 'g-root-cenet' : session.grant_id;
    const lid = $('bid-listing').value;
    const listings = (universe && universe.marketplace && universe.marketplace.listings) || [];
    const bids = (universe && universe.marketplace && universe.marketplace.bids) || [];
    const listing = listings.find((l) => l.listing_id === lid);
    if (!listing) { toast('No listing available'); return; }
    const matchingBid = bids.slice().reverse().find((b) => b.listing_id === lid);
    const amount = matchingBid ? matchingBid.price_cents : listing.price_cents;
    const { status, json } = await api('/api/marketplace/escrow/fund', 'POST', {
      grant_id: gid,
      listing_id: lid,
      bid_id: matchingBid ? matchingBid.bid_id : '',
      provider_account: matchingBid ? matchingBid.provider_account : listing.seller_account,
      amount_cents: amount,
    }, gid);
    if (status === 200) {
      $('escrow-result').textContent = `Escrow funded: ${json.escrow_id} ($${(json.amount_cents/100).toFixed(2)} ${json.currency}, status=${json.status}, external_payout=${json.external_payout})`;
      toast(`Escrow ${json.escrow_id} funded! Submit delivery CID to test passkey payout lock.`);
      await refresh();
    } else {
      $('escrow-result').textContent = `Fund rejected (HTTP ${status}): ${JSON.stringify(json)}`;
      toast('Fund rejected: ' + (json.error || status));
    }
  };

  refresh();
})();
