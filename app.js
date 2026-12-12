'use strict';

/* ---------- storage ---------- */
const KEY = 'joyWordSearch.sentences';
const PAGE_SIZE = 25; // sentences per page, on both tabs
let sentences = load();

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
  catch { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(sentences)); }
const norm = (s) => s.trim().replace(/\s+/g, ' ');
const keyOf = (s) => norm(s).toLowerCase();

/** Adds sentences, skipping blanks and duplicates (ignoring case). Returns {added, skipped}. */
function addSentences(list) {
  const seen = new Set(sentences.map(keyOf));
  let added = 0, skipped = 0;
  for (const raw of list) {
    const s = norm(String(raw ?? ''));
    if (!s) continue;
    const k = s.toLowerCase();
    if (seen.has(k)) { skipped++; continue; }
    seen.add(k); sentences.push(s); added++;
  }
  if (added) save();
  return { added, skipped };
}

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 1600);
}

async function copyText(plain, html) {
  try {
    if (html && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/plain': new Blob([plain], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      })]);
    } else {
      await navigator.clipboard.writeText(plain);
    }
    toast('Copied');
  } catch {
    // Fallback for browsers that block the clipboard API.
    const ta = document.createElement('textarea');
    ta.value = plain; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    toast(ok ? 'Copied' : 'Copy failed');
  }
}

/* ---------- tabs ---------- */
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
function showTab(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === name));
  if (name === 'search') { runSearch(); $('q').focus(); } else { renderSetup(); $('new-sentence').focus(); }
}

/* ---------- search ---------- */
let current = []; // [{plain, boldHtml, blank}]

function runSearch() {
  const q = $('q').value;
  const listB = $('list-bold'), listU = $('list-blank');
  listB.innerHTML = ''; listU.innerHTML = ''; current = [];

  if (!q.trim()) {
    $('count').textContent = '';
    $('empty-hint').textContent = sentences.length
      ? `${sentences.length} sentences ready. Type some letters to search.`
      : 'No sentences yet. Add some on the Setup tab.';
    renderResults();
    return;
  }
  const re = new RegExp(reEsc(q), 'gi');
  for (const s of sentences) {
    re.lastIndex = 0;
    if (!re.test(s)) continue;
    let boldHtml = '', blank = '', last = 0;
    re.lastIndex = 0;
    for (const m of s.matchAll(re)) {
      boldHtml += esc(s.slice(last, m.index)) + '<b>' + esc(m[0]) + '</b>';
      blank += s.slice(last, m.index) + '_'.repeat([...m[0]].length);
      last = m.index + m[0].length;
    }
    boldHtml += esc(s.slice(last)); blank += s.slice(last);
    current.push({ plain: s, boldHtml, blank });
  }

  $('count').textContent = `${current.length} found`;
  $('empty-hint').textContent = current.length ? '' : `No sentences contain “${q}”.`;
  searchPage = 1;
  renderResults();
}

let searchPage = 1;

function renderResults() {
  const listB = $('list-bold'), listU = $('list-blank');
  listB.innerHTML = ''; listU.innerHTML = '';
  const pages = Math.max(1, Math.ceil(current.length / PAGE_SIZE));
  searchPage = Math.min(Math.max(1, searchPage), pages);
  const start = (searchPage - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, current.length);

  const fragB = document.createDocumentFragment(), fragU = document.createDocumentFragment();
  for (let i = start; i < end; i++) {
    const r = current[i];
    fragB.appendChild(row(`<span class="text">${r.boldHtml}</span>`, i, 'bold'));
    fragU.appendChild(row(`<span class="text blank">${esc(r.blank)}</span>`, i, 'blank'));
  }
  listB.appendChild(fragB); listU.appendChild(fragU);

  const info = current.length ? `Showing ${start + 1}–${end} of ${current.length} · Page ${searchPage} of ${pages}` : '';
  document.querySelectorAll('#search .pager').forEach((p) => {
    p.hidden = pages < 2;
    p.querySelector('.page-info').textContent = info;
    p.querySelector('[data-go=prev]').disabled = searchPage <= 1;
    p.querySelector('[data-go=next]').disabled = searchPage >= pages;
  });
  document.querySelectorAll('.copy-all').forEach((b) => {
    b.textContent = current.length > PAGE_SIZE ? `Copy whole list (${current.length})` : 'Copy whole list';
  });
}

