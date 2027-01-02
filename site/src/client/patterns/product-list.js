import { esc as e, fold } from '../util.js';
import { icon, button, op } from './ui.js';

// Dữ liệu mẫu chỉ sống trong phiên xem thử của pattern.
const field = (key, value, label, placeholder = '', type = 'text') =>
  `<input type="${type}" data-field="${key}" aria-label="${label}" placeholder="${placeholder}" value="${e(value)}" autocomplete="off">`;
const options = [
  ['both', 'So sánh'],
  ['desk', 'Desktop'],
  ['mob', 'Mobile'],
];
const picker = (setting, value) =>
  `<div class="u-picker" role="group" aria-label="Chế độ hiển thị">${options.map(([k, t]) => button(setting + ':' + k, icon(k) + t, '', '', `aria-pressed="${value === k}"`)).join('')}</div>`;
export function fresh() {
  const names = [
    'Bàn phím cơ K87',
    'Chuột không dây M2',
    'Tai nghe Bluetooth H3',
    'Màn hình 27 inch QHD',
    'Webcam Full HD C20',
    'Bàn phím không dây K1',
    'Chuột công thái học M5',
    'Tai nghe chống ồn H5',
    'Màn hình 24 inch IPS',
    'Bàn phím cơ K68',
    'Chuột có dây M1',
    'Tai nghe USB H2',
    'Màn hình cong UltraWide 34 inch WQHD 165 Hz có hub USB-C và giá đỡ xoay màu đen',
    'Màn hình cong UltraWide 34 inch WQHD 165 Hz có hub USB-C và giá đỡ xoay màu trắng',
  ];
  const items = names.map((name, i) => ({
    id: i + 1,
    name,
    code: 'SP-' + String(i + 1).padStart(3, '0'),
    status: [2, 6, 9].includes(i) ? 'inactive' : 'active',
    ver: i === 0 ? 3 : 1,
    icon: ['keyboard', 'mouse', 'audio', 'desk', 'camera'][i % 5],
  }));
  return {
    items,
    page: 0,
    q: '',
    status: 'all',
    sort: 'code',
    desc: false,
    view: 'list',
    sheet: '',
    // Lựa chọn nhiều giữ theo ID để không phụ thuộc trang hoặc giao diện.
    selected: [],
    picking: false,
    from: '',
    id: 1,
    demo: 'normal',
    note: '',
    errors: {},
  };
}
const statusName = (s) => ({ active: 'Đang hoạt động', inactive: 'Ngừng hoạt động', all: 'Tất cả trạng thái' })[s];
const badge = (s) => `<span class="u-badge ${s}">${statusName(s)}</span>`;
const current = (s) => s.items.find((x) => x.id === s.id);
const canEdit = (s) => s.demo !== 'read';
const toolbar = (s, m) =>
  s.view === 'list'
    ? m
      ? 'Sản phẩm'
      : 'Danh sách sản phẩm'
    : s.view === 'form'
      ? s.draft.id
        ? 'Cập nhật sản phẩm'
        : 'Tạo sản phẩm'
      : 'Chi tiết sản phẩm';
