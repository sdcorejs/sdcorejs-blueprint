// Khởi động site: header (framework, tìm trang), router hash (#/<id>, #/<id>/buoc-<n>), phím ← →.
// Không có sidebar: trang chủ của mỗi framework là sơ đồ thư mục, mọi trang chi tiết đi từ đó.
import { mountPatterns, patternRoute, patternSearch } from './patterns/index.js';
import { homeFor, stacks, stackInfo } from './stacks.js';
import { bindCodeActions } from './code.js';
import { mountDoc, renderDoc } from './doc.js';
import { mountExplorer, renderExplorer } from './explorer.js';
import { mountHome, renderHome } from './home.js';
import { bindChecklist } from './parts.js';
import { announce, arrowsBelongToFocus, esc, fold } from './util.js';

const data = window.BP_DATA;
const app = document.getElementById('app');
const SEARCH_LIMIT = 12;
const SEARCH_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m10.5 10.5 3.6 3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
let controller = null;
let currentId = null;
let currentStack = null;
// Trang vừa đọc: khi quay về sơ đồ, chọn lại thư mục chứa trang đó.
let lastPage = null;
let searchIndex = [];
let announceTimer = 0;

function shell() {
  app.innerHTML = `<header class="topbar">
      <a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">BP</span><span class="brand-name">SDCoreJS Blueprint</span></a>
      <ul class="stack-tabs" aria-label="Nhóm Blueprint">
        ${stacks.map(item => `<li><a class="stack-tab" data-stack="${item.id}" href="${item.href}">${item.title}</a></li>`).join('')}
      </ul>
      <span class="topbar-spacer"></span>
      <button type="button" class="search-toggle" aria-label="Tìm trang" aria-expanded="false" aria-controls="topbar-search">${SEARCH_ICON}</button>
      <div class="topbar-search" id="topbar-search" role="search">
        <label class="visually-hidden" for="page-search">Tìm trang</label>
        <span class="search-icon">${SEARCH_ICON}</span>
        <input id="page-search" type="search" placeholder="Tìm trang, ví dụ: phân quyền" autocomplete="off" aria-describedby="search-hint">
        <span class="visually-hidden" id="search-hint">Kết quả hiện ngay bên dưới; mũi tên xuống để chọn.</span>
        <div class="search-panel" hidden>
          <ul class="search-results" aria-label="Kết quả tìm trang"></ul>
          <p class="search-empty" hidden>Không có trang phù hợp.</p>
        </div>
      </div>
      <a class="gh-link" href="${esc(data.githubBlob)}angular/README.md">Markdown trên GitHub ↗</a>
    </header>
    <main class="main" id="main" tabindex="-1"></main>`;
}

// ---- Tìm trang (không cần gõ dấu) ---------------------------------------------------------------
const searchBox = () => document.getElementById('topbar-search');
const searchInput = () => document.getElementById('page-search');
const searchPanel = () => app.querySelector('.search-panel');
const resultLinks = () => [...app.querySelectorAll('.search-results a')];

function setSearchOpen(open, { focus = false } = {}) {
  searchBox().classList.toggle('open', open);
  app.querySelector('.search-toggle').setAttribute('aria-expanded', String(open));
  if (open && focus) searchInput().focus();
  if (!open) searchPanel().hidden = true;
}

function clearSearch() {
  searchInput().value = '';
  searchPanel().hidden = true;
  setSearchOpen(false);
}

function runSearch() {
  const terms = fold(searchInput().value).split(/\s+/).filter(Boolean);
  if (!terms.length) {
    searchPanel().hidden = true;
    return;
  }
  const hits = searchIndex.filter(item => terms.every(term => item.text.includes(term)));
  app.querySelector('.search-results').innerHTML = hits.slice(0, SEARCH_LIMIT).map(item => `<li><a class="search-result" href="#/${esc(item.id)}" data-nav="${esc(item.id)}">
      <span class="no">${esc(item.no)}</span><span class="t">${esc(item.title)}</span><span class="where">${esc(item.where)}</span>
    </a></li>`).join('');
  app.querySelector('.search-empty').hidden = hits.length > 0;
  searchPanel().hidden = false;
  window.clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => announce(hits.length ? `${hits.length} trang phù hợp` : 'Không có trang phù hợp'), 500);
}

function bindSearch() {
  const input = searchInput();
  input.addEventListener('input', runSearch);
  // Bấm lại vào ô đã có chữ thì mở lại kết quả (không dùng focus: Escape trả focus về ô mà không mở lại).
  input.addEventListener('click', () => { if (input.value.trim() && searchPanel().hidden) runSearch(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' && resultLinks().length) {
      event.preventDefault();
      resultLinks()[0].focus();
    } else if (event.key === 'Enter' && resultLinks().length) {
      event.preventDefault();
      resultLinks()[0].click();
    }
  });
  app.querySelector('.search-results').addEventListener('keydown', event => {
    const links = resultLinks();
    const index = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' && index < links.length - 1) { event.preventDefault(); links[index + 1].focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); (index > 0 ? links[index - 1] : input).focus(); }
  });
  app.querySelector('.search-toggle').addEventListener('click', () => setSearchOpen(!searchBox().classList.contains('open'), { focus: true }));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !searchBox().contains(document.activeElement)) return;
    if (!searchPanel().hidden) {
      searchPanel().hidden = true;
      input.focus();
    } else if (searchBox().classList.contains('open')) {
      setSearchOpen(false);
      app.querySelector('.search-toggle').focus();
    }
  });
  document.addEventListener('click', event => {
    if (!searchBox().contains(event.target) && !event.target.closest('.search-toggle')) searchPanel().hidden = true;
  });
}

