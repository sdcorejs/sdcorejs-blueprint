// Trang chủ one page: sơ đồ thư mục của framework. Bấm một thư mục → vai trò, chủ đề cần đọc và code mẫu.
// Chữ trên sơ đồ tóm tắt Markdown (site/content/map/<stack>.json, check:sync kiểm ref và dấu).
import { codeBlock } from './code.js';
import { announce, esc, reducedMotion } from './util.js';

const FOLDER = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M1.5 3.5a1 1 0 0 1 1-1h3.2l1.6 1.6h6.2a1 1 0 0 1 1 1v7.4a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" fill="currentColor"/></svg>';
const FILE = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3.5 1.5h5.8l3.2 3.2v9.8h-9z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.2 1.6v3.2h3.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

/** Chữ có `code`: escape rồi đổi `x` thành <code>x</code> (dùng bên trong link nên không render link lồng nhau). */
const codeText = text => esc(text).replace(/`([^`]+)`/gu, '<code>$1</code>');

export function versionsFor(data, stack) {
  if (stack === 'nestjs') return { NestJS: data.versions.nest, '@sdcorejs/nestjs': data.versions.nestCore, PostgreSQL: data.versions.postgres, TypeScript: data.versions.nestTypescript };
  if (stack === 'react') return { React: data.versions.react, 'Next.js': data.versions.next, TypeScript: data.versions.reactTypescript };
  return { Angular: data.versions.angular, TypeScript: data.versions.typescript, Core: data.versions.core };
}

/** File code của node: dùng lại file của một trang nếu trùng block, ngược lại lấy trong files của sơ đồ. */
export function nodeFile(data, stack, node) {
  return node.file.page ? data.pages[node.file.page].files[node.file.key] : data.maps[stack].files[node.file.key];
}
const codeOwner = (stack, node) => node.file.page ?? 'map-' + stack;

function layerTag(map, key) {
  const layer = map.layers.find(item => item.key === key);
  return layer ? `<span class="layer-tag" data-layer="${esc(layer.key)}">${esc(layer.tag)}</span>` : '';
}

function topic(page) {
  const meta = [page.no, page.minutes ? `${page.minutes} phút đọc` : null].filter(Boolean).join(' · ');
  return `<li><a class="topic-card" href="#/${esc(page.id)}" data-page="${esc(page.id)}">
    <span class="topic-meta">${esc(meta)}</span>
    <span class="topic-title">${esc(page.title)}</span>
    <span class="topic-desc">${codeText(page.desc)}</span>
  </a></li>`;
}

function nodeDetail(data, stack, node) {
  const map = data.maps[stack];
  const file = nodeFile(data, stack, node);
  return `<p class="map-detail-path">${layerTag(map, node.layer)}<code>${esc(node.fullPath)}</code></p>
    <h2 class="map-detail-title" id="map-detail-title">${esc(node.title)}</h2>
    <p class="map-detail-text">${node.textHtml}</p>
    <p class="source-link">Nguồn: <a href="${esc(node.source.href)}">${esc(node.source.file)}${node.source.heading ? ` · ${esc(node.source.heading)}` : ''}</a></p>
    <h3 class="section-label map-detail-label">Đọc tiếp · ${node.pages.length} chủ đề</h3>
    <ul class="map-topics">${node.pages.map(id => topic(data.pages[id])).join('')}</ul>
    <h3 class="section-label map-detail-label">Code mẫu</h3>
    ${codeBlock(codeOwner(stack, node), file, { range: node.range, copyRange: Boolean(node.range) })}`;
}

function jobDetail(data, job) {
  return `<p class="map-detail-path"><span class="layer-tag" data-layer="job">Công việc</span></p>
    <h2 class="map-detail-title" id="map-detail-title">${esc(job.title)}</h2>
    <p class="map-detail-text">${job.textHtml}</p>
    <h3 class="section-label map-detail-label">Đọc theo thứ tự · ${job.pages.length} chủ đề</h3>
    <ol class="map-topics">${job.pages.map(id => topic(data.pages[id])).join('')}</ol>`;
}

export function renderHome(data, stack) {
  const home = data.homes[stack];
  const map = data.maps[stack];
  const source = info => `<a href="${esc(info.href)}">${esc(info.file)}${info.heading ? ` · ${esc(info.heading)}` : ''}</a>`;
  return `<div class="map-home" data-stack="${esc(stack)}">
    <header class="map-intro">
      <p class="eyebrow">${esc(home.eyebrow).toUpperCase()}</p>
      <h1 id="page-title" tabindex="-1">${esc(home.title)}</h1>
      <p class="lead">${home.leadHtml}</p>
      <ol class="map-layers" aria-label="Ba tầng của cây thư mục">${map.layers.map(layer => `<li><span class="layer-tag" data-layer="${esc(layer.key)}">${esc(layer.tag)}</span><span>${esc(layer.text)}</span></li>`).join('')}</ol>
      <p class="source-link">Ba tầng theo ${source(map.layersSource)}</p>
    </header>
    <div class="map-jobs" role="group" aria-labelledby="map-jobs-label">
      <span class="map-jobs-label" id="map-jobs-label">Bạn đang cần:</span>
      ${home.jobs.map((job, index) => `<button type="button" class="map-job" data-job="${index}" aria-pressed="false" aria-controls="map-detail">${esc(job.title)}</button>`).join('')}
    </div>
    <div class="map-grid">
      <section class="card map-tree" aria-labelledby="map-tree-title">
        <h2 class="section-label map-tree-title" id="map-tree-title">Cây thư mục · bấm để xem chi tiết</h2>
        <ul class="map-nodes">${map.nodes.map(node => `<li><button type="button" class="map-node${node.isFile ? ' is-file' : ''}" data-node="${esc(node.id)}" aria-controls="map-detail" style="--depth:${node.depth}">
          <span class="map-icon" aria-hidden="true">${node.isFile ? FILE : FOLDER}</span>
          <span class="map-path">${esc(node.path)}</span>
          ${layerTag(map, node.layer)}
          <span class="map-note">${esc(node.note)}</span>
        </button></li>`).join('')}</ul>
        ${map.common.length ? `<div class="map-common">
          <h2 class="section-label">Áp dụng cho mọi thư mục</h2>
          <ul>${map.common.map(id => `<li><a href="#/${esc(id)}" data-page="${esc(id)}"><span class="no">${esc(data.pages[id].no)}</span>${esc(data.pages[id].title)}</a></li>`).join('')}</ul>
        </div>` : ''}
      </section>
      <section class="card map-detail" id="map-detail" aria-labelledby="map-detail-title"></section>
    </div>
    <div class="home-two">
      <section class="card" aria-labelledby="rules-title">
        <h2 id="rules-title">Quy tắc chung</h2>
        <ul class="home-rules">${home.rules.items.map(item => `<li>${item}</li>`).join('')}</ul>
        <p class="source-link" style="margin-top:10px">Nguyên văn từ ${source(home.rules.source)}</p>
      </section>
      <section class="card home-verify" aria-labelledby="verify-title">
        <h2 id="verify-title">Kiểm chứng</h2>
        ${home.verification.paragraphs.map(text => `<p>${text}</p>`).join('')}
        <p class="version-chips">${Object.entries(versionsFor(data, stack)).map(([name, value]) => `<code>${esc(name)} ${esc(value)}</code>`).join('')}</p>
        <p class="source-link" style="margin-top:10px">Phiên bản đọc từ <code>validation/</code>. <a href="#/${esc(home.checks)}">Xem kiểm chứng →</a></p>
      </section>
    </div>
  </div>`;
}

/**
 * @param {HTMLElement} root  main
 * @param {object} options { from: id trang vừa đọc — chọn lại thư mục chứa trang đó }
 */
export function mountHome(root, data, stack, { from = null } = {}) {
  const map = data.maps[stack];
  const home = data.homes[stack];
  const view = root.querySelector('.map-home');
  const detail = view.querySelector('#map-detail');
  const nodeButtons = [...view.querySelectorAll('[data-node]')];
  const jobButtons = [...view.querySelectorAll('[data-job]')];
  const narrow = () => window.matchMedia('(max-width: 959px)').matches;

  function show(html, { reveal }) {
    detail.innerHTML = html;
    detail.scrollTop = 0;
    // Màn hẹp: panel nằm dưới cây, cuộn tới để người đọc thấy ngay kết quả bấm.
    if (reveal && narrow()) detail.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  function selectNode(id, { reveal = false } = {}) {
    const node = map.nodes.find(item => item.id === id) ?? map.nodes.find(item => item.id === map.start);
    for (const button of nodeButtons) {
      if (button.dataset.node === node.id) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    for (const button of jobButtons) button.setAttribute('aria-pressed', 'false');
    show(nodeDetail(data, stack, node), { reveal });
    if (reveal) announce(`${node.fullPath}: ${node.title}`);
  }

  function selectJob(index, { reveal = false } = {}) {
    const job = home.jobs[index];
    for (const button of nodeButtons) button.removeAttribute('aria-current');
    for (const button of jobButtons) button.setAttribute('aria-pressed', String(Number(button.dataset.job) === index));
    show(jobDetail(data, job), { reveal });
    announce(`Công việc: ${job.title}, ${job.pages.length} chủ đề`);
  }

  view.addEventListener('click', event => {
    const node = event.target.closest('[data-node]');
    if (node) return selectNode(node.dataset.node, { reveal: true });
    const job = event.target.closest('[data-job]');
    if (job) selectJob(Number(job.dataset.job), { reveal: true });
  });
  // ↑ ↓ Home End di chuyển giữa các thư mục; Enter/Space bấm như nút thường.
  view.querySelector('.map-nodes').addEventListener('keydown', event => {
    const index = nodeButtons.indexOf(event.target.closest('[data-node]'));
    if (index < 0) return;
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: nodeButtons.length - 1 }[event.key];
    if (target === undefined || !nodeButtons[target]) return;
    event.preventDefault();
    nodeButtons[target].focus();
  });

  const place = from ? data.pages[from]?.place : null;
  const back = place?.stack === stack && place.node ? place.node : null;
  selectNode(back ?? map.start);
  return null;
}