const back = (act = 'back') => button(act, icon('back', 19), 'flat square', 'Quay lại');
const ACT = { create: ['plus', 'Tạo mới'], save: ['save', 'Lưu'], edit: ['edit', 'Cập nhật'] };
const primary = (a, label) => button(a, icon(ACT[a][0], 16) + (label || ACT[a][1]), 'solid');
function dock(m, buttons) {
  return buttons ? `<div class="u-dock ${m ? 'hand' : ''}">${buttons}</div>` : '';
}
function head(title, leading = '', end = '', sub = '') {
  return `<header class="u-head">${leading}<span class="u-title"><strong>${e(title)}</strong>${sub}</span><div>${end}</div></header>`;
}
const PAGE_SIZE = 5;
const findItem = (x, q) => fold(x.code + ' ' + x.name).includes(fold(q.trim()));
export function results(s, status = s.status) {
  if (s.demo === 'empty') return [];
  const items = s.items.filter((x) => (status === 'all' || x.status === status) && findItem(x, s.q));
  return items.sort(
    (a, b) => (s.desc ? -1 : 1) * a[s.sort].localeCompare(b[s.sort], 'vi', { numeric: true }) || a.id - b.id,
  );
}
const lastPage = (s) => Math.max(0, Math.ceil(results(s).length / PAGE_SIZE) - 1);
const pageOf = (s) => Math.min(s.page, lastPage(s));
// Only a real change leaves the current page. New criteria also drop a selection that may no longer be visible.
function setQuery(s, next) {
  if (Object.keys(next).every((key) => s[key] === next[key])) return;
  if ('q' in next || 'status' in next) s.selected = [];
  Object.assign(s, next);
  s.page = 0;
}
export function total(s) {
  if (s.demo === 'loading') return 'Đang tải sản phẩm';
  if (s.demo === 'error') return 'Không tải được sản phẩm';
  if (s.demo === 'empty') return 'Chưa có sản phẩm';
  return results(s).length + (s.q.trim() || s.status !== 'all' ? ' kết quả' : ' sản phẩm');
}
const sorts = [
  ['code', false, 'Mã A→Z'],
  ['code', true, 'Mã Z→A'],
  ['name', false, 'Tên A→Z'],
  ['name', true, 'Tên Z→A'],
  ['status', false, 'Đang hoạt động trước'],
  ['status', true, 'Ngừng hoạt động trước'],
];
const sortName = (s) => sorts.find(([key, desc]) => key === s.sort && desc === s.desc)[2];
const isPicking = (s) => canEdit(s) && (s.picking || s.selected.length > 0);
const active = (s) => s.items.filter((x) => s.selected.includes(x.id) && x.status === 'active');
const fields = [
  ['code', 'Mã sản phẩm'],
  ['name', 'Tên sản phẩm'],
  ['status', 'Trạng thái'],
];
const statusSelect = (key, v, all = true) =>
  `<select data-field="${key}" aria-label="Trạng thái">${(all ? ['all', 'active', 'inactive'] : ['active', 'inactive']).map((k) => op(k, statusName(k), v)).join('')}</select>`;
function toolRow(s, m) {
  const filtered = s.status !== 'all';
  return `<div class="u-tools"><label class="u-textbox">${icon('search', 17)}${field('q', s.q, 'Tìm sản phẩm', m ? 'Tìm mã, tên' : 'Tìm theo mã hoặc tên sản phẩm', 'search')}</label>
 ${m ? button('filters', icon('filter') + 'Bộ lọc' + (filtered ? ' (1)' : ''), filtered ? 'tinted' : '', '', 'aria-haspopup="dialog"') : statusSelect('status', s.status)}
 </div>`;
}
function criteria(s) {
  const sorted = sortName(s),
    status = statusName(s.status);
  return `<div class="u-chips">${button('sorts', icon('sort', 15) + sorted, 'u-chip', 'Sắp xếp, đang dùng ' + sorted, 'aria-haspopup="dialog"')}${s.status === 'all' ? '' : button('unfilter', status + icon('close', 14), 'u-chip tinted', 'Bỏ lọc ' + status)}</div>`;
}
function blank(s) {
  const create = canEdit(s) ? primary('create') : '';
  const [glyph, title, text, action] = {
    error: ['alert', 'Không tải được sản phẩm', 'Thử lại với cùng truy vấn.', button('retry', 'Thử lại')],
    empty: ['box', 'Chưa có sản phẩm', create && 'Tạo sản phẩm đầu tiên để bắt đầu.', create],
  }[s.demo] || [
    'search',
    'Không có sản phẩm phù hợp',
    'Không sản phẩm nào khớp từ khóa và bộ lọc.',
    button('clear', 'Xóa từ khóa và bộ lọc'),
  ];
  return `<div class="u-empty">${icon(glyph, 30)}<strong>${title}</strong><span>${text}</span>${action}</div>`;
}
function progress(s) {
  if (s.demo === 'refresh')
    return `<div class="u-banner" role="status">${icon('refresh', 16)}<span>Đang cập nhật…</span></div>`;
  if (s.demo === 'pagefail')
    return `<div class="u-banner bad" role="alert">${icon('alert', 16)}<span>Chưa tải được trang sau.</span>${button('retrypage', 'Thử lại')}</div>`;
  return '';
}
const ROUTE = '#/ui-patterns/product-list';
const itemLink = (x, inner, css) => `<a href="${ROUTE}" data-do="open:${x.id}" class="${css}">${inner}</a>`;
const tick = (action, checked, label = '') =>
  `<input type="checkbox" data-do="${action}" ${checked ? 'checked' : ''} ${label ? `aria-label="${e(label)}"` : ''}>`;
