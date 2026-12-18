const wiki = 'documents/The-Whispering-Flames-Wiki/';
const articles = {
  origins: 'Origins/README.md',
  timeline: 'Timeline.md',
  animals: 'Bestiary/README.md',
  peoples: 'Empires-and-human-species.md'
};
const reader = document.querySelector('#reader article');
let navigation = 0;

function destination(path, file) {
  const url = new URL(path, new URL(wiki + file, document.baseURI));
  if (!['https:', 'http:'].includes(url.protocol)) return '#home';
  const base = new URL(wiki, document.baseURI);
  if (url.origin !== base.origin) return url.href;
  const house = new URL('../House-of-Zuran/', base);
  if (url.pathname.startsWith(house.pathname)) return '#characters/' + url.pathname.slice(house.pathname.length);
  if (!url.pathname.startsWith(base.pathname)) return url.href;
  const name = url.pathname.slice(base.pathname.length);
  const section = Object.keys(articles).find(key => articles[key] === name);
  return section ? '#' + section : '#doc/' + name.replace(/\.md$/, '');
}

// Render the headings, inline styles, tables and links used by the local wiki.
function inline(parent, text, file) {
  const tokens = /(!?)\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*|\*([^*]+)\*/g;
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    parent.append(text.slice(end, match.index));
    const [, image, label, path, bold, italic] = match;
    const node = document.createElement(image ? 'img' : path ? 'a' : bold ? 'strong' : 'em');
    if (image) {
      node.src = new URL(path, new URL(wiki + file, document.baseURI));
      node.alt = label;
    } else {
      node.textContent = label || bold || italic;
      if (path) node.href = destination(path, file);
    }
    parent.append(node);
    end = match.index + match[0].length;
  }
  parent.append(text.slice(end));
}

function renderArticle(markdown, file) {
  const result = document.createDocumentFragment();
  let table, list;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('|')) {
      if (/^\|[-:| ]+\|$/.test(line)) continue;
      const heading = !table;
      if (heading) { table = document.createElement('table'); result.append(table); }
      const row = table.insertRow();
      for (const value of line.slice(1, -1).split('|')) {
        const cell = document.createElement(heading ? 'th' : 'td');
        inline(cell, value.trim(), file);
        row.append(cell);
      }
      continue;
    }
    table = null;
    if (/^\d+\. /.test(line)) {
      if (!list) { list = document.createElement('ol'); result.append(list); }
      const item = document.createElement('li');
      inline(item, line.replace(/^\d+\. /, ''), file);
      list.append(item);
      continue;
    }
    list = null;
    if (!line.trim()) continue;
    const block = document.createElement(line.startsWith('# ') ? 'h1' : line.startsWith('## ') ? 'h2' : 'p');
    inline(block, line.replace(/^#{1,2} /, ''), file);
    result.append(block);
  }
  reader.replaceChildren(result);
}

// Search the same source tables that readers see, including alternate spellings.
function addCourtSearch() {
  const chapters = [...reader.querySelectorAll('table a[href^="#doc/Origins/"]')];
  const panel = document.createElement('div');
  panel.className = 'court-search';
  panel.innerHTML = '<label for="court-query">Find a character or divine name</label><input id="court-query" type="search" placeholder="Try Zeus, Armez or Nüwa"><div role="status"></div><div class="matches"></div>';
  reader.querySelector('table').before(panel);
  const input = panel.querySelector('input');
  const message = panel.querySelector('[role=status]');
  const matches = panel.querySelector('.matches');
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  let books;
  async function loadRows(chapter) {
    const file = chapter.hash.slice(5) + '.md';
    const response = await fetch(wiki + file);
    if (!response.ok) throw Error();
    const rows = [];
    let header = true;
    for (const line of (await response.text()).split(/\r?\n/)) {
      if (!line.startsWith('|')) { header = true; continue; }
      if (header) { header = false; continue; }
      if (/^\|[-:| ]+\|$/.test(line)) continue;
      const title = line.slice(1).split('|').slice(0,2).map(cell =>
        cell.trim().replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*/g,'')).join(' · ');
      rows.push({title, chapter, key:normalize(title)});
    }
    return rows;
  }
  input.addEventListener('input', async () => {
    matches.replaceChildren();
    const query = normalize(input.value.trim());
    message.textContent = '';
    if (!query) return;
    if (!books) books = Promise.allSettled(chapters.map(loadRows));
    message.textContent = 'Searching the courts…';
    const results = await books;
    if (query !== normalize(input.value.trim()) || !panel.isConnected) return;
    const hits = results.flatMap(result => result.value || []).filter(row => row.key.includes(query));
    message.textContent = hits.length + (hits.length === 1 ? ' entry' : ' entries');
    if (results.some(result => result.status === 'rejected')) message.textContent += ' · Some chapters were unavailable';
    for (const {title,chapter} of hits) {
      const link = chapter.cloneNode(false);
      link.textContent = chapter.textContent + ' · ' + title;
      matches.append(link);
    }
  });
}

async function navigate() {
  const request = ++navigation;
  const route = location.hash.slice(1) || 'home';
  const [section, subpage] = route.split('/');
  const file = articles[section] || (section === 'doc' && /^doc\/((?:Bestiary|Origins)\/)?[a-zA-Z-]+$/.test(route) ? route.slice(4) + '.md' : null);
  const view = file ? 'reader' : ['map','characters'].includes(section) ? section : 'home';
  for (const id of ['home','reader','characters','map']) document.getElementById(id).hidden = id !== view;
  const active = file?.startsWith('Origins/') ? 'origins' : file?.startsWith('Bestiary/') ? 'animals' : section;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
  document.title = (document.querySelector('nav [aria-current]')?.textContent || 'Home') + ' · The Whispering Flames Wiki';
  if (view === 'map' || view === 'characters') {
    const frame = document.querySelector('#' + view + ' iframe');
    const page = view === 'characters' && /^[a-zA-Z-]+\.html$/.test(subpage || '') ? subpage : '';
    if (!frame.hasAttribute('src') || (view === 'characters' && frame.getAttribute('src') !== frame.dataset.src + page)) frame.src = frame.dataset.src + page;
  }
  if (!file) return;
  reader.textContent = 'Loading…';
  try {
    const response = await fetch(wiki + file);
    if (!response.ok) throw Error();
    const markdown = await response.text();
    if (request !== navigation) return;
    renderArticle(markdown, file);
    if (file === articles.origins) addCourtSearch();
    document.title = reader.querySelector('h1').textContent + ' · The Whispering Flames Wiki';
  } catch {
    if (request === navigation) reader.textContent = 'This wiki article could not be loaded.';
  }
}
window.addEventListener('hashchange', navigate);
navigate();