document.querySelectorAll('#search .pager').forEach((p) => p.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  searchPage += b.dataset.go === 'next' ? 1 : -1;
  renderResults();
  $('q').scrollIntoView({ block: 'nearest' });
}));

function row(inner, i, kind) {
  const li = document.createElement('li');
  li.innerHTML = inner + `<button class="copy" data-i="${i}" data-kind="${kind}">Copy</button>`;
  return li;
}

$('q').addEventListener('input', runSearch);

document.querySelector('.columns').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('copy')) {
    const r = current[+b.dataset.i];
    if (b.dataset.kind === 'bold') copyText(r.plain, r.boldHtml); else copyText(r.blank);
  } else if (b.classList.contains('copy-all')) {
    if (!current.length) return toast('Nothing to copy');
    if (b.dataset.list === 'bold') {
      copyText(current.map((r) => r.plain).join('\n'), current.map((r) => r.boldHtml).join('<br>'));
    } else {
      copyText(current.map((r) => r.blank).join('\n'));
    }
  }
});

/* ---------- setup ---------- */
$('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('new-sentence');
  const text = norm(input.value);
  if (!text) return input.focus();
  if (sentences.some((s) => keyOf(s) === text.toLowerCase())) { toast('Already in the list'); return input.focus(); }
  const final = await spellGate(text, 'Add');
  if (final === null) return input.focus();           // operator chose to fix it
  if (final !== text) input.value = final;
  const { added } = addSentences([final]);
  if (added) { input.value = ''; page = 1; renderSetup(); toast('Added'); }
  else toast('Already in the list');
  input.focus();
});

/* ---------- spelling (British English) ---------- */
const MYWORDS_KEY = 'joyWordSearch.myWords';
let myWords = new Set(JSON.parse(localStorage.getItem(MYWORDS_KEY) || '[]'));
let dict = null;
const dictReady = new Promise((resolve) => {
  // Load quietly after the page is up; the app works without it if it fails.
  setTimeout(() => {
    if (typeof Typo === 'undefined') return resolve(null);
    Typo.load('en_GB', { dictionaryPath: 'vendor/dictionaries' })
      .then((d) => { dict = d; resolve(d); })
      .catch(() => resolve(null));
  }, 300);
});

