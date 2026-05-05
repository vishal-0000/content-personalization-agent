// ============================================================
// CONTENT PERSONALIZATION AGENT — Core Engine
// ============================================================

/* ── STATE ─────────────────────────────────────────────── */
const state = {
  user: { name: '', initialMoods: [], initialTypes: [] },
  persona: {
    interactionCount: 0,
    likedIds: [],
    dislikedIds: [],
    savedIds: [],
    tagScores: {},      // tag → score (positive likes, negative dislikes)
    moodScores: {},     // mood → score
    genreScores: {},    // genre → score
    typeScores: {},     // type → score
    currentMood: null,
    activity: [],       // [{emoji, text, time}]
  },
  activeType: 'all',
  activeMood: null,
};

/* ── UTILITIES ─────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);
const qsa = sel => [...document.querySelectorAll(sel)];

function timeAgo(ms) {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  return `${Math.floor(s/3600)}h ago`;
}

function showToast(emoji, msg, color='#6c63ff') {
  const t = $('toast');
  t.innerHTML = `<span style="font-size:18px">${emoji}</span> <span>${msg}</span>`;
  t.style.borderColor = color + '66';
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ── PERSONA ENGINE ─────────────────────────────────────── */
function updateScores(item, delta) {
  // Tags
  item.tags.forEach(tag => {
    state.persona.tagScores[tag] = (state.persona.tagScores[tag] || 0) + delta;
  });
  // Moods
  item.mood.forEach(m => {
    state.persona.moodScores[m] = (state.persona.moodScores[m] || 0) + delta;
  });
  // Genres
  item.genre.forEach(g => {
    state.persona.genreScores[g] = (state.persona.genreScores[g] || 0) + delta;
  });
  // Type
  state.persona.typeScores[item.type] = (state.persona.typeScores[item.type] || 0) + delta;
}

function getPersonaTraits() {
  const traits = [
    { label: 'Deep Thinker',  tags: ['philosophy','ai','history','big-picture','deep'], color: '#6c63ff' },
    { label: 'Creative',       tags: ['art','design','visual','stylized','animation'],   color: '#f093fb' },
    { label: 'Thrill Seeker', tags: ['action','adrenaline','intense','thriller'],        color: '#d63031' },
    { label: 'Nostalgia Fan', tags: ['classic','80s','retro','iconic','timeless'],       color: '#fdcb6e' },
    { label: 'Optimist',       tags: ['hopeful','fun','upbeat','inspirational'],          color: '#00b894' },
    { label: 'Sci-Fi Nerd',   tags: ['space','sci-fi','future','ai','nolan'],            color: '#4ecdc4' },
  ];
  return traits.map(t => {
    const score = t.tags.reduce((acc, tag) => acc + (state.persona.tagScores[tag] || 0), 0);
    const maxPossible = t.tags.length * 3;
    const pct = Math.min(100, Math.max(0, ((score + maxPossible) / (maxPossible * 2)) * 100));
    return { ...t, score, pct };
  });
}

function computeContentScore(item) {
  let score = 0;
  if (state.persona.dislikedIds.includes(item.id)) return -999;
  item.tags.forEach(tag => { score += (state.persona.tagScores[tag] || 0) * 3; });
  item.mood.forEach(m => { score += (state.persona.moodScores[m] || 0) * 2; });
  item.genre.forEach(g => { score += (state.persona.genreScores[g] || 0) * 1.5; });
  score += (state.persona.typeScores[item.type] || 0);
  if (state.activeMood && item.mood.includes(state.activeMood)) score += 10;
  if (state.persona.likedIds.includes(item.id)) score -= 5; // slight downrank already-liked
  return score;
}

function getTopMoods() {
  return Object.entries(state.persona.moodScores)
    .filter(([,v]) => v > 0)
    .sort((a,b) => b[1]-a[1])
    .slice(0, 4)
    .map(([k]) => k);
}

function getTopTags() {
  return Object.entries(state.persona.tagScores)
    .filter(([,v]) => v > 0)
    .sort((a,b) => b[1]-a[1])
    .slice(0, 8)
    .map(([k]) => k);
}

function getRecommended() {
  let pool = CONTENT_DB.filter(item =>
    state.activeType === 'all' || item.type === state.activeType
  );
  // If no interactions yet, shuffle for freshness
  if (state.persona.interactionCount === 0) {
    return [...pool].sort(() => Math.random() - 0.5);
  }
  return pool
    .map(item => ({ item, score: computeContentScore(item) }))
    .filter(x => x.score > -900)
    .sort((a,b) => b.score - a.score)
    .map(x => x.item);
}

