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
function head(title, leading = '', end = '', extra = '') {
  return `<header class="u-head">${leading}<strong>${e(title)}</strong>${extra}<div>${end}</div></header>`;
}
const findItem = (x, q) => fold(x.code + ' ' + x.name).includes(fold(q.trim()));
function results(s) {
  const items = s.items.filter((x) => (s.status === 'all' || x.status === s.status) && findItem(x, s.q));
  return items.sort((a, b) => (s.desc ? -1 : 1) * a[s.sort].localeCompare(b[s.sort], 'vi', { numeric: true }));
}
const fields = [
  ['code', 'Mã sản phẩm'],
  ['name', 'Tên sản phẩm'],
  ['status', 'Trạng thái'],
];
const statusSelect = (key, v, all = true) =>
  `<select data-field="${key}" aria-label="Trạng thái">${(all ? ['all', 'active', 'inactive'] : ['active', 'inactive']).map((k) => op(k, statusName(k), v)).join('')}</select>`;
function toolRow(s, m) {
  const n = Number(s.status !== 'all') + Number(s.sort !== 'code' || s.desc);
  return `<div class="u-tools"><label class="u-textbox">${icon('search', 17)}${field('q', s.q, 'Tìm sản phẩm', m ? 'Tìm mã, tên' : 'Tìm theo mã hoặc tên sản phẩm', 'search')}</label>
 ${m ? button('filters', icon('filter') + 'Bộ lọc' + (n ? ' (' + n + ')' : ''), n ? 'tinted' : '') : statusSelect('status', s.status)}
 </div>`;
}
function pageContent(s, m) {
  const list = results(s),
    which = s.demo;
  const max = Math.max(1, Math.ceil(list.length / 5)),
    pg = Math.min(s.page, max - 1);
  const rows = list.slice(pg * 5, pg * 5 + 5);
  const empty = which === 'empty' || !list.length;
  if (which === 'loading')
    return `<div class="u-skel" role="status">Đang tải sản phẩm…${'<div></div>'.repeat(4)}</div>`;
  if (which === 'error' || empty)
    return `<div class="u-empty">${icon(which === 'error' ? 'alert' : 'search', 30)}<strong>${which === 'error' ? 'Không tải được sản phẩm' : 'Không tìm thấy sản phẩm'}</strong><span>${which === 'error' ? 'Thử lại với bộ lọc hiện tại.' : 'Thử từ khóa khác hoặc xóa bộ lọc.'}</span>${which === 'error' ? button('retry', 'Thử lại') : button('clear', 'Xóa bộ lọc')}</div>`;
  const pager = `<div class="u-pager"><span>${pg * 5 + 1}–${pg * 5 + rows.length} / ${list.length} sản phẩm</span>${button('prev', icon('prev', 15), 'square', 'Trang trước', pg === 0 ? 'disabled' : '')}<b>${pg + 1} / ${max}</b>${button('next', icon('next', 15), 'square', 'Trang sau', pg + 1 >= max ? 'disabled' : '')}</div>`;
  if (m)
    return `<div class="u-cards">${rows.map((x) => `<button type="button" data-do="open:${x.id}" class="u-item"><strong>${e(x.name)}</strong><span>${e(x.code)}</span>${badge(x.status)}${icon('next', 17)}</button>`).join('')}</div>${pager}`;
  const thead = fields
    .map(
      ([k, title]) =>
        `<th scope="col" aria-sort="${s.sort !== k ? 'none' : s.desc ? 'descending' : 'ascending'}">${button('sort:' + k, title + icon(s.sort !== k ? 'sort' : s.desc ? 'down' : 'up', 14), 'flat')}</th>`,
    )
    .join('');
  return `<table class="u-table"><thead><tr>${thead}</tr></thead><tbody>${rows.map((x) => `<tr><td>${button('open:' + x.id, e(x.code), 'u-link')}</td><td>${e(x.name)}</td><td>${badge(x.status)}</td></tr>`).join('')}</tbody></table>${pager}`;
}
function list(s, m) {
  const make = canEdit(s) ? primary('create') : '';
  return `${head(toolbar(s, m), '', m ? '' : make)}${toolRow(s, m)}<div class="u-scroll u-results">${pageContent(s, m)}</div>${m ? dock(true, make) : ''}`;
}
function filters(s) {
  const f = s.temp || s;
  return `<section class="u-sheet" role="dialog" aria-label="Lọc và sắp xếp">
 ${head('Lọc và sắp xếp', '', button('dismiss', icon('close'), 'square flat', 'Đóng bộ lọc'))}
 <div class="u-scroll"><label>Trạng thái${statusSelect('tempstatus', f.status)}</label>
 <label>Sắp xếp theo<select data-field="tempsort">${fields.map(([k, t]) => op(k, t, f.sort)).join('')}</select></label>
 <div class="u-choose">${button('asc', 'Tăng dần', !f.desc ? 'tinted' : '', '', `aria-pressed="${!f.desc}"`)}${button('desc', 'Giảm dần', f.desc ? 'tinted' : '', '', `aria-pressed="${f.desc}"`)}</div></div>
 ${dock(true, button('dismiss', 'Hủy') + button('apply', 'Áp dụng', 'solid'))}</section>`;
}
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
function confirmExit(m) {
  return `<section class="u-sheet dirty" role="alertdialog" aria-label="Bỏ thay đổi?"><div class="u-scroll"><h4>Bỏ thay đổi?</h4><p>Bạn còn nội dung chưa lưu.</p></div>${dock(m, button('discard', 'Bỏ thay đổi', 'danger') + button('dismiss', 'Tiếp tục sửa', 'solid'))}</section>`;
}
export function surface(s, dev) {
  const m = dev === 'mob';
  let base = s.view === 'list' ? list(s, m) : s.view === 'form' ? form(s, m) : detail(s, m);
  if (s.sheet === 'dirty' || (m && s.sheet === 'filters'))
    base = `<section inert class="u-layer">${base}</section>${s.sheet === 'dirty' ? confirmExit(m) : filters(s)}`;
  return `<div class="u-glass ${dev}" data-dev="${dev}">${base}${s.note ? `<div class="u-note" role="status">${icon('check')}${e(s.note)}</div>` : ''}</div>`;
}
const listOptions = [
  ['normal', 'Có dữ liệu'],
  ['loading', 'Đang tải'],
  ['empty', 'Trống'],
  ['error', 'Lỗi tải'],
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
const temp = (s) => ({ status: s.status, sort: s.sort, desc: s.desc });
function openForm(s, isNew) {
  s.before = s.view;
  s.initial = isNew ? { code: '', name: '', status: 'active' } : { ...current(s) };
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

// The desktop table and mobile cards read the same committed query. Only the
// mobile filter sheet edits a temporary selection.
export function changeField(root, state, el) {
  const key = el.dataset.field,
    v = el.value;
  if (!key) return false;
  if (key === 'q' || key === 'name' || key === 'code') {
    if (key === 'q') {
      state.q = v;
      state.page = 0;
      for (const box of root.querySelectorAll('.u-stage .u-glass')) {
        const results = box.querySelector('.u-results');
        results.innerHTML = pageContent(state, box.classList.contains('mob'));
        results.scrollTop = 0;
      }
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
    state.demo = v;
  } else if (key === 'fstatus') state.draft.status = v;
  else if (key === 'status') {
    state.status = v;
    state.page = 0;
  } else if (key.startsWith('temp')) state.temp[key.slice(4)] = v;
  return true;
}

export function productAction(s, key, arg) {
  s.note = '';
  let focus;
  switch (key) {
    case 'reset':
      Object.assign(s, fresh());
      break;
    case 'retry':
      s.demo = 'normal';
      focus = '[data-field=q]';
      break;
    case 'clear':
      s.q = '';
      s.status = 'all';
      s.sheet = '';
      s.page = 0;
      s.demo = 'normal';
      focus = '[data-field=q]';
      break;
    case 'open':
      s.id = Number(arg);
      s.view = 'detail';
      s.sheet = '';
      focus = '[data-do=back]';
      break;
    case 'sort':
      s.desc = s.sort === arg ? !s.desc : false;
      s.sort = arg;
      s.page = 0;
      break;
    case 'next':
    case 'prev':
      s.page += key === 'next' ? 1 : -1;
      focus = '.u-results [data-do^="open"]';
      break;
    case 'filters':
      s.temp = temp(s);
      s.sheet = 'filters';
      focus = '[data-field=tempstatus]';
      break;
    case 'asc':
    case 'desc':
      s.temp.desc = key === 'desc';
      break;
    case 'apply':
      Object.assign(s, s.temp);
      s.page = 0;
      s.sheet = '';
      focus = '[data-do=filters]';
      break;
    case 'dismiss':
      focus = s.sheet === 'dirty' ? '[data-field=name]' : '[data-do=filters]';
      s.sheet = '';
      break;
    case 'back':
      if (s.view === 'form') {
        if (['code', 'name', 'status'].some((x) => s.draft[x] !== s.initial[x])) {
          s.sheet = 'dirty';
          focus = '[data-do=dismiss]';
        } else {
          s.view = s.before;
          focus = s.before === 'list' ? '[data-do=create]' : '[data-do=edit]';
        }
      } else {
        s.view = 'list';
        focus = `[data-do="open:${s.id}"]`;
      }
      break;
    case 'discard':
      s.sheet = '';
      s.view = s.before;
      s.draft = { ...s.initial };
      focus = s.before === 'list' ? '[data-do=create]' : '[data-do=edit]';
      break;
    case 'edit':
    case 'create':
      if (canEdit(s)) {
        openForm(s, key === 'create');
        s.sheet = '';
        focus = key === 'create' ? '[data-field=code]' : '[data-field=name]';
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
  if (rule === 'page') s.page = 1;
  if (rule === 'filter') {
    s.q = 'chuột';
    productAction(s, 'filters');
  }
  if (rule === 'sort') {
    s.sort = 'name';
    s.desc = true;
  }
  if (rule === 'create') s.demo = 'read';
}
export function highlightTrial(root, id) {
  const selector = {
    record: '.u-table,.u-item:first-child',
    open: '[data-do="open:3"]',
    filter: '.u-tools,.u-sheet select',
    sort: '.u-table th,.u-tools [data-do="filters"],.u-choose',
    create: '[data-do="create"]',
    page: '.u-pager',
  }[id];
  if (selector) root.querySelectorAll('.u-stage :is(' + selector + ')').forEach((x) => x.classList.add('u-target'));
}
