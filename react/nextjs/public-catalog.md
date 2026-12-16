# Catalog công khai với SSG và ISR

## Trang tĩnh theo ngôn ngữ

Dựng `/vi/catalog` và `/en/catalog` khi build. Mỗi ngôn ngữ có canonical riêng và liên kết tới bản dịch. Đặt `SITE_ORIGIN` tuyệt đối từ lúc build. Mẫu giữ khung ứng dụng tiếng Việt, đặt ngôn ngữ riêng cho bài viết. Khi dịch cả ứng dụng, đưa root layout vào segment ngôn ngữ để đặt `html lang` tương ứng.

<!-- example: src/app/[locale]/catalog/page.tsx -->
```tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { catalogMetadata, language } from '@/server/catalog';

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
  return <article lang={locale}>
    <h1>{vi ? 'Danh mục trái cây' : 'Fruit catalog'}</h1>
    <Link href={'/' + locale + '/catalog/cam'}>{vi ? 'Cam' : 'Orange'}</Link>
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
import { notFound } from 'next/navigation';

type Locale = 'vi' | 'en';
export function language(value: unknown): value is Locale {
  return value === 'vi' || value === 'en';
}

export function catalogMetadata(locale: Locale, path: string, title: string, description?: string): Metadata {
  const url = (lang: Locale) => new URL('/' + lang + '/catalog' + path, process.env.SITE_ORIGIN).href;
  return {
    title, description,
    alternates: { canonical: url(locale), languages: { vi: url('vi'), en: url('en') } },
    openGraph: { title, description, url: url(locale), type: 'website' },
  };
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
  if (row?.slug !== slug || row.locale !== locale || typeof row.name !== 'string' ||
      typeof row.description !== 'string') throw new Error('Invalid catalog data');
  return { slug, locale, name: row.name as string, description: row.description as string };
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
  return catalogMetadata(item.locale, '/' + item.slug, item.name, item.description);
}

export default async function CatalogDetail({ params }: Props) {
  const { locale, slug } = await params;
  const item = await read(locale, slug);
  return <article lang={locale}><h1>{item.name}</h1><p>{item.description}</p></article>;
}
```

## Làm mới sau xuất bản

Sau khi CMS đã ghi thành công, webhook POST mang Bearer secret riêng. Xác thực CMS, kiểm tra locale và slug. Làm mất hiệu lực tag ngay và đánh dấu URL để tạo lại khi đọc. Giữ khóa ở server. Không cho caller truyền đường dẫn hay tag tùy ý. Với nhiều instance, đồng bộ cache và giới hạn tần suất webhook ở gateway.

<!-- example: src/app/api/catalog/revalidate/route.ts -->
```ts
import { revalidatePath, revalidateTag } from 'next/cache';
import { language } from '@/server/catalog';

export async function POST(request: Request) {
  const secret = process.env.CATALOG_WEBHOOK_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return new Response(null, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!language(body?.locale) || typeof body?.slug !== 'string' || !/^[a-z0-9-]{1,64}$/.test(body.slug)) {
    return new Response(null, { status: 400 });
  }
  revalidateTag('catalog:' + body.locale + ':' + body.slug, { expire: 0 });
  revalidatePath('/' + body.locale + '/catalog/' + body.slug);
  return new Response(null, { status: 204 });
}
```

## Nghiệm thu

- [ ] Build liệt kê cả hai trang tĩnh. HTML có title, canonical và alternate.
- [ ] Cookie không làm thay đổi catalog. Nguồn công khai không nhận credential.
- [ ] Webhook sai bị từ chối. Sau webhook đúng, tiêu đề và nội dung cùng đổi cho đúng ngôn ngữ.