const toggleName = (x) => (x.status === 'active' ? 'Ngừng hoạt động' : 'Kích hoạt lại');
const toggleIcon = (x) => (x.status === 'active' ? 'pause' : 'play');
function card(s, x) {
  const text = `<strong>${e(x.name)}</strong><span>${e(x.code)}</span>${badge(x.status)}`;
  const checked = s.selected.includes(x.id);
  if (isPicking(s))
    return `<li class="u-card ${checked ? 'on' : ''}"><label class="u-item">${tick('pick:' + x.id, checked)}${text}</label></li>`;
  const more = canEdit(s)
    ? button('more:' + x.id, icon('more', 20), 'square flat', `Thao tác với ${x.name}, ${x.code}`, 'aria-haspopup="dialog"')
    : '';
  return `<li class="u-card">${itemLink(x, text + (more ? '' : icon('next', 17)), 'u-item')}${more}</li>`;
}
function tableRow(s, x) {
  const edit = canEdit(s),
    checked = s.selected.includes(x.id);
  return `<tr class="${checked ? 'on' : ''}">${edit ? `<td>${tick('pick:' + x.id, checked, `Chọn ${x.name}, ${x.code}`)}</td>` : ''}<td>${itemLink(x, e(x.code), 'u-btn u-link')}</td><td>${e(x.name)}</td><td>${badge(x.status)}</td>${edit ? `<td class="u-acts">${button('duplicate:' + x.id, icon('copy', 16), 'square flat', `Nhân bản ${x.name}, ${x.code}`)}${button('toggle:' + x.id, icon(toggleIcon(x), 16), 'square flat', `${toggleName(x)} ${x.name}, ${x.code}`)}</td>` : ''}</tr>`;
}
const bulkAction = (s) => {
  const count = active(s).length;
  return button('bulk', 'Ngừng hoạt động' + (count ? ` (${count})` : ''), 'danger', '', count ? '' : 'disabled');
};
function pager(s, rows, count) {
  const pg = pageOf(s),
    last = lastPage(s);
  if (!last) return '';
  return `<div class="u-pager"><span>${pg * PAGE_SIZE + 1}–${pg * PAGE_SIZE + rows.length} / ${count} sản phẩm</span>${button('prev', icon('prev', 15), 'square', 'Trang trước', pg === 0 ? 'disabled' : '')}<b>${pg + 1} / ${last + 1}</b>${button('next', icon('next', 15), 'square', 'Trang sau', pg >= last ? 'disabled' : '')}</div>`;
}
function pageContent(s, m) {
  if (s.demo === 'loading')
    return `<div class="u-skel" role="status">Đang tải sản phẩm…${'<div></div>'.repeat(4)}</div>`;
  const found = results(s);
  const top = m && s.demo !== 'empty' ? criteria(s) : '';
  if (s.demo === 'error' || !found.length) return top + blank(s);
  const pg = pageOf(s);
  const rows = found.slice(pg * PAGE_SIZE, (pg + 1) * PAGE_SIZE);
  const foot = pager(s, rows, found.length);
  if (m) return `${top}${progress(s)}<ul class="u-cards">${rows.map((x) => card(s, x)).join('')}</ul>${foot}`;
  const edit = canEdit(s);
  const thead = fields
    .map(
      ([k, title]) =>
        `<th scope="col" class="u-c-${k}" aria-sort="${s.sort !== k ? 'none' : s.desc ? 'descending' : 'ascending'}">${button('sort:' + k, title + icon(s.sort !== k ? 'sort' : s.desc ? 'down' : 'up', 14), 'flat')}</th>`,
    )
    .join('');
  const whole = rows.every((x) => s.selected.includes(x.id));
  const bulk = s.selected.length
    ? `<div class="u-bulk"><strong>Đã chọn ${s.selected.length}</strong>${bulkAction(s)}${button('unpick', 'Bỏ chọn', 'flat')}</div>`
    : '';
  return `${progress(s)}${bulk}<table class="u-table" aria-label="Danh sách sản phẩm"><thead><tr>${edit ? `<th scope="col" class="u-c-pick">${tick('pickpage', whole, 'Chọn cả trang')}</th>` : ''}${thead}${edit ? '<th scope="col" class="u-c-acts">Thao tác</th>' : ''}</tr></thead><tbody>${rows.map((x) => tableRow(s, x)).join('')}</tbody></table>${foot}`;
}
function list(s, m) {
  const edit = canEdit(s) && s.demo !== 'empty';
  const count = `<small data-total tabindex="-1">${total(s)}</small>`;
  const tools = s.demo === 'empty' ? '' : toolRow(s, m);
  const content = `<div class="u-scroll u-results">${pageContent(s, m)}</div>`;
  if (m && isPicking(s))
    return `${head('Đã chọn ' + s.selected.length, '', button('unpick', 'Thoát'), count)}${tools}${content}${dock(true, bulkAction(s))}`;
  const pick = m && edit && results(s).length ? button('picking', 'Chọn', 'flat') : '';
  return `${head(toolbar(s, m), '', edit ? pick + primary('create') : '', count)}${tools}${content}`;
}
const applyName = (s) => `Áp dụng · ${results(s, s.temp.status).length} kết quả`;
const sheet = (title, body, foot, end = '') =>
  `<section class="u-sheet" role="dialog" aria-label="${e(title)}">${head(title, '', end)}<div class="u-scroll">${body}</div>${dock(true, foot)}</section>`;
