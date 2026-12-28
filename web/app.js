(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  let state = null;
  let universe = null;
  let activeRoom = 'room:global';
  let activeTopic = 'ALL';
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
    toast._tm = setTimeout(() => { t.hidden = true; }, 3200);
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

  function setTab(name) {
    document.querySelectorAll('.tab-panel').forEach((el) => el.classList.toggle('active', el.id === 'tab-' + name));
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    if (name === 'chat') loadRustCells();
  }

  function updateIdentityBar() {
    $('active-account-label').textContent = session.display_name || session.account_id;
    $('active-grant-badge').textContent = session.grant_id || 'none';
    if (state) {
      $('stat-summary').textContent =
        `${state.accounts.length} accounts · ${state.learn_cards.length} learn cards · ${state.media.length} media/streams · ${state.messages.length} msgs · ${state.networks.length} networks`;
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
    $('watch-grid').innerHTML = vids.map((v) => `
      <article class="card">
        <div class="card-meta">
          <span class="pill pill-amber mono">${esc(v.kind)}</span>
          <span class="pill mono">${Math.round((v.duration_s || 0) / 60)} min · ${v.views} views</span>
        </div>
        <h3>${esc(v.title)}</h3>
        <p class="muted sm">${esc(v.description)}</p>
        <div class="mono sm muted">Creator: ${esc(v.creator)} · ${esc(v.stream_url)}</div>
        ${(v.chapters || []).length ? `<ul class="chapters">${v.chapters.map((ch) => `<li>▶ ${Math.floor(ch.start_s/60)}:${String(ch.start_s%60).padStart(2,'0')} — ${esc(ch.title)}</li>`).join('')}</ul>` : ''}
        <div class="btn-row">
          <button class="btn btn-sm btn-ghost" data-jump-room="${esc(v.chat_room_id || 'room:global')}">Open Comments</button>
          <button class="btn btn-sm btn-ghost" data-share-cid="${esc(v.cid)}">Copy CID</button>
        </div>
      </article>`).join('');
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

    const msgs = (state.messages || []).filter((m) => m.room_id === activeRoom);
    $('message-list').innerHTML = msgs.length
      ? msgs.map((m) => `
          <div class="msg">
            <div class="msg-head mono">
              <strong>${esc(m.author)}</strong>
              <span>${esc(m.network)} · ${esc(m.msg_id)}</span>
            </div>
            <div>${esc(m.text)}</div>
            ${m.media_cid ? `<div class="mono sm muted mt-sm">CID: ${esc(m.media_cid)}</div>` : ''}
          </div>`).join('')
      : '<div class="muted sm">No messages in this room yet. Say hello!</div>';

    $('vouch-list').innerHTML = (state.vouches || []).slice().reverse().map((v) => `
      <div class="code-box"><strong>${esc(v.from_account)}</strong> vouched for <strong>${esc(v.to_account)}</strong> (+${v.weight}, ${esc(v.scope)}): ${esc(v.reason)}</div>`).join('');

    $('grant-list').innerHTML = (state.grants || []).slice(-6).reverse().map((g) => `
      <div class="code-box"><strong>${esc(g.grant_id)}</strong> → ${esc(g.subject)} (${g.rights.length} rights, spaces: ${esc(g.allowed_spaces.join(','))})</div>`).join('');

    if (universe && universe.governance) {
      $('gov-proposals').innerHTML = (universe.governance.proposals || []).map((p) => `
        <div class="code-box">
          <strong>${esc(p.title)}</strong> <span class="pill pill-amber mono">${esc(p.mode)}</span><br>
          <span class="muted">${esc(p.description)}</span><br>
          <span>Options: ${esc((p.options || []).join(' · '))} · Budget: ${p.credit_budget} credits</span>
        </div>`).join('') || '<div class="muted sm">No proposals yet.</div>';
    }

    if (universe && universe.marketplace) {
      $('market-listings').innerHTML = (universe.marketplace.listings || []).map((l) => `
        <div class="code-box">
          <strong>${esc(l.title)}</strong> <span class="pill pill-green mono">${esc(l.kind)} · $${((l.price_cents||0)/100).toFixed(2)} ${esc(l.currency)}</span><br>
          <span class="muted">Thread: ${esc(l.thread_id)} · CID: ${esc(l.asset_cid)} · Passkey Lock: ${l.external_payout ? 'REQUIRED' : 'internal'}</span>
        </div>`).join('') || '<div class="muted sm">No marketplace listings yet.</div>';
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
  }

  // Navigation
  document.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }

    const jumpTab = e.target.closest('[data-jump-tab]');
    if (jumpTab) { setTab(jumpTab.dataset.jumpTab); return; }

    const roomBtn = e.target.closest('[data-room]');
    if (roomBtn) { activeRoom = roomBtn.dataset.room; renderChat(); return; }

    const jumpRoom = e.target.closest('[data-jump-room]');
    if (jumpRoom) { activeRoom = jumpRoom.dataset.jumpRoom; setTab('chat'); renderChat(); return; }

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
    }
  });

  // Theme switch
  $('btn-theme').onclick = () => {
    const r = document.documentElement;
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
  };

  // Account modal
  const openAcc = () => { $('modal-account').hidden = false; $('acc-handle').focus(); };
  $('btn-account').onclick = openAcc;
  $('hero-join-btn').onclick = openAcc;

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
      toast('Create your 5-second account first to unlock Kindly AI & Foreman!');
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

  // Verify default deny live
  $('btn-test-deny').onclick = async () => {
    const { status, json } = await api('/api/verify-deny', 'GET', null, '');
    $('deny-result').textContent = `HTTP ${status} → ${JSON.stringify(json)}`;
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

  // Cryptographic verifiable tally
  const tallyBtn = $('btn-verify-tally');
  if (tallyBtn) {
    tallyBtn.onclick = async () => {
      const { status, json } = await api('/api/governance/tally');
      $('tally-box').textContent = status === 200
        ? `Mode: ${json.mode} | Ballots: ${json.total_ballots} | Winner: ${json.winner || 'open'}\nBLAKE3 tally_digest: ${json.tally_digest}`
        : `HTTP ${status}: ${JSON.stringify(json)}`;
    };
  }

  // In-thread social marketplace listing
  const mktForm = $('market-form');
  if (mktForm) {
    mktForm.onsubmit = async (e) => {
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
  }

  refresh();
})();
