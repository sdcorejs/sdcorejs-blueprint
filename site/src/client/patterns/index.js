import { esc, fold, announce, copyText } from '../util.js';
import { icon, button } from './ui.js';
import { fresh, devices, changeField, productAction, prepareTrial, highlightTrial, total } from './product-list.js';
import { selection, implementation } from './implementation.js';
import { rules, trialInfo, openSources } from './sources.js';

const small = () => matchMedia('(max-width:799px)').matches;
const deviceFor = () => (small() ? 'mobile' : 'desktop');

export function patternRoute(hash, catalog) {
  const match =
    /^#\/ui-patterns(?:\/([a-z0-9-]+)(?:\/(rules|try|implementation)(?:\/([a-z0-9-]+)(?:\/([a-z0-9-]+)\/(desktop|mobile))?)?)?)?\/?$/u.exec(
      hash,
    );
  if (!match) return null;
  const [, id = Object.keys(catalog.patterns)[0], section = 'preview', key, system, device] = match;
  if (!Object.hasOwn(catalog.patterns, id)) return null;
  if (section === 'implementation') {
    if (key && (!Object.hasOwn(catalog.frameworks, key) || !Object.hasOwn(catalog.systems, system))) return null;
    return { id, section, choice: key ? { framework: key, system, device } : null };
  }
  if (system) return null;
  const row = catalog.patterns[id].rows.find((row) => row.id === key);
  if ((key || section === 'try') && !row) return null;
  return { id, section: section === 'try' ? 'preview' : section, row };
}

export function patternSearch(catalog) {
  return Object.entries(catalog.patterns).flatMap(([id, pattern]) => {
    const path = 'ui-patterns/' + id;
    const entry = (suffix, title, where, terms = '') => ({
      id: path + suffix,
      no: 'UI',
      title,
      where,
      text: fold([title, where, terms].join(' ')),
    });
    const hits = [entry('', pattern.title, 'UI Patterns', pattern.note)];
    for (const row of pattern.rows)
      hits.push(
        entry(
          '/rules/' + row.id,
          row.label,
          'Quy tắc · ' + pattern.title,
          [row.desktop, row.mobile, row.invariant].join(' '),
        ),
      );
    for (const [fw, framework] of Object.entries(catalog.frameworks)) {
      for (const [ds, system] of Object.entries(catalog.systems)) {
        const lib = system.libraries[framework.runtime];
        if (!lib || !pattern.samples[lib.id]) continue;
        for (const device of ['desktop', 'mobile']) {
          hits.push(
            entry(
              `/implementation/${fw}/${ds}/${device}`,
              framework.title + ' · ' + lib.title,
              'Implementation · ' + (device === 'mobile' ? 'Mobile' : 'Desktop'),
              [system.title, lib.pkg, pattern.title].join(' '),
            ),
          );
        }
      }
    }
    return hits;
  });
}