const sheets = {
  filters: (s) =>
    sheet(
      'Bộ lọc',
      `<label>Trạng thái${statusSelect('tempstatus', s.temp.status)}</label>`,
      button('dismiss', 'Hủy') + button('apply', applyName(s), 'solid'),
      button('wipe', 'Xóa lựa chọn', 'flat', '', s.temp.status === 'all' ? 'disabled' : ''),
    ),
  sorts: (s) =>
    sheet(
      'Sắp xếp',
      `<div class="u-options">${sorts
        .map(([key, desc, title]) => {
          const on = key === s.sort && desc === s.desc;
          return button(`sortby:${key}-${desc ? 'desc' : 'asc'}`, title + (on ? icon('check', 16) : ''), on ? 'tinted' : '', '', `aria-pressed="${on}"`);
        })
        .join('')}</div>`,
      button('dismiss', 'Đóng'),
    ),
  more: (s) => {
    const x = s.items.find((item) => item.id === s.target);
    return sheet(
      x.name,
      `<div class="u-options">${button('duplicate:' + x.id, icon('copy', 17) + 'Nhân bản')}${button('toggle:' + x.id, icon(toggleIcon(x), 17) + toggleName(x), x.status === 'active' ? 'danger' : '')}</div>`,
      button('dismiss', 'Đóng'),
    );
  },
};
const alertSheet = (m, title, text, foot) =>
  `<section class="u-sheet alert" role="alertdialog" aria-label="${e(title)}"><div class="u-scroll"><h4>${e(title)}</h4><p>${text}</p></div>${dock(m, foot)}</section>`;
