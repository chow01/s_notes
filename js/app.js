// ── State ──────────────────────────────────────────────────────────────────
const state = {
  route: [],       // [] = home, ['genesis'] = book, ['genesis', '1'] = chapter
  sortMode: 'canonical',  // 'canonical' | 'alpha'
  theme: 'parchment',
  settingsOpen: false,
  saveTimer: null
};

const THEMES = {
  parchment: { label: 'Parchment', '--bg': '#1a1410', '--surface': '#241e16', '--surface2': '#2e2518', '--border': '#4a3d28', '--gold': '#c9a84c', '--gold2': '#e8c96a', '--text': '#e8dcc8', '--text2': '#a89878', '--accent': '#8b5e3c' },
  midnight: { label: 'Midnight', '--bg': '#0d0f1a', '--surface': '#13162a', '--surface2': '#1a1f38', '--border': '#2a3060', '--gold': '#7b9cf4', '--gold2': '#a0b8ff', '--text': '#d0d8f8', '--text2': '#8090c0', '--accent': '#4a6ee8' },
  forest:   { label: 'Forest', '--bg': '#0f1a12', '--surface': '#162118', '--surface2': '#1e2e20', '--border': '#2e4832', '--gold': '#7bc47b', '--gold2': '#9ed89e', '--text': '#d0e8d0', '--text2': '#7aaa7a', '--accent': '#4a9450' },
  alabaster:{ label: 'Alabaster', '--bg': '#f5f0e8', '--surface': '#ede8de', '--surface2': '#e4ddd0', '--border': '#c8bfa8', '--gold': '#8b5e2a', '--gold2': '#a0722a', '--text': '#2a1f0e', '--text2': '#6a5a40', '--accent': '#c06020' }
};

// ── Router ────────────────────────────────────────────────────────────────
function navigate(route) {
  state.route = route;
  history.pushState({ route }, '', '#' + route.join('/'));
  render();
}

window.addEventListener('popstate', (e) => {
  state.route = e.state?.route || parseHash();
  render();
});

function parseHash() {
  const h = location.hash.replace('#', '');
  return h ? h.split('/').filter(Boolean) : [];
}

// ── Theme ─────────────────────────────────────────────────────────────────
function applyTheme(name) {
  state.theme = name;
  const vars = THEMES[name];
  const root = document.documentElement.style;
  Object.entries(vars).forEach(([k, v]) => { if (k.startsWith('--')) root.setProperty(k, v); });
  setSetting('theme', name);
}

// ── Render ────────────────────────────────────────────────────────────────
async function render() {
  const app = document.getElementById('app');
  const [bookId, chapter] = state.route;

  if (chapter) {
    app.innerHTML = await renderChapter(bookId, parseInt(chapter));
  } else if (bookId) {
    app.innerHTML = await renderBook(bookId);
  } else {
    app.innerHTML = await renderHome();
  }

  attachListeners();
  window.scrollTo(0, 0);
}