const WORD_RE = /[A-Za-z\u00C0-\u024F]+(?:['\u2019][A-Za-z\u00C0-\u024F]+)*/g;

function wordOk(w) {
  const lw = w.toLowerCase();
  if (myWords.has(lw)) return true;
  if (w.length > 1 && w === w.toUpperCase()) return true;   // acronyms like BBC
  const plain = w.replace(/\u2019/g, "'");
  return dict.check(plain) || dict.check(lw) || dict.check(plain.replace(/'s$/i, ''));
}

/** Returns the distinct words in text the dictionary doesn't know. */
async function unknownWords(text) {
  const d = await Promise.race([dictReady, new Promise((r) => setTimeout(() => r(null), 8000))]);
  if (!d) return [];
  const seen = new Set(), bad = [];
  for (const m of text.matchAll(WORD_RE)) {
    const w = m[0];
    if (seen.has(w.toLowerCase())) continue;
    seen.add(w.toLowerCase());
    if (!wordOk(w)) bad.push(w);
  }
  return bad;
}

/** Damerau–Levenshtein distance (counts a swap of two letters as one edit). */
function editDistance(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Up to `limit` suggestions, closest first, in the same case style as the word typed. */
function suggestFor(w, limit = 4) {
  const lower = w === w.toLowerCase();
  const cap = !lower && w[0] === w[0].toUpperCase() && w.slice(1) === w.slice(1).toLowerCase();
  const pool = [];
  // Swapped neighbouring letters ("teh" → "the"), which the dictionary's own suggester misses.
  for (let i = 0; i < w.length - 1; i++) {
    const s = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
    if (dict.check(s) || dict.check(s.toLowerCase())) pool.push(s.toLowerCase());
  }
  pool.push(...dict.suggest(w, 15));
  const seen = new Set(), out = [];
  pool
    .filter((s) => !/^\d/.test(s))
    .map((s, idx) => ({ s, idx, dist: editDistance(w, s) }))
    .sort((x, y) => x.dist - y.dist || x.idx - y.idx)
    .forEach(({ s }) => {
      let v = s;
      if (lower && dict.check(s.toLowerCase())) v = s.toLowerCase();
      else if (cap) v = s[0].toUpperCase() + s.slice(1);
      const k = v.toLowerCase();
      if (!seen.has(k) && k !== w.toLowerCase()) { seen.add(k); out.push(v); }
    });
  return out.slice(0, limit);
}

const wordRe = (w) => new RegExp(`(?<![A-Za-z\u00C0-\u024F'\u2019])${reEsc(w)}(?![A-Za-z\u00C0-\u024F'\u2019])`, 'g');

/**
 * Checks spelling. Resolves with the text to save (possibly corrected),
 * or null if the operator wants to go back and fix it themselves.
 */
async function spellGate(text, verb) {
  let bad = await unknownWords(text);
  if (!bad.length) return text;
  const dlg = $('spell-dialog');
  $('spell-go').textContent = `${verb} anyway`;
  $('spell-learn').textContent = `Add word${bad.length === 1 ? '' : 's'} to my dictionary & ${verb.toLowerCase()}`;

  const draw = () => {
    let html = esc(text);
    for (const w of bad) html = html.replace(wordRe(esc(w)), '<mark>$&</mark>');
    $('spell-sentence').innerHTML = html;
    $('spell-words').innerHTML = bad.map((w) =>
      `<li data-w="${esc(w)}"><span class="bad">${esc(w)}</span> <span class="sugs muted">finding suggestions…</span></li>`).join('');
    $('spell-title').textContent = bad.length
      ? `Possible spelling mistake${bad.length === 1 ? '' : 's'}`
      : 'All fixed';
    $('spell-learn').hidden = !bad.length;
    $('spell-go').textContent = bad.length ? `${verb} anyway` : verb;
    // Suggestions are slow-ish, so fill them in after the dialog shows.
    setTimeout(() => {
      for (const li of $('spell-words').children) {
        const w = li.dataset.w;
        const sugs = suggestFor(w);
        li.querySelector('.sugs').innerHTML = sugs.length
          ? sugs.map((s) => `<button type="button" class="sug" data-to="${esc(s)}">${esc(s)}</button>`).join(' ')
          : 'no suggestions';
      }
    }, 30);
  };
  draw();
  dlg.showModal();

  return new Promise((resolve) => {
    const done = (v) => { dlg.close(); dlg.onclick = null; dlg.oncancel = null; resolve(v); };
    dlg.oncancel = (e) => { e.preventDefault(); done(null); };
    dlg.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('sug')) {
        const w = b.closest('li').dataset.w;
        text = text.replace(wordRe(w), b.dataset.to);
        bad = bad.filter((x) => x !== w);
        draw();
      } else if (b.id === 'spell-fix') {
        done(null);
        // Put any corrections made so far back in the box being edited.
        const box = document.querySelector('#sentence-list input') || $('new-sentence');
        box.value = text; box.focus();
      } else if (b.id === 'spell-go') {
        done(text);
      } else if (b.id === 'spell-learn') {
        bad.forEach((w) => myWords.add(w.toLowerCase()));
        localStorage.setItem(MYWORDS_KEY, JSON.stringify([...myWords]));
        done(text);
      }
    };
  });
}

let page = 1;

$('filter').addEventListener('input', () => { page = 1; renderSetup(); });
document.querySelectorAll('#setup .pager').forEach((p) => p.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  page += b.dataset.go === 'next' ? 1 : -1;
  renderSetup();
  $('sentence-list').scrollIntoView({ block: 'nearest' });
}));

function renderSetup() {
  $('total').textContent = sentences.length;
  const f = $('filter').value.trim().toLowerCase();
  // Newest first, so what was just typed is at the top.
  const shown = [];
  for (let i = sentences.length - 1; i >= 0; i--) {
    if (!f || sentences[i].toLowerCase().includes(f)) shown.push(i);
  }
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  page = Math.min(Math.max(1, page), pages);
  const start = (page - 1) * PAGE_SIZE;
  const slice = shown.slice(start, start + PAGE_SIZE);

  const ul = $('sentence-list'); ul.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const i of slice) {
    const li = document.createElement('li');
    li.dataset.i = i;
    li.innerHTML = `<span class="text">${esc(sentences[i])}</span><button data-act="edit">Edit</button><button data-act="del" class="danger">Delete</button>`;
    frag.appendChild(li);
  }
  ul.appendChild(frag);

  $('filter-info').textContent = f
    ? (shown.length ? `${shown.length} match${shown.length === 1 ? '' : 'es'}` : 'No sentences match')
    : '';
  const info = shown.length ? `Showing ${start + 1}–${start + slice.length} of ${shown.length} · Page ${page} of ${pages}` : '';
  document.querySelectorAll('#setup .pager').forEach((p) => {
    p.hidden = pages < 2;
    p.querySelector('.page-info').textContent = info;
    p.querySelector('[data-go=prev]').disabled = page <= 1;
    p.querySelector('[data-go=next]').disabled = page >= pages;
  });
}

