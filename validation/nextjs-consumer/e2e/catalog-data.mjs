// Shared by the ephemeral build CMS and the browser test upstream.
export function catalog(locale, name = 'Cam', slug = 'cam') {
  const items = [{ slug: 'dau', name: locale === 'vi' ? 'Dâu' : 'Strawberry' }];
  if (slug) items.unshift({ slug, name: locale === 'vi' ? name : 'Orange' });
  return items;
}