function detail(s, m) {
  const item = current(s);
  const edit = canEdit(s) ? primary('edit') : '';
  return `${head('Chi tiết sản phẩm', back(), m ? '' : edit)}
 <div class="u-scroll u-detail">
 <div class="u-id"><span class="u-box">${icon(item.icon, 28)}</span><div><strong>${e(item.name)}</strong>${badge(item.status)}</div></div>
 <section class="u-section"><h4>Thông tin chung</h4><dl>
 ${[
   ['Mã sản phẩm', e(item.code)],
   ['Tên sản phẩm', e(item.name)],
   ['Trạng thái', statusName(item.status)],
   ['Phiên bản', item.ver],
 ]
   .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
   .join('')}
 </dl></section></div>${m ? dock(m, edit) : ''}`;
}
function form(s, m) {
  const d = s.draft;
  const formField = (k, t) =>
    `<label><span>${t} <b>*</b></span>${field(k, d[k], t, 'Nhập ' + t.toLowerCase())}${s.errors[k] ? `<small role="alert">${s.errors[k]}</small>` : ''}</label>`;
  return `${head(toolbar(s, m), back(), m ? '' : primary('save'))}
 <div class="u-scroll u-detail"><section class="u-section"><h4>Thông tin chung</h4>
 <div class="u-inputs">${formField('code', 'Mã sản phẩm')}${formField('name', 'Tên sản phẩm')}<label>Trạng thái${statusSelect('fstatus', d.status, false)}</label></div></section>
 <p class="u-required"><b>*</b> Trường bắt buộc</p></div>${m ? dock(m, primary('save')) : ''}`;
}
const alerts = {
  dirty: (s, m) =>
    alertSheet(
      m,
      'Bỏ thay đổi?',
      'Bạn còn nội dung chưa lưu.',
      button('discard', 'Bỏ thay đổi', 'danger') + button('dismiss', 'Tiếp tục sửa', 'solid'),
    ),
  confirm: (s, m) => {
    const { ids, status } = s.change;
    const verb = status === 'active' ? 'Kích hoạt lại' : 'Ngừng hoạt động';
    const what = ids.length === 1 ? s.items.find((x) => x.id === ids[0]).name : ids.length + ' sản phẩm';
    return alertSheet(
      m,
      `${verb} ${what}?`,
      'Có thể đổi lại trạng thái sau.',
      button('dismiss', 'Hủy') + button('confirm', verb, 'solid'),
    );
  },
};
export function surface(s, dev) {
  const m = dev === 'mob';
  let base = s.view === 'list' ? list(s, m) : s.view === 'form' ? form(s, m) : detail(s, m);
  // Alerts belong to the task, so both frames show them. Bottom sheets exist only on mobile.
  const over = alerts[s.sheet]?.(s, m) || (m && sheets[s.sheet]?.(s));
  if (over) base = `<section inert class="u-layer">${base}</section>${over}`;
  return `<div class="u-glass ${dev}" data-dev="${dev}">${base}${s.note ? `<div class="u-note" role="status">${icon('check')}${e(s.note)}</div>` : ''}</div>`;
}
const listOptions = [
  ['normal', 'Có dữ liệu'],
  ['loading', 'Đang tải'],
  ['refresh', 'Đang cập nhật'],
  ['empty', 'Chưa có dữ liệu'],
  ['error', 'Lỗi tải'],
  ['pagefail', 'Lỗi đổi trang'],
  ['read', 'Chỉ xem'],
];
export function devices(state, mode, expanded, topic, url) {
  const opts = listOptions;
  return `<div class="u-controls preview"><div class="u-demo">${picker('mode', mode)}<label><span>Trạng thái</span><select data-field="demo" aria-label="Trạng thái mô phỏng">${opts.map(([v, t]) => op(v, t, state.demo)).join('')}</select></label>${button('reset', icon('refresh', 16), 'square', 'Đặt lại mẫu')}</div><a href="${url}" class="u-jump">${icon('list')}${topic.rows.length} quy tắc chuyển đổi ${icon('down', 14)}</a></div>
 <div class="u-stage u-mode-${mode}">${['desk', 'mob']
   .filter((id) => mode === 'both' || mode === id)
   .map(
     (id) =>
       `<div class="u-scene ${id}"><h3>${icon(id, 17)}${id === 'desk' ? 'Desktop' : 'Mobile'}${id === 'mob' ? '<span>Đề xuất</span>' : ''}${button('expand:' + id, expanded ? icon('close', 17) + 'Đóng' : icon('expand', 15) + 'Phóng to', 'flat u-expand', expanded ? 'Đóng chế độ phóng to' : 'Phóng to ' + (id === 'mob' ? 'Mobile' : 'Desktop'))}</h3><div class="u-viewport">${surface(state, id)}</div></div>`,
   )
   .join('')}</div>
 <p class="u-hint">${icon('both', 16)}${mode === 'both' ? 'Thao tác trên một màn để xem màn kia cập nhật theo.' : 'Đổi giao diện để tiếp tục với cùng dữ liệu.'} Mọi thay đổi chỉ tồn tại trong bản xem thử.</p>`;
}
function openForm(s, initial) {
  s.before = s.view;
  s.initial = initial;
  s.draft = { ...s.initial };
  s.view = 'form';
  s.errors = {};
}
function save(s) {
  if (!canEdit(s)) return;
  const d = { ...s.draft, name: s.draft.name.trim(), code: s.draft.code.trim() };
  s.errors = {};
  if (!d.name) s.errors.name = 'Vui lòng nhập tên sản phẩm.';
  if (!d.code) s.errors.code = 'Vui lòng nhập mã sản phẩm.';
  else if (s.items.some((x) => x.id !== d.id && fold(x.code) === fold(d.code)))
    s.errors.code = 'Mã sản phẩm đã tồn tại.';
  if (s.errors.code || s.errors.name) return s.errors.code ? 'code' : 'name';
  if (!d.id) {
    d.id = s.items.length + 1;
    d.icon = 'box';
    d.ver = 1;
    s.items.push(d);
    s.id = d.id;
  } else {
    d.ver++;
    Object.assign(current(s), d);
  }
  s.view = 'detail';
  s.note = 'Đã lưu trong bản thử';
  s.demo = 'normal';
}