$('sentence-list').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const li = b.closest('li'); const i = +li.dataset.i;
  if (b.dataset.act === 'del') {
    if (!confirm(`Delete this sentence?\n\n${sentences[i]}`)) return;
    sentences.splice(i, 1); save(); renderSetup();
  } else if (b.dataset.act === 'edit') {
    li.innerHTML = `<input type="text" spellcheck="true" autocorrect="on" autocapitalize="sentences"><button data-act="save">Save</button><button data-act="cancel">Cancel</button>`;
    const inp = li.querySelector('input'); inp.value = sentences[i]; inp.focus();
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') li.querySelector('[data-act=save]').click();
      if (ev.key === 'Escape') renderSetup();
    });
  } else if (b.dataset.act === 'save') {
    let v = norm(li.querySelector('input').value);
    if (!v) return toast('Sentence is empty');
    if (sentences.some((s, j) => j !== i && keyOf(s) === v.toLowerCase())) return toast('Already in the list');
    if (v !== sentences[i]) {
      v = await spellGate(v, 'Save');
      if (v === null) return;
      if (sentences.some((s, j) => j !== i && keyOf(s) === v.toLowerCase())) return toast('Already in the list');
    }
    sentences[i] = v; save(); renderSetup();
  } else if (b.dataset.act === 'cancel') {
    renderSetup();
  }
});

$('clear-all').addEventListener('click', () => {
  if (!sentences.length) return;
  if (!confirm(`Delete all ${sentences.length} sentences? Export a CSV first if you want a backup.`)) return;
  sentences = []; save(); renderSetup(); toast('All deleted');
});

/* ---------- CSV ---------- */
/** Parses CSV text into rows of cells (handles quotes, "" escapes, CRLF, BOM). */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

$('import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  const rows = parseCSV(await file.text());
  // A multi-column file with a "Sentence" header: use that column.
  // Otherwise each line is one sentence; unquoted commas belong to the sentence.
  const head = rows[0] || [];
  const col = head.findIndex((c) => /^\s*sentences?\s*$/i.test(c));
  let cells;
  if (col >= 0 && head.length > 1) cells = rows.slice(1).map((r) => r[col] ?? '');
  else cells = rows.slice(col === 0 ? 1 : 0).map((r) => r.join(','));
  const { added, skipped } = addSentences(cells);
  $('setup-msg').textContent = `Imported ${added} new sentence${added === 1 ? '' : 's'} from ${file.name}` +
    (skipped ? ` (${skipped} already in the list, skipped).` : '.');
  renderSetup();
});

$('export').addEventListener('click', () => {
  if (!sentences.length) return toast('No sentences to export');
  const csv = '﻿Sentence\r\n' + sentences.map((s) => '"' + s.replace(/"/g, '""') + '"').join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `joy-word-search-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $('setup-msg').textContent = `Exported ${sentences.length} sentences.`;
});

/* ---------- other tabs / windows stay in step ---------- */
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  sentences = load(); runSearch(); renderSetup();
});

/* ---------- install as app ---------- */
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; $('install').hidden = false; });
$('install').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; $('install').hidden = true;
});
window.addEventListener('appinstalled', () => { $('install').hidden = true; });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js');
}

runSearch();
$('q').focus();
