# Catalog công khai với SSG và ISR

## Trang tĩnh theo ngôn ngữ

Dựng `/vi/catalog` và `/en/catalog` khi build. Mỗi ngôn ngữ có canonical riêng và liên kết tới bản dịch. Đặt `SITE_ORIGIN` tuyệt đối từ lúc build. Mẫu giữ khung ứng dụng tiếng Việt, đặt ngôn ngữ riêng cho bài viết. Khi dịch cả ứng dụng, đưa root layout vào segment ngôn ngữ để đặt `html lang` tương ứng.

<!-- example: src/app/[locale]/catalog/page.tsx -->
```tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { catalogMetadata, language, publishedIndex } from '@/server/catalog';

type Props = { params: Promise<{ locale: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return [{ locale: 'vi' }, { locale: 'en' }]; }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!language(locale)) notFound();
  return catalogMetadata(locale, '', locale === 'vi' ? 'Danh mục trái cây' : 'Fruit catalog');
}

export default async function Catalog({ params }: Props) {
  const { locale } = await params;
  if (!language(locale)) notFound();
  const vi = locale === 'vi';
  const items = await publishedIndex(locale);
  return <article lang={locale}>
    <h1>{vi ? 'Danh mục trái cây' : 'Fruit catalog'}</h1>
    <ul>{items.map(item => <li key={item.slug}>
      <Link href={'/' + locale + '/catalog/' + item.slug}>{item.name}</Link>
    </li>)}</ul>
    <p><Link href={vi ? '/en/catalog' : '/vi/catalog'}>{vi ? 'English' : 'Tiếng Việt'}</Link></p>
  </article>;
}
```

## Dữ liệu công khai

`CATALOG_API_ORIGIN` chỉ xuất bản trường công khai. Dùng transport riêng không chuyển tiếp cookie hay thông tin xác thực. Kiểm tra locale, slug và dữ liệu trả về trước khi tạo metadata. Dùng chung nguồn cho nội dung lẫn SEO.

<!-- example: src/server/catalog.ts -->
```ts
import 'server-only';
import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { notFound } from 'next/navigation';

type Locale = 'vi' | 'en';
export function language(value: unknown): value is Locale {
  return value === 'vi' || value === 'en';
}

export function catalogMetadata(locale: Locale, path: string, title: string, description?: string, translations?: Partial<Record<Locale, string>>): Metadata {
  const url = (lang: Locale) => new URL('/' + lang + '/catalog' + path, process.env.SITE_ORIGIN).href;
  return {
    title, description,
    alternates: { canonical: url(locale), languages: path ? Object.fromEntries(
      (['vi', 'en'] as const).flatMap(lang => {
        const slug = translations?.[lang];
        return typeof slug === 'string' && /^[a-z0-9-]{1,64}$/.test(slug)
          ? [[lang, new URL('/' + lang + '/catalog/' + slug, process.env.SITE_ORIGIN).href]] : [];
      })
    ) : { vi: url('vi'), en: url('en') } },
    openGraph: { title, description, url: url(locale), type: 'website' },
  };
}

export async function publishedIndex(locale: Locale): Promise<{ slug: string; name: string }[]> {
  const response = await fetch(new URL('/published/' + locale, process.env.CATALOG_API_ORIGIN), {
    cache: 'force-cache', redirect: 'error', signal: AbortSignal.timeout(5000),
    next: { revalidate: 900, tags: ['catalog-index:' + locale] },
  });
  if (!response.ok) throw new Error('Catalog unavailable');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length > 500) throw new Error('Invalid index');
  const seen = new Set<string>();
  return rows.map(row => {
    if (typeof row?.slug !== 'string' || !/^[a-z0-9-]{1,64}$/.test(row.slug) || seen.has(row.slug) ||
        typeof row.name !== 'string' || !row.name.trim()) throw new Error('Invalid entry');
    seen.add(row.slug);
    return { slug: row.slug, name: row.name };
  });
}

export async function published(locale: string, slug: string) {
  if (!language(locale) || !/^[a-z0-9-]{1,64}$/.test(slug)) notFound();
  const url = new URL('/published/' + locale + '/' + slug, process.env.CATALOG_API_ORIGIN);
  const res = await fetch(url, {
    cache: 'force-cache', redirect: 'error',
    next: { revalidate: 900, tags: ['catalog:' + locale + ':' + slug] },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error('Catalog unavailable');
  const row = await res.json();
  if (typeof row?.movedTo === 'string' && /^[a-z0-9-]{1,64}$/.test(row.movedTo) && row.movedTo !== slug) {
    permanentRedirect('/' + locale + '/catalog/' + row.movedTo);
  }
  if (row?.slug !== slug || row.locale !== locale || typeof row.name !== 'string' ||
      typeof row.description !== 'string') throw new Error('Invalid catalog data');
  const translations = { vi: row.translations?.vi, en: row.translations?.en, [locale]: slug };
  return { slug, locale, name: row.name as string, description: row.description as string, translations };
}
```