// Refresh what depends on the query and keep the search box, so typing and its caret are not interrupted.
function refresh(box, s) {
  const base = box.querySelector('.u-tools')?.parentElement;
  if (!base) return;
  const next = document.createElement('div');
  next.innerHTML = list(s, box.classList.contains('mob'));
  for (const part of ['.u-head', '.u-results', '.u-dock']) {
    const fresh = next.querySelector(':scope > ' + part);
    if (fresh) base.querySelector(':scope > ' + part)?.replaceWith(fresh);
  }
  const apply = box.querySelector('[data-do=apply]');
  if (apply) apply.textContent = applyName(s);
}

// The desktop table and mobile cards read the same committed query. Only the
// mobile filter sheet edits a temporary selection.
export function changeField(root, state, el) {
  const key = el.dataset.field,
    v = el.value;
  if (!key) return false;
  if (key === 'q' || key === 'name' || key === 'code') {
    if (key === 'q') {
      setQuery(state, { q: v });
      for (const box of root.querySelectorAll('.u-stage .u-glass')) refresh(box, state);
    } else state.draft[key] = v;
    for (const input of root.querySelectorAll(`[data-field="${key}"]`)) {
      if (input !== el) input.value = v;
      if (v.trim()) input.closest('label')?.querySelector('small')?.remove();
    }
    return false;
  }
  if (key === 'demo') {
    state.view = 'list';
    state.sheet = '';
    state.note = '';
    state.selected = [];
    state.picking = false;
    state.demo = v;
  } else if (key === 'fstatus') state.draft.status = v;
  else if (key === 'status') {
    setQuery(state, { status: v });
    if (state.temp) state.temp.status = v;
  } else if (key === 'tempstatus') state.temp.status = v;
  return true;
}

const TOTAL = '[data-total]';
const FIRST = '.u-results [data-do^="open"]';
function open(s, sheet, from, focus) {
  // A sheet opened from another sheet returns to the control behind both.
  if (!s.sheet) s.from = from;
  s.sheet = sheet;
  return focus;
}

