import { esc as e } from '../util.js';

const vectors = {
  folder: '<path d="M3 5h6l2 2h10v12H3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  desk: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-4 0h8"/>',
  mob: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18.5h2"/>',
  both: '<rect x="2" y="4" width="15" height="13" rx="2"/><path d="M9 17v3m-3 0h6"/><rect x="15" y="9" width="7" height="12" rx="1.3" fill="white"/>',
  up: '<path d="M5 12l7-7 7 7M12 5v14"/>',
  right: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  back: '<path d="M21 12H3l7-7M3 12l7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  sort: '<path d="M8 20V4L4 8m12-4v16l4-4"/>',
  md: '<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  filter: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v3.8"/>',
  edit: '<path d="M4 20l1-5L17 3l4 4L9 19zM14 6l4 4"/>',
  refresh: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 4V3H3v12h1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.2"/>',
  list: '<path d="M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h.4M9 9h.4M13 9h.4M17 9h.4M5 12h.4M9 12h.4M13 12h.4M17 12h.4M8 15h8"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  audio:
    '<path d="M3 16v-4a9 9 0 1 1 18 0v5"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>',
  camera: '<path d="M3 7h18v13H3zm5 0 2-4h4l2 4"/><circle cx="12" cy="13.5" r="4"/>',
  more: '<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="3"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5 3.5-5 3.5Z"/>',
  save: '<path d="M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8"/>',
};
const icon = (name, size = 17) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none">${vectors[name]}</svg>`;
const button = (action, inner, css = '', label = '', extra = '') =>
  `<button type="button" class="u-btn ${css}" data-do="${action}" ${label ? `aria-label="${e(label)}" title="${e(label)}"` : ''} ${extra}>${inner}</button>`;
const op = (v, label, selected) => `<option value="${e(v)}" ${selected === v ? 'selected' : ''}>${e(label)}</option>`;
Object.assign(vectors, {
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  external: '<path d="M14 3h7v7m-1-6-10 10m0-9H4v15h15v-6"/>',
  align: '<path d="M3 5h18M3 12h12M3 19h18m-2-9 2 2-2 2"/>',
  rules: '<path d="M9 6h12M9 12h12M9 18h12M3 5l1 1 2-2M3 11l1 1 2-2M3 17l1 1 2-2"/>',
});
const logos = {
  angular:
    '<path fill="#d8114e" d="m12 1 10 4-1.6 13.5L12 23l-8.4-4.5L2 5Z"/><path fill="#fff" d="M12 4 5.8 18h2.5l1.3-3h4.8l1.3 3h2.5ZM12 9l1.6 4h-3.2Z" fill-rule="evenodd"/>',
  react:
    '<g stroke="#0785b3" fill="none" stroke-width="1.45"><ellipse cx="12" cy="12" rx="11" ry="4.2"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(-60 12 12)"/></g><circle cx="12" cy="12" r="2" fill="#0785b3"/>',
  nextjs:
    '<circle cx="12" cy="12" r="11.4" fill="#16181e"/><path d="M7 17V7l11 14M16.5 6.8v8" stroke="#fff" stroke-width="1.6" fill="none"/>',
  'ant-design':
    '<path fill="none" stroke-width="3.1" stroke-linejoin="round" stroke="#0879e8" d="m17.4 7-5.4-5.2L2 12l10 10 5.4-5.3"/><path d="m18.5 8 3.8 4-3.8 4" fill="none" stroke="#e9415c" stroke-width="3.1"/><circle cx="12" cy="12" r="3" fill="#ef4760"/>',
  'shadcn-ui': '<path stroke="#191b20" stroke-width="2.3" stroke-linecap="round" d="M4 20 20 4m-8 16 8-8"/>',
  material:
    '<path fill="none" stroke="#6949c4" stroke-width="1.65" d="M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM5 5h14v14H5ZM5 5l7 14 7-14"/>',
};
const logo = (k, size = 18) =>
  !Object.hasOwn(logos, k)
    ? ''
    : `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${logos[k] || ''}</svg>`;

export { icon, button, op, logo };