/* ── RENDER ─────────────────────────────────────────────── */
function renderCard(item, delay = 0) {
  const liked    = state.persona.likedIds.includes(item.id);
  const saved    = state.persona.savedIds.includes(item.id);
  const disliked = state.persona.dislikedIds.includes(item.id);
  const subline  = item.artist || item.author || item.host || item.source || '';
  const typeIcon = TYPE_ICONS[item.type] || '';
  const col      = item.color || '#6c63ff';

  const card = document.createElement('div');
  card.className = 'content-card fade-in';
  card.dataset.id = item.id;
  card.style.animationDelay = `${delay}ms`;
  if (disliked) card.style.opacity = '0.4';

  card.innerHTML = `
    <div class="card-actions">
      <button class="card-action-btn ${liked?'liked':''}" data-action="like" data-id="${item.id}" title="Like">
        ${liked ? '❤️' : '🤍'}
      </button>
      <button class="card-action-btn ${saved?'saved':''}" data-action="save" data-id="${item.id}" title="Save">
        ${saved ? '🔖' : '📌'}
      </button>
      <button class="card-action-btn ${disliked?'disliked':''}" data-action="dislike" data-id="${item.id}" title="Not for me">
        👎
      </button>
    </div>
    <img class="card-img" src="${item.image}" alt="${item.title}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80'">
    <div class="card-body">
      <div class="card-type" style="color:${col}">${typeIcon} ${item.type.toUpperCase()}</div>
      <div class="card-title">${item.title}</div>
      ${subline ? `<div class="card-sub">${subline}</div>` : ''}
      <div class="card-footer">
        <span class="card-rating" style="color:${col}">★ ${item.rating}</span>
        <span class="card-dur">${item.duration}</span>
      </div>
      <div class="card-tags">${item.tags.slice(0,3).map(t=>`<span class="card-tag">#${t}</span>`).join('')}</div>
    </div>`;

  // Attach action listeners
  card.querySelectorAll('.card-action-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      handleAction(btn.dataset.action, btn.dataset.id);
    });
  });

  card.addEventListener('click', () => handleView(item.id));
  return card;
}

function renderGrid(containerId, items, limit = 20) {
  const container = $(containerId);
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>No content matches yet — interact with some items!</p></div>`;
    return;
  }
  items.slice(0, limit).forEach((item, i) => {
    container.appendChild(renderCard(item, i * 40));
  });
}

function renderAll() {
  const rec = getRecommended();
  // For you section
  renderGrid('for-you-grid', rec, 8);
  // Explore section (random remaining)
  const forYouIds = new Set(rec.slice(0,8).map(x=>x.id));
  const explore = CONTENT_DB.filter(x => !forYouIds.has(x.id) && (state.activeType === 'all' || x.type === state.activeType))
    .sort(() => Math.random() - 0.45);
  renderGrid('explore-grid', explore, 12);
  updatePersonaSidebar();
  updateHeroStats();
}

/* ── PERSONA SIDEBAR ────────────────────────────────────── */
function updatePersonaSidebar() {
  const traits = getPersonaTraits();
  const traitsEl = $('persona-traits');
  traitsEl.innerHTML = traits.map(t => `
    <div class="trait-row">
      <span class="trait-label" style="font-size:11px;color:var(--text-secondary)">${t.label}</span>
      <div class="trait-bar">
        <div class="trait-fill" style="width:${t.pct}%;background:${t.color}"></div>
      </div>
    </div>`).join('');

  const topMoods = getTopMoods();
  const moodEl = $('persona-current-mood');
  if (topMoods.length) {
    const top = MOODS[topMoods[0]];
    moodEl.innerHTML = `Vibe: <strong>${top ? top.emoji + ' ' + top.label : topMoods[0]}</strong>`;
  } else {
    moodEl.innerHTML = `<span style="color:var(--text-muted)">Keep exploring to build your vibe ✨</span>`;
  }
}

function updateHeroStats() {
  $('stat-interactions').textContent = state.persona.interactionCount;
  $('stat-liked').textContent = state.persona.likedIds.length;
  $('stat-saved').textContent = state.persona.savedIds.length;
}

