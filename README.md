# Scripture Notes — PWA

A fully offline-first Bible study app that installs on iPhone via "Add to Home Screen."

## Architecture

```
bible-notes/
├── index.html          # Single-page app shell
├── manifest.json       # PWA manifest (name, icons, display mode)
├── sw.js               # Service worker — caches assets, enables offline
├── css/
│   └── style.css       # Full UI + themes (CSS variables)
├── js/
│   ├── bible-data.js   # All 66 books with chapter counts
│   ├── db.js           # IndexedDB wrapper (getNote, saveNote, import/export)
│   └── app.js          # Router, views, event binding, CSV logic
└── icons/
    └── icon-*.png      # PWA icons (72px → 512px)
```

## Site Map

```
/                           Home — book list (Bible order / A–Z toggle)
  /#genesis                 Book — chapter grid + book-level notes
    /#genesis/1             Chapter — note editor
    /#genesis/2             Chapter — note editor
    ...
  /#matthew                 Book
    /#matthew/1             Chapter
    ...
```

## Features

- **Fully offline** via Service Worker + Cache API
- **IndexedDB** storage — all notes private on device, never uploaded
- **Auto-save** with 800ms debounce
- **4 themes**: Parchment, Midnight, Forest, Alabaster
- **CSV export/import** for backup and transfer
- **Note indicators** — gold ✦ dots show which books/chapters have notes
- **iOS native feel**: safe area insets, 16px min font (no zoom), tap highlights off
- **A–Z sort** toggle alongside canonical Bible order
- **Chapter nav arrows** on chapter pages

## Deployment (to enable iPhone install)

The app must be served over **HTTPS** for the Service Worker to register.

### Option A: GitHub Pages (free)
1. Create a repo, push these files to `/` or `/docs`
2. Enable GitHub Pages in repo Settings → Pages
3. Open the HTTPS URL on your iPhone in Safari
4. Tap Share → "Add to Home Screen"

### Option B: Netlify (free)
1. Drag the `bible-notes/` folder to app.netlify.com/drop
2. A live HTTPS URL is created instantly
3. Open in Safari → Share → Add to Home Screen

### Option C: Local (testing only)
```bash
npx serve bible-notes/
# Then use ngrok or similar for HTTPS tunnel
```

## Notes on iOS PWA

- Must open the URL in **Safari** (not Chrome) to see "Add to Home Screen"
- After install, the app opens fullscreen with no browser chrome
- Status bar is black-translucent — app content flows under it (handled via `env(safe-area-inset-top)`)
- All data stored in IndexedDB persists across sessions

## Extending

- **Add Bible text**: Fetch from a public API (bible-api.com) in `renderChapter()` and cache via Service Worker
- **Search notes**: Add a search view that queries IndexedDB with a prefix scan
- **Tags/highlights**: Extend the DB schema with a `tags` field per note
- **Cloud sync**: Add a sync layer (Firebase/Supabase) behind the existing `db.js` interface