// Returns the control to focus. The shell falls back to the total when that control is gone.
export function productAction(s, key, arg) {
  s.note = '';
  let focus;
  const id = Number(arg);
  const self = `[data-do="${key}${arg ? ':' + arg : ''}"]`;
  switch (key) {
    case 'reset':
      Object.assign(s, fresh());
      break;
    case 'retry':
      s.demo = 'normal';
      focus = '[data-field=q]';
      break;
    case 'retrypage':
      s.demo = 'normal';
      s.page = Math.min(pageOf(s) + 1, lastPage(s));
      focus = FIRST;
      break;
    case 'clear':
      setQuery(s, { q: '', status: 'all' });
      s.sheet = '';
      s.demo = 'normal';
      focus = '[data-field=q]';
      break;
    case 'unfilter':
      setQuery(s, { status: 'all' });
      focus = '[data-do=filters]';
      break;
    case 'open':
      s.id = id;
      s.view = 'detail';
      s.sheet = '';
      focus = '[data-do=back]';
      break;
    case 'sort':
      setQuery(s, { sort: arg, desc: s.sort === arg && !s.desc });
      break;
    case 'sortby': {
      const [sort, way] = arg.split('-');
      setQuery(s, { sort, desc: way === 'desc' });
      s.sheet = '';
      focus = '[data-do=sorts]';
      break;
    }
    case 'next':
    case 'prev':
      s.page = Math.max(0, Math.min(pageOf(s) + (key === 'next' ? 1 : -1), lastPage(s)));
      focus = FIRST + ',.u-results [data-do^="pick:"]';
      break;
    case 'filters':
      s.temp = { status: s.status };
      focus = open(s, 'filters', self, '[data-field=tempstatus]');
      break;
    case 'sorts':
      focus = open(s, 'sorts', self, '.u-options [aria-pressed=true]');
      break;
    case 'more':
      s.target = id;
      focus = open(s, 'more', self, '.u-options button');
      break;
    case 'wipe':
      s.temp.status = 'all';
      focus = '[data-field=tempstatus]';
      break;
    case 'apply':
      setQuery(s, s.temp);
      s.sheet = '';
      focus = '[data-do=filters]';
      break;
    case 'dismiss':
      focus = s.sheet === 'dirty' ? '[data-field=name]' : s.from;
      s.sheet = '';
      break;
    case 'picking':
      s.picking = true;
      focus = '.u-results [data-do^="pick:"]';
      break;
    case 'unpick':
      s.picking = false;
      s.selected = [];
      focus = '[data-do=picking],[data-do=pickpage]';
      break;
    case 'pick':
      // Clearing the last item must not leave the mode. Only Thoát does.
      s.picking = true;
      s.selected = s.selected.includes(id) ? s.selected.filter((x) => x !== id) : [...s.selected, id];
      break;
    case 'pickpage': {
      const pg = pageOf(s);
      const ids = results(s)
        .slice(pg * PAGE_SIZE, (pg + 1) * PAGE_SIZE)
        .map((x) => x.id);
      const rest = s.selected.filter((x) => !ids.includes(x));
      s.selected = ids.every((x) => s.selected.includes(x)) ? rest : [...rest, ...ids];
      break;
    }
    case 'toggle':
    case 'bulk': {
      if (!canEdit(s)) break;
      const item = s.items.find((x) => x.id === id);
      s.change = item
        ? { ids: [id], status: item.status === 'active' ? 'inactive' : 'active' }
        : { ids: active(s).map((x) => x.id), status: 'inactive' };
      focus = open(s, 'confirm', self, '.alert [data-do=dismiss]');
      break;
    }
    case 'confirm': {
      if (!canEdit(s)) break;
      const { ids, status } = s.change;
      for (const x of s.items)
        if (ids.includes(x.id)) {
          x.status = status;
          x.ver++;
        }
      s.note = `Đã ${status === 'active' ? 'kích hoạt lại' : 'ngừng hoạt động'} ${ids.length} sản phẩm`;
      focus = s.from === '[data-do="bulk"]' ? TOTAL : s.from;
      s.selected = [];
      s.picking = false;
      s.sheet = '';
      s.page = pageOf(s);
      break;
    }
    case 'back':
      if (s.view === 'form') {
        if (['code', 'name', 'status'].some((x) => s.draft[x] !== s.initial[x])) {
          s.sheet = 'dirty';
          focus = '[data-do=dismiss]';
        } else {
          s.view = s.before;
          focus = s.from;
        }
      } else {
        s.view = 'list';
        s.page = pageOf(s);
        focus = `[data-do="open:${s.id}"],[data-do="pick:${s.id}"]`;
      }
      break;
    case 'discard':
      s.sheet = '';
      s.view = s.before;
      s.draft = { ...s.initial };
      focus = s.from;
      break;
    case 'edit':
    case 'create':
    case 'duplicate':
      if (canEdit(s)) {
        const source = key === 'duplicate' && s.items.find((x) => x.id === id);
        if (!s.sheet) s.from = self;
        openForm(
          s,
          key === 'edit' ? { ...current(s) } : { code: '', name: source ? source.name : '', status: source ? source.status : 'active' },
        );
        s.sheet = '';
        focus = key === 'edit' ? '[data-field=name]' : '[data-field=code]';
      }
      break;
    case 'save': {
      const k = save(s);
      focus = k ? `[data-field="${k}"]` : '[data-do=edit]';
      break;
    }
  }
  return focus;
}

export function prepareTrial(s, rule) {
  if (rule === 'record') s.q = 'ultrawide';
  if (rule === 'page') s.page = 1;
  if (rule === 'filter') {
    s.q = 'chuot';
    productAction(s, 'filters');
  }
  if (rule === 'summary') Object.assign(s, { status: 'inactive', sort: 'name' });
  if (rule === 'sort') Object.assign(s, { sort: 'name', desc: true });
  if (rule === 'create') s.demo = 'read';
  if (rule === 'action') s.selected = [1, 2];
}
export function highlightTrial(root, id) {
  const selector = {
    record: '.u-table,.u-card',
    open: '[data-do="open:3"]',
    filter: '.u-tools,.u-sheet select',
    summary: '[data-do="unfilter"],[data-do="filters"],[data-total],.u-tools select',
    sort: '.u-table th[aria-sort],[data-do="sorts"]',
    create: '[data-do="create"]',
    action: '.u-bulk,.u-dock',
    page: '.u-pager',
  }[id];
  if (selector) root.querySelectorAll('.u-stage :is(' + selector + ')').forEach((x) => x.classList.add('u-target'));
}