/* ── ACTIONS ────────────────────────────────────────────── */
function handleAction(action, id) {
  const item = CONTENT_DB.find(x => x.id === id);
  if (!item) return;
  state.persona.interactionCount++;

  if (action === 'like') {
    if (state.persona.likedIds.includes(id)) {
      state.persona.likedIds = state.persona.likedIds.filter(x => x !== id);
      updateScores(item, -2);
      showToast('💔', `Removed like from "${item.title}"`, '#636e72');
    } else {
      state.persona.likedIds.push(id);
      state.persona.dislikedIds = state.persona.dislikedIds.filter(x => x !== id);
      updateScores(item, 3);
      showToast('❤️', `You loved "${item.title}"! Updating your taste profile...`, '#d63031');
      logActivity('❤️', `Liked "${item.title}"`);
    }
  } else if (action === 'save') {
    if (state.persona.savedIds.includes(id)) {
      state.persona.savedIds = state.persona.savedIds.filter(x => x !== id);
      showToast('📌', `Removed from saved`, '#636e72');
    } else {
      state.persona.savedIds.push(id);
      updateScores(item, 1);
      showToast('🔖', `Saved "${item.title}" for later`, '#6c63ff');
      logActivity('🔖', `Saved "${item.title}"`);
    }
  } else if (action === 'dislike') {
    if (!state.persona.dislikedIds.includes(id)) {
      state.persona.dislikedIds.push(id);
      state.persona.likedIds = state.persona.likedIds.filter(x => x !== id);
      updateScores(item, -2);
      showToast('👎', `Got it! Less of "${item.title}" type content`, '#e17055');
      logActivity('👎', `Not interested in "${item.title}"`);
    }
  }

  // Debounced re-render
  clearTimeout(state._renderTimer);
  state._renderTimer = setTimeout(renderAll, 600);
}

function handleView(id) {
  const item = CONTENT_DB.find(x => x.id === id);
  if (!item) return;
  state.persona.interactionCount++;
  updateScores(item, 1); // small positive signal for clicking
  logActivity('👁️', `Viewed "${item.title}"`);
  showToast('👁️', `Watching your interest in "${item.title}"`, item.color);
  clearTimeout(state._renderTimer);
  state._renderTimer = setTimeout(renderAll, 800);
}

function logActivity(emoji, text) {
  state.persona.activity.unshift({ emoji, text, time: Date.now() });
  if (state.persona.activity.length > 20) state.persona.activity.pop();
}

/* ── MOOD SELECTION ─────────────────────────────────────── */
function setActiveMood(mood) {
  state.activeMood = state.activeMood === mood ? null : mood;
  if (state.activeMood) {
    state.persona.moodScores[mood] = (state.persona.moodScores[mood] || 0) + 1;
    showToast(MOODS[mood]?.emoji || '🎭', `Mood set to ${MOODS[mood]?.label || mood}`, MOODS[mood]?.color || '#6c63ff');
    logActivity(MOODS[mood]?.emoji || '🎭', `Set mood to ${MOODS[mood]?.label || mood}`);
  }
  qsa('.mood-select-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mood === state.activeMood);
  });
  renderAll();
}

/* ── PERSONA MODAL ──────────────────────────────────────── */
function openPersonaModal() {
  const modal = $('persona-modal');
  modal.classList.add('open');

  const traits = getPersonaTraits();
  const topTags = getTopTags();
  const topMoods = getTopMoods();

  $('modal-traits').innerHTML = traits.map(t => `
    <div class="trait-row" style="margin-bottom:10px">
      <span class="trait-label" style="font-size:12px;color:var(--text-secondary);min-width:100px">${t.label}</span>
      <div class="trait-bar" style="height:6px">
        <div class="trait-fill" style="width:${t.pct}%;background:${t.color}"></div>
      </div>
      <span style="font-size:11px;color:var(--text-muted);margin-left:8px;min-width:32px">${Math.round(t.pct)}%</span>
    </div>`).join('');

  $('modal-tags').innerHTML = topTags.length
    ? topTags.map(t => `<span class="top-tag">🏷️ ${t}</span>`).join('')
    : '<span style="color:var(--text-muted);font-size:13px">Like content to discover your tags</span>';

  $('modal-moods').innerHTML = topMoods.length
    ? topMoods.map(m => {
        const md = MOODS[m];
        return `<span class="mood-badge" style="background:${md?.color||'#6c63ff'}22;color:${md?.color||'#6c63ff'};border:1px solid ${md?.color||'#6c63ff'}44">${md?.emoji||''} ${md?.label||m}</span>`;
      }).join('')
    : '<span style="color:var(--text-muted);font-size:13px">Explore content to reveal your vibe</span>';

  $('modal-activity').innerHTML = state.persona.activity.length
    ? state.persona.activity.slice(0,8).map(a => `
        <div class="activity-item">
          <span class="activity-icon">${a.emoji}</span>
          <span class="activity-text">${a.text}</span>
          <span class="activity-time">${timeAgo(a.time)}</span>
        </div>`).join('')
    : '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px">No activity yet — start exploring!</p>';
}

