import { esc, copyText } from '../util.js';
import { icon, button, op } from './ui.js';

// Keep the directory list in the same order as the registered Markdown sources.
function sourceTree(files) {
  const groups = new Map();
  for (const file of files) {
    const folder = file.slice(0, file.lastIndexOf('/'));
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(file);
  }
  return [...groups]
    .map(
      ([dir, paths]) => `<section>
    <h3>${icon('folder', 16)}${esc(dir.replace(/^ui-patterns\//u, ''))}/</h3>
    ${paths
      .map(
        (path) => `<button type="button" data-source="${esc(path)}">
      ${icon('md', 15)}${esc(path.split('/').pop())}</button>`,
      )
      .join('')}
  </section>`,
    )
    .join('');
}

// Show the files included in this build even when the branch has not been published.
export function openSources(catalog, initial) {
  const dialog = document.createElement('dialog');
  dialog.className = 'u-md';
  dialog.setAttribute('aria-labelledby', 'u-source-title');
  const files = [
    ...new Set([
      catalog.home.file,
      ...Object.values(catalog.patterns).map((pattern) => pattern.file),
      ...Object.keys(catalog.sources),
    ]),
  ];
  dialog.innerHTML = `<header><div><h2 id="u-source-title">${icon('md', 19)}Nguồn Markdown</h2>
 <p aria-live="polite"></p>
 <select aria-label="Chọn file Markdown">${files.map((file) => op(file, file, initial)).join('')}</select></div>
 ${button('close', icon('close', 20), 'square flat', 'Đóng')}</header>
 <div class="u-files"><nav aria-label="Thư mục UI Patterns">${sourceTree(files)}</nav>
 <pre tabindex="0"></pre></div><footer>${button('copy', icon('copy') + 'Sao chép')}<a class="u-btn solid" download>${icon('download')}Tải .md</a></footer>`;
  const selector = dialog.querySelector('select');
  const download = dialog.querySelector('a');
  const copy = dialog.querySelector('[data-do=copy]');
  const code = dialog.querySelector('pre');
  const init = copy.innerHTML;
  function update() {
    if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
    code.textContent = catalog.sources[selector.value];
    code.scrollTop = 0;
    dialog.querySelector('header p').textContent = selector.value;
    for (const entry of dialog.querySelectorAll('[data-source]')) {
      if (entry.dataset.source === selector.value) entry.setAttribute('aria-current', 'page');
      else entry.removeAttribute('aria-current');
    }
    copy.innerHTML = init;
    download.download = selector.value.split('/').pop();
    download.href = URL.createObjectURL(new Blob([code.textContent], { type: 'text/markdown;charset=utf-8' }));
  }
  selector.onchange = update;
  dialog.querySelector('[data-do=close]').onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
    const entry = event.target.closest('[data-source]');
    if (entry) {
      selector.value = entry.dataset.source;
      update();
    }
  };
  copy.onclick = async () => {
    try {
      await copyText(code.textContent);
      copy.textContent = 'Đã sao chép';
    } catch {
      copy.textContent = 'Hãy chọn mã để chép';
    }
  };
  dialog.onclose = () => {
    URL.revokeObjectURL(download.href);
    dialog.remove();
  };
  document.body.append(dialog);
  update();
  dialog.showModal();
  return dialog;
}

const bullets = (items) => `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
const facts = (items) =>
  `<dl class="u-facts">${items.map(([name, text]) => `<div><dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>`;

export function rules(pattern, base, implementationUrl, active) {
  return `<section class="u-rules"><div><h2>Quy tắc chuyển đổi</h2><a class="u-guide" href="${base}">${icon('eye')}Xem thử</a></div>
 <p>${esc(pattern.note)}</p>
 <div class="u-matrix"><div class="u-cols u-colhead"><span>Thành phần</span><span>${icon('desk', 16)}Desktop</span><span>${icon('mob', 16)}Mobile</span><span>${icon('check', 16)}Điều cần giữ</span></div>
 ${pattern.rows
   .map(
     (row) => `<details data-rule="${row.id}" ${active === row.id ? 'open' : ''}>
 <summary class="u-cols"><strong>${icon('next', 15)}${esc(row.label)}</strong><span data-label="Desktop">${esc(row.desktop)}</span><span data-label="Mobile">${esc(row.mobile)}</span><span data-label="Điều cần giữ">${esc(row.invariant)}</span></summary>
 <div class="u-inspect"><span><b>Cách kiểm tra</b> · ${esc(row.trial)}</span>
 <a class="u-btn tinted" href="${base}/try/${row.id}">Thử trên mẫu ${icon('right', 15)}</a></div></details>`,
   )
   .join('')}</div>
 <h3>Chọn giao diện</h3>${bullets(pattern.layouts)}
 <h3>Trạng thái</h3>${bullets(pattern.states)}
 <h3>Tham số của màn</h3>${facts(pattern.params.map((item) => [item.label, item.value]))}
 <h3>Yêu cầu của vai trò</h3>${facts(pattern.needs.map((item) => [item.role, item.text]))}
 <footer><a class="u-guide" href="${implementationUrl}">${icon('code')}Implementation</a>
 ${button('source:' + pattern.file, icon('md') + esc(pattern.file.split('/').pop()))}</footer></section>`;
}

export function trialInfo(row, base) {
  return `<div class="u-trial"><div class="u-testing"><div><strong>${esc(row.label)}</strong><span>${esc(row.invariant)}</span></div><a class="u-btn square flat" aria-label="Đóng hướng dẫn" href="${base}">${icon('close')}</a></div>
 <div class="u-compare-text"><p>${icon('desk', 16)}<span>${esc(row.desktop)}</span></p><p>${icon('mob', 16)}<span>${esc(row.mobile)}</span></p></div>
 <p><b>Thử ngay</b> · ${esc(row.trial)}</p></div>`;
}