const tabs = [
  ['preview', 'eye', 'Xem thử'],
  ['rules', 'rules', 'Quy tắc'],
  ['implementation', 'code', 'Implementation'],
];
// Keep the active task across subpages. Deep links only encode the view, never the user's inputs.
let current;
export function mountPatterns(main, catalog, route) {
  const { id, section, row } = route;
  const pattern = catalog.patterns[id];
  if (current?.id !== id) {
    current = {
      id,
      mode: null,
      state: fresh(),
      choice: {
        framework: Object.keys(catalog.frameworks)[0],
        system: Object.keys(catalog.systems)[0],
        device: deviceFor(),
        wrap: true,
      },
    };
  }
  const trial = section === 'preview' && row;
  // Trials can reset, filter or change permissions without replacing a pending draft.
  const session = trial ? { ...current, state: fresh(), mode: null } : current;
  const { choice, state } = session;
  if (route.choice) Object.assign(choice, route.choice, { showLink: false });
  if (state.sheet !== 'dirty') state.sheet = '';
  if (trial) prepareTrial(state, row.id);
  const base = '#/ui-patterns/' + id;
  const implUrl = () => `${base}/implementation/${choice.framework}/${choice.system}/${choice.device}`;
  const urls = { preview: base, rules: base + '/rules', implementation: implUrl() };
  if (section === 'implementation' && !route.choice) history.replaceState(null, '', implUrl());
  const title = pattern.title;
  document.title = title + ' · ' + tabs.find((t) => t[0] === section)[2] + ' · UI Patterns · SDCoreJS Blueprint';
  main.innerHTML = `<div class="u-app"><div class="u-intro sample">
 <div><span class="u-bread">UI Patterns <span>/</span> Bản đề xuất</span><h1 id="page-title" tabindex="-1">${esc(title)}</h1></div>
 <div class="u-links">${button('source', icon('md') + 'Nguồn Markdown', 'source', 'Nguồn Markdown')}</div></div>
 <nav class="v-tabbar" aria-label="Nội dung pattern">${tabs.map(([key, glyph, label]) => `<a href="${urls[key]}" data-part="${key}" ${key === section ? 'aria-current="page"' : ''}>${icon(glyph, 18)}${label}${key === 'rules' ? `<span>${pattern.rows.length}</span>` : ''}</a>`).join('')}</nav>
 ${trial ? trialInfo(row, base) : ''}<div id="u-session"></div></div>`;
  const root = main.firstElementChild;
  const panel = root.querySelector('#u-session');
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  let dialog,
    expanded = '',
    timer,
    speech;
  const query = () => [state.view, state.demo, state.q.trim(), state.status].join('|');
  let spoken = query();
  // Two frames show the same total, so a single shared live region reads it once typing settles.
  function speakTotal() {
    if (spoken === query()) return;
    spoken = query();
    clearTimeout(speech);
    if (state.view === 'list') speech = setTimeout(() => announce(total(state)), 400);
  }

  function expand(view) {
    expanded = view;
    panel.classList.toggle('u-expanded', !!expanded);
    document.body.classList.toggle('u-is-expanded', !!expanded);
    for (const node of document.querySelectorAll('.topbar,.skip-link,.u-intro,.v-tabbar,.u-trial'))
      node.inert = !!expanded;
  }
  function render(target, origin) {
    const oldScroll = panel.querySelector('.v-editor pre')?.scrollTop;
    if (section === 'rules') panel.innerHTML = rules(pattern, base, implUrl(), row?.id);
    else if (section === 'implementation') panel.innerHTML = implementation(catalog, pattern, session, urls.rules);
    else {
      panel.innerHTML = devices(
        state,
        expanded || session.mode || (small() ? 'mob' : 'both'),
        expanded,
        pattern,
        urls.rules,
      );
      if (trial) highlightTrial(panel, row.id);
    }
    root.querySelector('[data-part=implementation]').href = implUrl();
    if (oldScroll) panel.querySelector('.v-editor pre')?.scrollTo(0, oldScroll);
    speakTotal();
    if (!target) return;
    const frame = origin && panel.querySelector('.u-glass.' + origin);
    const el = frame?.querySelector(target) || panel.querySelector(target) || (frame || panel).querySelector('[data-total]');
    if (!el || el.disabled) return;
    const box = el.closest('.u-scroll');
    if (box) {
      const bounds = box.getBoundingClientRect(),
        focus = el.getBoundingClientRect();
      if (focus.bottom > bounds.bottom || focus.top < bounds.top) box.scrollTop += focus.top - bounds.top - 8;
    }
    el.focus({ preventScroll: true });
  }

  function run(action, el) {
    const [key, arg] = action.split(':');
    const origin = el.closest('[data-dev]')?.dataset.dev;
    let target = `[data-do="${action}"]`;
    if (key === 'source') {
      dialog = openSources(catalog, arg || pattern.file);
      return;
    }
    if (key === 'copycode') {
      const snippet = selection(catalog, pattern, choice).snippet;
      const initial = el.innerHTML;
      copyText(snippet.code)
        .then(() => {
          el.innerHTML = icon('check', 16) + 'Đã chép';
          announce('Đã sao chép mã');
        })
        .catch(() => {
          el.textContent = 'Chọn mã để chép';
        })
        .finally(() => setTimeout(() => (el.innerHTML = initial), 1400));
      return;
    }
    if (key === 'expand') expand(expanded ? '' : arg);
    else if (key === 'mode') {
      session.mode = arg;
      if (arg !== 'both') choice.device = arg === 'mob' ? 'mobile' : 'desktop';
    } else if (['framework', 'system', 'device'].includes(key)) {
      choice[key] = arg;
      choice.showLink = false;
      history.replaceState(null, '', implUrl());
      const { framework, lib, sample } = selection(catalog, pattern, choice);
      announce(framework.title + ' · ' + (sample ? lib.title : 'Chưa có mẫu') + ' · ' + choice.device);
    } else if (key === 'wrap') choice.wrap = !choice.wrap;
    else if (key === 'file') choice.showLink = arg === 'link';
    else {
      target = productAction(state, key, arg) || target;
      if (state.note) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          state.note = '';
          panel.querySelectorAll('.u-note').forEach((el) => el.remove());
        }, 1800);
      }
      render(target, origin);
      return;
    }
    panel.querySelector('.v-editor pre')?.scrollTo(0, 0);
    render(target);
  }

  root.addEventListener(
    'click',
    (event) => {
      const el = event.target.closest('[data-do]');
      if (!el || el.closest('[inert]')) return;
      event.preventDefault();
      run(el.dataset.do, el);
    },
    opts,
  );
  function edited(event) {
    const el = event.target;
    // Wait for the input method to finish the accented letter before searching.
    if (event.isComposing && el.dataset.field === 'q') return;
    if (changeField(panel, state, el))
      render(`[data-field="${el.dataset.field}"]`, el.closest('[data-dev]')?.dataset.dev);
    else {
      speakTotal();
      if (trial) highlightTrial(panel, row.id);
    }
  }
  root.addEventListener('input', edited, opts);
  root.addEventListener('compositionend', edited, opts);
  root.addEventListener(
    'keydown',
    (event) => {
      const el = event.target;
      if (event.key === 'Escape') {
        if (state.sheet && el.closest('.u-sheet')) run('dismiss', el);
        else if (expanded) run('expand:' + expanded, el);
      }
      if (event.key === 'Enter' && el.matches('input') && !event.isComposing && state.view === 'form')
        run('save', el);
    },
    opts,
  );
  render();
  if (section === 'rules' && row)
    requestAnimationFrame(() => panel.querySelector('details[open]')?.scrollIntoView({ block: 'center' }));
  return {
    destroy() {
      dialog?.close();
      expand('');
      clearTimeout(timer);
      clearTimeout(speech);
      state.note = '';
      controller.abort();
    },
  };
}