## Chi tiết dựng theo nhu cầu

Trả mảng rỗng từ `generateStaticParams` để dựng chi tiết ở lần đọc đầu. ISR có thể phục vụ bản cũ trong lúc làm mới nền sau 15 phút. Dùng chính sách khác cho giá theo tài khoản hay tồn kho tại thời điểm mua. Runtime cần hỗ trợ ISR, static export không cập nhật sau build.

<!-- example: src/app/[locale]/catalog/[slug]/page.tsx -->
```tsx
import { cache } from 'react';
import { catalogMetadata, published } from '@/server/catalog';

type Props = { params: Promise<{ locale: string; slug: string }> };
export const revalidate = 900;
export function generateStaticParams() { return []; }

const read = cache(published);

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const item = await read(locale, slug);
  return catalogMetadata(item.locale, '/' + item.slug, item.name, item.description, item.translations);
}

export default async function CatalogDetail({ params }: Props) {
  const { locale, slug } = await params;
  const item = await read(locale, slug);
  return <article lang={locale}><h1>{item.name}</h1><p>{item.description}</p></article>;
}
```

## Làm mới sau xuất bản

Sau khi CMS đã ghi thành công, webhook POST mang Bearer secret riêng. Xác thực CMS, kiểm tra locale và slug. Làm mất hiệu lực tag ngay và đánh dấu URL để tạo lại khi đọc. Giữ khóa ở server và so sánh bằng `timingSafeEqual`. Không cho caller truyền đường dẫn hay tag tùy ý. Với nhiều instance, đồng bộ cache và giới hạn tần suất webhook ở gateway.

<!-- example: src/app/api/catalog/revalidate/route.ts -->
```ts
import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { language } from '@/server/catalog';

// Equal-length digests: the comparison time says nothing about the secret.
const digest = (text: string) => createHash('sha256').update(text).digest();

export async function POST(request: Request) {
  const secret = process.env.CATALOG_WEBHOOK_SECRET;
  const sent = request.headers.get('authorization') ?? '';
  if (!secret || !timingSafeEqual(digest(sent), digest('Bearer ' + secret))) {
    return new Response(null, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.slug !== 'string' || !language(body?.locale) || !/^[a-z0-9-]{1,64}$/.test(body.slug)) {
    return new Response(null, { status: 400 });
  }
  if (body.previousSlug !== undefined && (typeof body.previousSlug !== 'string' ||
      !/^[a-z0-9-]{1,64}$/.test(body.previousSlug))) return new Response(null, { status: 400 });
  for (const slug of new Set([body.slug, body.previousSlug].filter(Boolean))) {
    revalidateTag('catalog:' + body.locale + ':' + slug, { expire: 0 });
    revalidatePath('/' + body.locale + '/catalog/' + slug);
  }
  revalidateTag('catalog-index:' + body.locale, { expire: 0 });
  revalidatePath('/' + body.locale + '/catalog');
  revalidatePath('/sitemap.xml');
  return new Response(null, { status: 204 });
}
```

## Sitemap và đổi slug

Dựng danh sách từ CMS lúc build, cập nhật qua ISR. Mẫu giới hạn 500 mục mỗi ngôn ngữ. Chia trang và sitemap khi danh mục lớn hơn. Khi đổi slug, CMS giữ ánh xạ một chiều từ slug cũ đến slug cuối, gửi webhook có previousSlug và slug mới. Khi gỡ bài, CMS bỏ mục, trả 404 cho chi tiết rồi gửi webhook. Dùng slug theo từng bản dịch khi tạo alternate. CMS gửi thêm webhook cho bản dịch còn lại khi liên kết tới bài này thay đổi. Không phát liên kết tới bản dịch đã gỡ.

<!-- example: src/app/sitemap.ts -->
```ts
import type { MetadataRoute } from 'next';
import { publishedIndex } from '@/server/catalog';

export const revalidate = 900;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lists = await Promise.all((['vi', 'en'] as const).map(async locale => {
    const base = '/' + locale + '/catalog';
    const rows = await publishedIndex(locale);
    return [base, ...rows.map(row => base + '/' + row.slug)].map(path => ({
      url: new URL(path, process.env.SITE_ORIGIN).href,
    }));
  }));
  return lists.flat();
}
```

## Nghiệm thu

- [ ] Đổi slug cập nhật cả link danh sách, sitemap và redirect. Gỡ bài xóa link và trả 404.

- [ ] Build liệt kê cả hai trang tĩnh. HTML có title, canonical và alternate.
- [ ] Cookie không làm thay đổi catalog. Nguồn công khai không nhận credential.
- [ ] Webhook sai bị từ chối. Sau webhook đúng, tiêu đề và nội dung cùng đổi cho đúng ngôn ngữ.