// ── Home View ─────────────────────────────────────────────────────────────
async function renderHome() {
  const sorted = state.sortMode === 'alpha'
    ? [...BIBLE_BOOKS].sort((a, b) => a.name.localeCompare(b.name))
    : BIBLE_BOOKS;

  const otBooks = sorted.filter(b => b.testament === 'OT');
  const ntBooks = sorted.filter(b => b.testament === 'NT');

  const noteFlags = await Promise.all(BIBLE_BOOKS.map(b => hasNote('book_' + b.id)));
  const noteFlagMap = {};
  BIBLE_BOOKS.forEach((b, i) => { noteFlagMap[b.id] = noteFlags[i]; });

  const bookRow = (b) => `
    <button class="book-row" data-book="${b.id}">
      <div class="book-row-inner">
        <span class="book-name">${b.name}</span>
        <div class="book-meta">
          ${noteFlagMap[b.id] ? '<span class="note-dot" title="Has notes">✦</span>' : ''}
          <span class="chapter-count">${b.chapters} ch</span>
          <span class="chevron">›</span>
        </div>
      </div>
    </button>`;

  const makeSection = (label, books) => `
    <div class="testament-section">
      <div class="testament-label">${label}</div>
      ${books.map(bookRow).join('')}
    </div>`;

  return `
    <div class="view view-home">
      <header class="app-header">
        <div class="header-top">
          <div class="app-logo">
            <div class="logo-icon">✦</div>
            <div class="logo-text">
              <span class="logo-title">Scripture</span>
              <span class="logo-sub">Notes</span>
            </div>
          </div>
          <button class="icon-btn settings-btn" id="settingsBtn" aria-label="Settings">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
        </div>
        <div class="sort-tabs">
          <button class="sort-tab ${state.sortMode === 'canonical' ? 'active' : ''}" data-sort="canonical">Bible Order</button>
          <button class="sort-tab ${state.sortMode === 'alpha' ? 'active' : ''}" data-sort="alpha">A–Z</button>
        </div>
      </header>

      <main class="book-list">
        ${state.sortMode === 'canonical'
          ? makeSection('Old Testament', otBooks) + makeSection('New Testament', ntBooks)
          : `<div class="testament-section">${sorted.map(bookRow).join('')}</div>`
        }
      </main>

      ${renderSettingsDrawer()}
    </div>`;
}

function renderSettingsDrawer() {
  const themeOptions = Object.entries(THEMES).map(([key, t]) => `
    <button class="theme-chip ${state.theme === key ? 'active' : ''}" data-theme="${key}">${t.label}</button>
  `).join('');

  return `
    <div class="settings-overlay ${state.settingsOpen ? 'open' : ''}" id="settingsOverlay">
      <div class="settings-drawer">
        <div class="drawer-header">
          <h2>Settings</h2>
          <button class="icon-btn" id="closeSettings">✕</button>
        </div>
        <section class="drawer-section">
          <div class="section-label">Theme</div>
          <div class="theme-chips">${themeOptions}</div>
        </section>
        <section class="drawer-section">
          <div class="section-label">Data</div>
          <div class="data-btns">
            <button class="data-btn" id="exportBtn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </button>
            <label class="data-btn" for="importFile">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Import CSV
            </label>
            <input type="file" id="importFile" accept=".csv" style="display:none">
          </div>
        </section>
        <section class="drawer-section">
          <div class="section-label">About</div>
          <p class="about-text">Scripture Notes — offline-first Bible study companion. All your notes are stored privately on this device.</p>
        </section>
      </div>
    </div>`;
}

// ── Book View ─────────────────────────────────────────────────────────────
async function renderBook(bookId) {
  const book = BIBLE_BOOKS.find(b => b.id === bookId);
  if (!book) return '<div class="error">Book not found</div>';

  const bookNote = await getNote('book_' + bookId);
  const chapterFlags = await Promise.all(
    Array.from({ length: book.chapters }, (_, i) => hasNote(`${bookId}_${i + 1}`))
  );

  const chapterGrid = Array.from({ length: book.chapters }, (_, i) => {
    const num = i + 1;
    const hasN = chapterFlags[i];
    return `<button class="chapter-cell ${hasN ? 'has-note' : ''}" data-chapter="${num}">
      <span class="ch-num">${num}</span>
      ${hasN ? '<span class="ch-dot">✦</span>' : ''}
    </button>`;
  }).join('');

  return `
    <div class="view view-book">
      <header class="sub-header">
        <button class="back-btn" data-nav="">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 class="sub-title">${book.name}</h1>
        <div class="sub-actions">
          <button class="notes-fab ${bookNote ? 'has-note' : ''}" id="bookNoteBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            Book Notes
          </button>
        </div>
      </header>

      <div class="book-note-panel ${bookNote ? 'has-content' : ''}" id="bookNotePanel" style="display:none">
        <div class="note-panel-inner">
          <div class="note-label">Notes on ${book.name}</div>
          <textarea class="note-textarea" id="bookNoteArea" placeholder="Write your notes on ${book.name} here…" data-note-id="book_${bookId}">${escHtml(bookNote)}</textarea>
          <div class="note-saved-indicator" id="savedIndicator">Saved ✓</div>
        </div>
      </div>

      <main class="chapter-section">
        <div class="section-label chapter-label">Chapters</div>
        <div class="chapter-grid">${chapterGrid}</div>
      </main>
    </div>`;
}