function buildSearchIndex(stack) {
  if (stack === 'ui-patterns') return patternSearch(data.uiPatterns);
  const map = data.maps[stack];
  return data.groups.filter(group => !group.archived && (group.stack ?? 'angular') === stack).flatMap(group => group.pages.map(({ id }) => {
    const page = data.pages[id];
    const where = page.place?.path ?? page.place?.title ?? group.name;
    const nodeText = map.nodes.filter(node => node.pages.includes(id)).map(node => `${node.fullPath} ${node.title}`);
    return { id, no: page.no, title: page.title, where, text: fold([page.no, page.title, page.desc, ...page.tldrText, ...nodeText].join(' ')) };
  }));
}

// ---- Khung và router ------------------------------------------------------------------------------
function bindShell() {
  bindSearch();
  const main = document.getElementById('main');
  // Link “Bỏ qua tới nội dung” chỉ chuyển focus; không đổi hash (#main không phải route).
  document.querySelector('.skip-link')?.addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });
  bindCodeActions(main, data);
  bindChecklist(main);

  document.addEventListener('keydown', event => {
    if (!controller?.goStep || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (arrowsBelongToFocus(event.target)) return;
    const next = controller.step + (event.key === 'ArrowRight' ? 1 : -1);
    if (next < 1 || next > controller.count) return;
    event.preventDefault();
    controller.goStep(next, { focus: true });
  });
}

function parseHash() {
  const pattern = patternRoute(location.hash, data.uiPatterns);
  if (pattern) return { id: 'ui-patterns', pattern };
  const match = /^#\/([\w-]+)?(?:\/buoc-(\d+))?\/?$/.exec(location.hash || '#/');
  if (!match) return { id: null, step: null, invalid: true };
  return { id: match[1] ?? null, step: match[2] ? Number(match[2]) : null };
}

function selectStack(stack) {
  if (stack === currentStack) return;
  currentStack = stack;
  for (const link of app.querySelectorAll('[data-stack]')) {
    if (link.dataset.stack === stack) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  app.querySelector('.brand').href = stackInfo(stack).href;
  searchIndex = buildSearchIndex(stack);
  searchInput().placeholder = stack === 'ui-patterns' ? 'Tìm quy tắc, framework, thư viện' : 'Tìm trang, ví dụ: phân quyền';
  clearSearch();
}

function setGithubLink(id) {
  const link = app.querySelector('.gh-link');
  if (currentStack === 'ui-patterns') {
    link.textContent = 'GitHub ↗';
    link.href = 'https://github.com/' + data.generatedFrom.repo;
    return;
  }
  link.textContent = 'Markdown trên GitHub ↗';
  const page = id ? data.pages[id] : null;
  link.href = page ? page.githubHref : data.githubBlob + currentStack + '/README.md';
}

function route({ initial = false } = {}) {
  const { id: targetId, step, invalid, pattern } = parseHash();
  const home = homeFor(targetId);
  const id = home ? null : targetId;
  const stack = home ?? data.pages[id]?.stack ?? 'angular';
  selectStack(stack);
  const main = document.getElementById('main');
  if (id && id === currentId && controller) {
    if (step && step !== controller.step) controller.goStep(Math.min(step, controller.count));
    return;
  }
  controller?.destroy();
  controller = null;
  // Dừng smooth scroll của trang trước (← → trên layout Doc) để không kéo lệch trang mới.
  window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  currentId = id;
  // Đã chọn một kết quả tìm kiếm hoặc đổi trang: đóng ô tìm.
  if (searchBox().contains(document.activeElement)) document.activeElement.blur();
  clearSearch();
  setGithubLink(id);
  if (pattern) {
    controller = mountPatterns(main, data.uiPatterns, pattern);
  } else if (invalid || (id && !data.pages[id])) {
    document.title = 'Không tìm thấy · SDCoreJS Blueprint';
    main.innerHTML = `<div class="notfound"><h1 id="page-title" tabindex="-1">Không tìm thấy trang</h1><p style="margin-top:8px">Đường dẫn <code>${esc(location.hash)}</code> không khớp trang nào. <a href="#/">Về sơ đồ thư mục</a>.</p></div>`;
  } else if (!id) {
    document.title = 'SDCoreJS Blueprint · ' + stackInfo(stack).title;
    main.innerHTML = renderHome(data, stack);
    mountHome(main, data, stack, { from: lastPage });
  } else {
    const page = data.pages[id];
    lastPage = id;
    document.title = `${page.no} ${page.title} · SDCoreJS Blueprint`;
    const target = step ? Math.min(Math.max(step, 1), page.steps.length) : null;
    main.innerHTML = page.layout === 'explorer' ? renderExplorer(data, page) : renderDoc(data, page);
    // Trang mới luôn bắt đầu từ đầu; deep link tự cuộn tới bước sau khi mount.
    window.scrollTo(0, 0);
    controller = page.layout === 'explorer' ? mountExplorer(main, data, page, target) : mountDoc(main, data, page, target);
  }
  if (pattern || !controller) window.scrollTo(0, 0);
  // Chuyển trang trong site: đưa focus vào tiêu đề để trình đọc màn hình đọc tên trang mới.
  // Lần mở đầu thì không: trang đã ở đầu, và Chrome sẽ vẽ viền focus lên tiêu đề nếu thao tác gần nhất là phím (Enter ở thanh địa chỉ, F5).
  if (!initial) main.querySelector('#page-title')?.focus({ preventScroll: true });
}

shell();
bindShell();
window.addEventListener('hashchange', () => route());
route({ initial: true });
app.removeAttribute('aria-busy');
