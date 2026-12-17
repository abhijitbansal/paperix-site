// Home page only. Three enhancements; the page reads fine without them.
// Nothing here talks to a network, and the page's policy forbids it.
(() => {
  'use strict';

  // ---- Search over the sample scans already in the page ------------------
  const SNIPPET_BEFORE = 60;
  const SNIPPET_AFTER = 100;
  const input = document.getElementById('q');
  const count = document.getElementById('count');
  const scans = [...document.querySelectorAll('#hits li')].map((item) => {
    const body = item.querySelector('p');
    return { item, title: item.querySelector('h3'), name: item.querySelector('h3').textContent, body, text: body.textContent };
  });

  const wordsIn = (query) => query.toLowerCase().replace(/'/g, '’').split(/\s+/).filter(Boolean);

  // Fill `node` with `text`, wrapping every match in <mark>. Text nodes only.
  const paint = (node, text, words) => {
    node.textContent = '';
    if (!words.length) { node.textContent = text; return; }
    const safe = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
    text.split(new RegExp(`(${safe.join('|')})`, 'gi')).forEach((part, i) => {
      if (i % 2) { const m = document.createElement('mark'); m.textContent = part; node.append(m); } else if (part) { node.append(part); }
    });
  };

  const snippet = (text, words) => {
    const found = words.map((w) => text.toLowerCase().indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b);
    // One window around each match; windows that touch become one.
    const windows = (found.length ? found : [0]).reduce((list, at) => {
      const start = Math.max(0, at - SNIPPET_BEFORE);
      const end = Math.min(text.length, at + SNIPPET_AFTER);
      const last = list.at(-1);
      return last && start <= last.end ? [...list.slice(0, -1), { start: last.start, end }] : [...list, { start, end }];
    }, []);
    const pieces = windows.map(({ start, end }) => text.slice(
      start ? text.indexOf(' ', start) + 1 : 0,
      end < text.length ? text.lastIndexOf(' ', end) : end,
    ));
    return `${windows[0].start ? '… ' : ''}${pieces.join(' … ')}${windows.at(-1).end < text.length ? ' …' : ''}`;
  };

  const search = () => {
    const words = wordsIn(input.value);
    let hits = 0;
    scans.forEach((scan) => {
      const all = `${scan.name} ${scan.text}`.toLowerCase();
      const isHit = words.every((w) => all.includes(w));
      scan.item.hidden = !isHit;
      if (!isHit) return;
      hits += 1;
      paint(scan.title, scan.name, words);
      paint(scan.body, snippet(scan.text, words), words);
    });
    if (!words.length) count.textContent = 'Five sample scans';
    else if (!hits) count.textContent = 'No sample scan has all of those words';
    else count.textContent = `Found in ${hits} of ${scans.length} sample scans`;
  };

  if (input && count && scans.length) {
    document.getElementById('demo-search').hidden = false;
    document.getElementById('demo-note').hidden = false;
    input.addEventListener('input', search);
    document.querySelectorAll('.tries button').forEach((button) => {
      button.addEventListener('click', () => { input.value = button.textContent; search(); });
    });
    input.value = 'rent late';
    search();
  }

  // ---- Questions that point at the line in the lease ---------------------
  const asks = document.getElementById('asks');
  const questions = [...document.querySelectorAll('#qa li')];
  const choose = (chosen) => {
    questions.forEach((li) => {
      const isOn = li === chosen;
      li.classList.toggle('on', isOn);
      li.querySelector('button').setAttribute('aria-expanded', String(isOn));
      document.getElementById(li.dataset.line).classList.toggle('on', isOn);
    });
  };
  if (asks && questions.length) {
    questions.forEach((li) => {
      const label = li.querySelector('h3 span');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label.textContent;
      button.addEventListener('click', () => choose(li.classList.contains('on') ? null : li));
      label.replaceWith(button);
    });
    asks.classList.add('picks');
    choose(questions[0]);
  }

  // ---- Folders that hold still while the next one slides over ------------
  const main = document.getElementById('main');
  const folders = [...document.querySelectorAll('main .folder')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pin = () => folders.forEach((f) => f.style.setProperty('--height', `${f.offsetHeight}px`));
  const startOf = (folder) => main.offsetTop + folders.slice(0, folders.indexOf(folder)).reduce((sum, f) => sum + f.offsetHeight, 0);

  main.classList.add('stacks');
  pin();
  const watch = new ResizeObserver(pin);
  folders.forEach((f) => watch.observe(f));

  // A covered folder still holds focusable links. Bring it back into view when
  // the keyboard reaches one, so focus is never hidden under the next folder.
  // Only for the Tab key: a tap on something already in view must not move the page.
  let isTabbing = false;
  addEventListener('keydown', (event) => { isTabbing = event.key === 'Tab'; });
  addEventListener('keyup', () => { isTabbing = false; });
  addEventListener('pointerdown', () => { isTabbing = false; });
  main.addEventListener('focusin', (event) => {
    if (calm.matches || !isTabbing) return;
    const folder = event.target.closest('.folder');
    const next = folders[folders.indexOf(folder) + 1];
    const box = event.target.getBoundingClientRect();
    // The next folder's drawn tab sticks up above its top edge.
    const nextEdge = next ? (next.querySelector('.mark') ?? next).getBoundingClientRect().top : Infinity;
    const isCovered = nextEdge < box.bottom + 8;
    const isOffScreen = box.top < 20 || box.bottom > innerHeight - 20;
    if (!isCovered && !isOffScreen) return;
    const top = startOf(folder) + box.top - folder.getBoundingClientRect().top;
    const lastFree = next ? startOf(next) - innerHeight : Infinity; // past this the folder is pinned
    scrollTo({ top: Math.min(top - innerHeight / 3, lastFree), behavior: 'instant' });
  });
})();