// ── Chapter View ──────────────────────────────────────────────────────────
async function renderChapter(bookId, chapterNum) {
  const book = BIBLE_BOOKS.find(b => b.id === bookId);
  if (!book) return '<div class="error">Book not found</div>';

  const noteId = `${bookId}_${chapterNum}`;
  const noteContent = await getNote(noteId);
  const hasPrev = chapterNum > 1;
  const hasNext = chapterNum < book.chapters;

  return `
    <div class="view view-chapter">
      <header class="sub-header">
        <button class="back-btn" data-nav="${bookId}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h1 class="sub-title">${book.name} <span class="ch-label">Ch. ${chapterNum}</span></h1>
        <div class="ch-nav-btns">
          <button class="ch-nav ${hasPrev ? '' : 'disabled'}" data-nav="${bookId}/${chapterNum - 1}" ${!hasPrev ? 'disabled' : ''} title="Previous chapter">‹</button>
          <button class="ch-nav ${hasNext ? '' : 'disabled'}" data-nav="${bookId}/${chapterNum + 1}" ${!hasNext ? 'disabled' : ''} title="Next chapter">›</button>
        </div>
      </header>

      <main class="note-main">
        <div class="note-container">
          <div class="note-header-row">
            <div class="note-label">Chapter ${chapterNum} Notes</div>
            <div class="note-saved-indicator" id="savedIndicator"></div>
          </div>
          <textarea
            class="note-textarea chapter-note"
            id="chapterNoteArea"
            placeholder="Write your study notes, reflections, key verses…"
            data-note-id="${noteId}"
          >${escHtml(noteContent)}</textarea>
        </div>
      </main>
    </div>`;
}

// ── Event Listeners ───────────────────────────────────────────────────────
function attachListeners() {
  // Book rows
  document.querySelectorAll('[data-book]').forEach(el => {
    el.addEventListener('click', () => navigate([el.dataset.book]));
  });

  // Chapter cells
  document.querySelectorAll('[data-chapter]').forEach(el => {
    el.addEventListener('click', () => navigate([state.route[0], el.dataset.chapter]));
  });

  // Back / nav buttons
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => {
      const parts = el.dataset.nav.split('/').filter(Boolean);
      navigate(parts);
    });
  });

  // Sort tabs
  document.querySelectorAll('[data-sort]').forEach(el => {
    el.addEventListener('click', () => {
      state.sortMode = el.dataset.sort;
      render();
    });
  });

  // Settings
  const settingsBtn = document.getElementById('settingsBtn');
  if (settingsBtn) settingsBtn.addEventListener('click', () => {
    state.settingsOpen = true;
    render().then(() => {
      const overlay = document.getElementById('settingsOverlay');
      if (overlay) setTimeout(() => overlay.classList.add('open'), 10);
    });
  });

  const closeSettings = document.getElementById('closeSettings');
  if (closeSettings) closeSettings.addEventListener('click', () => {
    state.settingsOpen = false;
    render();
  });

  const overlay = document.getElementById('settingsOverlay');
  if (overlay) overlay.addEventListener('click', (e) => {
    if (e.target === overlay) { state.settingsOpen = false; render(); }
  });

  // Theme chips
  document.querySelectorAll('[data-theme]').forEach(el => {
    el.addEventListener('click', () => { applyTheme(el.dataset.theme); render(); });
  });

  // Book notes toggle
  const bookNoteBtn = document.getElementById('bookNoteBtn');
  if (bookNoteBtn) {
    bookNoteBtn.addEventListener('click', () => {
      const panel = document.getElementById('bookNotePanel');
      const visible = panel.style.display !== 'none';
      panel.style.display = visible ? 'none' : 'block';
      if (!visible) document.getElementById('bookNoteArea')?.focus();
    });
  }

  // Auto-save notes
  document.querySelectorAll('textarea[data-note-id]').forEach(el => {
    el.addEventListener('input', () => {
      clearTimeout(state.saveTimer);
      const ind = document.getElementById('savedIndicator');
      if (ind) { ind.textContent = ''; ind.classList.remove('show'); }
      state.saveTimer = setTimeout(async () => {
        await saveNote(el.dataset.noteId, el.value);
        if (ind) { ind.textContent = 'Saved ✓'; ind.classList.add('show'); }
        // Update cell dot if chapter note
        const parts = el.dataset.noteId.split('_');
        if (parts.length === 2 && !isNaN(parts[1])) {
          const cell = document.querySelector(`[data-chapter="${parts[1]}"]`);
          if (cell) cell.classList.toggle('has-note', !!el.value.trim());
        }
      }, 800);
    });
  });

  // Export
  const exportBtn = document.getElementById('exportBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportCSV);

  // Import
  const importFile = document.getElementById('importFile');
  if (importFile) importFile.addEventListener('change', importCSV);
}

