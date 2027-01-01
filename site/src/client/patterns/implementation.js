import { esc } from '../util.js';
import { icon, button, logo } from './ui.js';
import { surface } from './product-list.js';

function choices(key, entries, selected, label) {
  return `<div class="v-choice" role="group" aria-label="${label}"><strong>${label}</strong><div>
 ${Object.entries(entries)
   .map(([id, item]) =>
     button(key + ':' + id, logo(id) + esc(item.title), 'v-choice-btn', '', `aria-pressed="${id === selected}"`),
   )
   .join('')}
 </div></div>`;
}

function devicePicker(device) {
  return `<div class="u-picker v-device" role="group" aria-label="Thiết bị">${[
    ['desktop', 'desk', 'Desktop'],
    ['mobile', 'mob', 'Mobile'],
  ]
    .map(([key, glyph, title]) =>
      button('device:' + key, icon(glyph, 16) + title, '', '', `aria-pressed="${device === key}"`),
    )
    .join('')}</div>`;
}

export function selection(catalog, pattern, choice) {
  const framework = catalog.frameworks[choice.framework];
  const system = catalog.systems[choice.system];
  const lib = system.libraries[framework.runtime];
  const sample = lib && pattern.samples[lib.id];
  const snippet = choice.showLink && framework.link ? framework.link : sample?.[choice.device];
  return { framework, system, lib, sample, snippet };
}

function editor(choice, framework, snippet) {
  const tabs = framework.link
    ? `<div class="v-code-tabs" role="group" aria-label="Phần mã">
 ${button('file:view', 'Giao diện', '', '', `aria-pressed="${!choice.showLink}"`)}
 ${button('file:link', 'Liên kết · ' + esc(framework.title), '', '', `aria-pressed="${choice.showLink}"`)}</div>`
    : '';
  return `<section class="v-editor ${choice.wrap ? 'wrapped' : ''}" aria-label="Đoạn mã minh họa">
 ${tabs}
 <div class="v-filename"><strong>${icon('code', 16)}${esc(snippet.path.split('/').pop())}</strong>
 <div>${button('wrap', icon('align', 16), '', 'Ngắt dòng', `aria-pressed="${choice.wrap}"`)}${button('copycode', icon('copy', 16) + 'Sao chép', '', 'Sao chép mã')}</div></div>
 <pre tabindex="0" aria-label="Mã nguồn ${esc(snippet.lang)}"><code>${snippet.lines.map((line, i) => `<span class="v-line"><i aria-hidden="true">${i + 1}</i><span>${line}</span></span>`).join('')}</code></pre>
 <footer><span>${esc(snippet.lang.toUpperCase())} · Minh họa</span><span>${snippet.lines.length} dòng</span></footer></section>`;
}

function mapping(pattern, framework, lib) {
  const roles = { ...lib.roles, ...framework.roles };
  return `<section class="v-table"><h2>Component theo thiết bị</h2>
 <table><thead><tr><th scope="col">Thành phần</th><th scope="col">${icon('desk', 16)} Desktop</th><th scope="col">${icon('mob', 16)} Mobile</th></tr></thead><tbody>
 ${pattern.rows.map((row) => `<tr><th scope="row">${esc(row.label)}</th>${row.roles.map((slot) => `<td><code>${esc(slot.map((role) => roles[role]).join(' + '))}</code></td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
}

function unavailable(catalog, pattern, framework, system) {
  const alternatives = Object.entries(catalog.systems).filter(
    ([, entry]) => pattern.samples[entry.libraries[framework.runtime]?.id],
  );
  const compatible = Object.entries(catalog.frameworks).filter(
    ([, entry]) => pattern.samples[system.libraries[entry.runtime]?.id],
  );
  return `<div class="v-missing">${icon('code', 30)}<h2>Chưa có mẫu ${esc(system.title)} cho ${esc(framework.title)}</h2>
 <p>${esc(pattern.title)} · Các lựa chọn đã có ví dụ</p><div>
 ${alternatives.map(([id, ds]) => button('system:' + id, logo(id) + esc(ds.title))).join('')}
 ${compatible.map(([id, fw]) => button('framework:' + id, logo(id) + esc(fw.title), 'tinted')).join('')}
 </div></div>`;
}

export function implementation(catalog, pattern, session, rulesUrl) {
  const { choice, state } = session;
  const { framework, system, lib, sample, snippet } = selection(catalog, pattern, choice);
  const controls = `<div class="v-choices">
 ${choices('framework', catalog.frameworks, choice.framework, 'Framework')}
 ${choices('system', catalog.systems, choice.system, 'Design system')}</div>`;
  if (!sample) return controls + unavailable(catalog, pattern, framework, system);
  const device = choice.device === 'desktop' ? 'desk' : 'mob';
  return (
    controls +
    `<div class="v-live">
 <div class="v-tool"><div class="v-kit">${logo(choice.system, 20)}<strong>${esc(lib.title)}</strong><code>${esc(lib.pkg)}</code><span class="u-draft">Minh họa</span></div>
 <div class="v-devicebar">${devicePicker(choice.device)}${button('reset', icon('refresh', 15), 'square', 'Đặt lại mẫu')}</div></div>
 <div class="v-workbench"><section class="v-preview" aria-label="Minh họa giao diện">
 <div class="u-stage v-stage u-mode-${device} look-${choice.system}"><div class="u-scene ${device}"><div class="u-viewport">${surface(state, device)}</div></div></div></section>
 ${editor(choice, framework, snippet)}</div>
 <p class="v-hint">${icon('alert', 16)}<span>Giao diện mô phỏng. Mã minh họa phần hiển thị và mở sản phẩm, chưa chạy trên thư viện thật.</span></p>
 <div class="v-lower">${mapping(pattern, framework, lib)}
 <aside class="v-notes"><h2>Hướng dẫn triển khai</h2><p>${esc(framework.note)}</p><p>${esc(sample.note)}</p>
 <a href="${rulesUrl}">${icon('rules')}Quy tắc desktop và mobile ${icon('right', 14)}</a>
 <a href="${esc(lib.url)}" target="_blank" rel="noopener noreferrer">${icon('external')}Tài liệu ${esc(lib.title)}</a>
 ${button('source:' + sample.file, icon('md') + 'Xem Markdown của ví dụ', 'flat')}</aside>
 </div></div>`
  );
}
