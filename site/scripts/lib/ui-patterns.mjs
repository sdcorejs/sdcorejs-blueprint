// The site and check:sync read the same sources. The registry contains references, never rule text.
import { sectionListItems, findHeading } from './markdown.mjs';
import { hash, resolveAnchor } from './model.mjs';

function check(value, message) {
  if (!value) throw new Error(message);
}

const entries = (object, fn) =>
  Object.fromEntries(
    Object.entries(object).map(([key, value]) => {
      check(/^[a-z][a-z0-9-]*$/u.test(key), 'ID không hợp lệ ' + key);
      return [key, fn(value, key)];
    }),
  );

function body(doc, slug) {
  const heading = findHeading(doc, slug);
  check(heading, `${doc.file} thiếu #${slug}`);
  return doc.lines.slice(heading.line, heading.end - 1);
}

// Simple tables with a unique ID in the first column. Reject malformed rows instead of
// silently dropping a rule or a test scenario from the mobile view.
function table(doc, slug, headers) {
  const ref = doc.file + '#' + slug;
  const [header, divider, ...rows] = body(doc, slug)
    .filter((line) => line.startsWith('|'))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  check(
    header?.join('|') === headers &&
      divider?.length === header.length &&
      divider.every((cell) => /^-{3,}$/u.test(cell)) &&
      rows.length,
    ref + ' cần bảng ' + headers,
  );
  const seen = new Set();
  for (const row of rows) {
    check(row.length === header.length && row.every(Boolean), ref + ' thiếu ô tại ' + row[0]);
    check(/^[a-z][a-z0-9-]*$/u.test(row[0]) && !seen.has(row[0]), ref + ' mã không hợp lệ hoặc trùng ' + row[0]);
    seen.add(row[0]);
  }
  return rows;
}

const components = (doc, slug) => Object.fromEntries(table(doc, slug, 'Vai trò|Component'));

export function readPatterns(docs, registry, highlight = null) {
  const sources = {};
  function source(ref) {
    const { doc, heading, error } = resolveAnchor(docs, ref);
    check(doc?.file.startsWith('ui-patterns/') && heading?.level === 1, ref + ' ' + (error ?? 'cần heading cấp 1'));
    sources[doc.file] = doc.text;
    const note = body(doc, heading.slug).join('\n').trim().split('\n\n')[0];
    return { doc, info: { file: doc.file, title: heading.text, note } };
  }

  function example(doc, block) {
    check(block?.marker?.kind === 'example' && block.code.trim(), doc.file + ' cần block example');
    const lines = highlight ? highlight(block.code, block.lang) : [];
    return { path: block.marker.path, lang: block.lang, code: block.code, lines };
  }

  const home = source(registry.home).info;
  const frameworks = entries(registry.frameworks, ({ source: ref, runtime }, id) => {
    const { doc, info } = source(ref);
    const roles = components(doc, doc.headings[0].slug);
    check(roles.link && doc.blocks.length <= 1, doc.file + ' cần vai trò link và tối đa một ví dụ');
    check(
      !runtime || (Object.hasOwn(registry.frameworks, runtime) && !registry.frameworks[runtime].runtime),
      ref + ' sai runtime ' + runtime,
    );
    return { ...info, runtime: runtime || id, roles, link: doc.blocks.length ? example(doc, doc.blocks[0]) : null };
  });
  const libraryIds = new Set();
  const systems = entries(registry.systems, ({ source: ref, libraries }) => {
    const { doc, info } = source(ref);
    const adapters = entries(libraries, (slug, runtime) => {
      check(frameworks[runtime]?.runtime === runtime, doc.file + ' sai runtime ' + runtime);
      const lines = body(doc, slug);
      const match = lines.find((line) => line.trim())?.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/u);
      check(match && !libraryIds.has(slug), doc.file + ' thiếu link gói hoặc trùng ID thư viện ' + slug);
      libraryIds.add(slug);
      return {
        id: slug,
        title: findHeading(doc, slug).text,
        pkg: match[1],
        url: match[2],
        roles: components(doc, slug),
      };
    });
    return { ...info, libraries: adapters };
  });

  const patterns = entries(registry.patterns, ({ source: ref, examples }) => {
    const { doc, info } = source(ref);
    const rules = table(doc, 'quy-tắc-chuyển-đổi', 'Mã|Thành phần|Desktop|Mobile|Điều cần giữ|Cách kiểm tra');
    const slots = table(doc, 'vai-trò-giao-diện', 'Mã|Desktop|Mobile');
    const states = sectionListItems(doc, 'trạng-thái');
    const layouts = sectionListItems(doc, 'chọn-giao-diện');
    const params = table(doc, 'tham-số-của-màn', 'Mã|Tham số|Giá trị').map(([id, label, value]) => ({ id, label, value }));
    const needs = table(doc, 'yêu-cầu-của-vai-trò', 'Mã|Yêu cầu').map(([role, text]) => ({ role, text }));
    check(
      states?.length && layouts?.length && slots.length === rules.length,
      ref + ' thiếu trạng thái, cách chọn giao diện hoặc sai số dòng Vai trò giao diện',
    );
    const rows = rules.map(([id, label, desktop, mobile, invariant, trial]) => {
      const slot = slots.find((row) => row[0] === id);
      check(slot, ref + ' thiếu vai trò cho ' + id);
      return {
        id,
        label,
        desktop,
        mobile,
        invariant,
        trial,
        roles: slot.slice(1).map((cell) => cell.split(/\s*\+\s*/u)),
      };
    });
    const samples = entries(examples, (exampleRef, key) => {
      check(libraryIds.has(key), exampleRef + ' chưa khai báo thư viện ' + key);
      const { doc, info } = source(exampleRef);
      check(doc.blocks.length === 2, doc.file + ' cần hai ví dụ');
      const sampleFor = (slug) =>
        example(
          doc,
          doc.blocks.find((block) => block.heading === slug),
        );
      return { ...info, desktop: sampleFor('desktop'), mobile: sampleFor('mobile') };
    });
    for (const fw of Object.values(frameworks))
      for (const system of Object.values(systems)) {
        const lib = system.libraries[fw.runtime];
        if (!lib || !samples[lib.id]) continue;
        for (const row of rows)
          for (const role of row.roles.flat()) {
            check(
              Object.hasOwn(fw.roles, role) !== Object.hasOwn(lib.roles, role),
              `${doc.file} / ${row.id} cần đúng một nguồn cho vai trò ${role} (${fw.title}, ${lib.title})`,
            );
          }
      }
    for (const { role } of needs)
      check(
        rows.some((row) => row.roles.flat().includes(role)),
        ref + ' yêu cầu cho vai trò chưa dùng ' + role,
      );
    return { ...info, rows, states, layouts, params, needs, samples };
  });
  const locks = Object.fromEntries(Object.entries(sources).map(([file, text]) => [file, hash(text)]));
  return { catalog: { home, frameworks, systems, patterns, sources }, locks };
}