// ── CSV Export/Import ─────────────────────────────────────────────────────
async function exportCSV() {
  const all = await getAllNotes();
  const rows = [['id', 'content', 'updated']];
  all.forEach(n => {
    rows.push([`"${n.id}"`, `"${(n.content || '').replace(/"/g, '""')}"`, n.updated || '']);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'scripture-notes-' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
}

function parseCSV(text) {
  const results = [];
  let i = 0;
  const len = text.length;

  function parseField() {
    if (text[i] === '"') {
      i++; // skip opening quote
      let val = '';
      while (i < len) {
        if (text[i] === '"' && text[i + 1] === '"') { val += '"'; i += 2; }
        else if (text[i] === '"') { i++; break; } // closing quote
        else { val += text[i++]; }
      }
      return val;
    } else {
      let val = '';
      while (i < len && text[i] !== ',' && text[i] !== '\n' && text[i] !== '\r') val += text[i++];
      return val;
    }
  }

  function parseLine() {
    const fields = [];
    while (i < len && text[i] !== '\n' && text[i] !== '\r') {
      fields.push(parseField());
      if (text[i] === ',') i++;
    }
    // skip \r\n or \n
    if (text[i] === '\r') i++;
    if (text[i] === '\n') i++;
    return fields;
  }

  parseLine(); // skip header row
  while (i < len) {
    const fields = parseLine();
    if (fields.length >= 2 && fields[0]) {
      results.push({
        id: fields[0],
        content: fields[1] || '',
        updated: parseInt(fields[2]) || Date.now()
      });
    }
  }
  return results;
}

async function importCSV(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const notes = parseCSV(text).filter(n => n.id && n.content.trim());
    if (notes.length === 0) {
      alert('No notes found in this file. Make sure it was exported from Scripture Notes.');
      e.target.value = '';
      return;
    }
    await importNotes(notes);
    alert(`✓ Imported ${notes.length} note${notes.length !== 1 ? 's' : ''} successfully!`);
    e.target.value = '';
    state.settingsOpen = false;
    render();
  } catch (err) {
    alert('Import failed — the file may be corrupted or in the wrong format.');
    console.error('Import error:', err);
    e.target.value = '';
  }
}

// ── Utils ─────────────────────────────────────────────────────────────────
function escHtml(str) {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Boot ──────────────────────────────────────────────────────────────────
async function boot() {
  // Load saved theme
  const savedTheme = await getSetting('theme');
  if (savedTheme && THEMES[savedTheme]) applyTheme(savedTheme);
  else applyTheme('parchment');

  // Parse initial route
  state.route = parseHash();

  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  render();
}

window.addEventListener('DOMContentLoaded', boot);