/* ── ONBOARDING ─────────────────────────────────────────── */
function initOnboarding() {
  // Mood chips
  const moodGrid = $('ob-mood-grid');
  const moodKeys = ['curious','happy','melancholic','energetic','reflective','intense','whimsical','hopeful','focused','nostalgic','calm','awe'];
  moodGrid.innerHTML = moodKeys.map(m => `
    <div class="mood-chip" data-mood="${m}" id="ob-mood-${m}">
      <span>${MOODS[m].emoji}</span>${MOODS[m].label}
    </div>`).join('');
  moodGrid.querySelectorAll('.mood-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
    });
  });

  // Type chips
  const typeGrid = $('ob-type-grid');
  const types = ['movie','music','book','podcast','article'];
  typeGrid.innerHTML = types.map(t => `
    <div class="type-chip" data-type="${t}" id="ob-type-${t}">${TYPE_ICONS[t]} ${t.charAt(0).toUpperCase()+t.slice(1)}s</div>`).join('');
  typeGrid.querySelectorAll('.type-chip').forEach(chip => {
    chip.addEventListener('click', () => chip.classList.toggle('selected'));
  });

  $('ob-start-btn').addEventListener('click', () => {
    const name = $('ob-name').value.trim() || 'Explorer';
    const moods = [...moodGrid.querySelectorAll('.mood-chip.selected')].map(c => c.dataset.mood);
    const types = [...typeGrid.querySelectorAll('.type-chip.selected')].map(c => c.dataset.type);

    state.user.name = name;
    state.user.initialMoods = moods;
    state.user.initialTypes = types;

    // Seed persona with initial preferences
    moods.forEach(m => { state.persona.moodScores[m] = (state.persona.moodScores[m] || 0) + 2; });
    types.forEach(t => { state.persona.typeScores[t] = (state.persona.typeScores[t] || 0) + 2; });
    if (moods[0]) state.activeMood = moods[0];

    // Launch app
    $('onboarding').style.animation = 'fadeOut 0.4s ease forwards';
    setTimeout(() => {
      $('onboarding').style.display = 'none';
      $('app').style.display = 'block';
      $('nav-greeting').textContent = `Hey, ${name} 👋`;
      initApp();
    }, 400);
  });
}

/* ── APP INIT ───────────────────────────────────────────── */
function initApp() {
  // Render mood selector in sidebar
  const moodSel = $('mood-selector');
  const moodKeys = Object.keys(MOODS).slice(0, 12);
  moodSel.innerHTML = moodKeys.map(m => `
    <button class="mood-select-btn ${state.activeMood===m?'active':''}" data-mood="${m}" id="mood-btn-${m}">
      <span class="m-emoji">${MOODS[m].emoji}</span>${MOODS[m].label}
    </button>`).join('');
  moodSel.querySelectorAll('.mood-select-btn').forEach(btn => {
    btn.addEventListener('click', () => setActiveMood(btn.dataset.mood));
  });

  // Type filter sidebar
  const typeFilters = $('type-filters');
  const types = ['all','movie','music','book','podcast','article'];
  typeFilters.innerHTML = types.map(t => {
    const count = t === 'all' ? CONTENT_DB.length : CONTENT_DB.filter(x=>x.type===t).length;
    return `<button class="type-filter-btn ${state.activeType===t?'active':''}" data-type="${t}" id="filter-${t}">
      <span>${TYPE_ICONS[t]}</span> ${t.charAt(0).toUpperCase()+t.slice(1)}${t!=='all'?'s':''}
      <span class="type-count">${count}</span>
    </button>`;
  }).join('');
  typeFilters.querySelectorAll('.type-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeType = btn.dataset.type;
      qsa('.type-filter-btn').forEach(b => b.classList.toggle('active', b.dataset.type === state.activeType));
      renderAll();
    });
  });

  // Persona button
  $('persona-open-btn').addEventListener('click', openPersonaModal);
  $('persona-modal-close').addEventListener('click', () => $('persona-modal').classList.remove('open'));
  $('persona-modal').addEventListener('click', e => { if (e.target === $('persona-modal')) $('persona-modal').classList.remove('open'); });

  renderAll();
}

/* ── BOOTSTRAP ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Add fadeOut keyframe
  const style = document.createElement('style');
  style.textContent = `@keyframes fadeOut{from{opacity:1}to{opacity:0}}`;
  document.head.appendChild(style);
  initOnboarding();
});
