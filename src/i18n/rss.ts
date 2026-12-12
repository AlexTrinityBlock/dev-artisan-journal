import { langMeta, type Lang } from './config';
import { entrySlug, getPosts } from './posts';
import { useTranslations } from './ui';
import { localeHref, postHref } from './utils';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function buildRssResponse(lang: Lang, site?: URL): Promise<Response> {
  const origin = site ?? new URL('https://blog.alextrinitywolf.com');
  const t = useTranslations(lang);
  const posts = await getPosts(lang);

  const feedUrl = new URL(localeHref(lang, '/rss.xml'), origin).href;
  const homeUrl = new URL(localeHref(lang, '/'), origin).href;
  const lastBuildDate =
    posts.length > 0
      ? new Date(posts[0].data.updatedDate ?? posts[0].data.pubDate).toUTCString()
      : new Date().toUTCString();

  const items = posts
    .map((post) => {
      const link = new URL(postHref(lang, entrySlug(post.id)), origin).href;
      const pubDate = new Date(post.data.pubDate).toUTCString();
      const categories = [...new Set([post.data.category, ...post.data.tags])]
        .map((cat) => `<category>${escapeXml(cat)}</category>`)
        .join('');

      return `<item>
      <title>${escapeXml(post.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(post.data.description)}</description>
      ${categories}
    </item>`;
    })
    .join('\n    ');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(t.site.title)}</title>
    <link>${escapeXml(homeUrl)}</link>
    <description>${escapeXml(t.site.description)}</description>
    <language>${langMeta[lang].htmlLang}</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
