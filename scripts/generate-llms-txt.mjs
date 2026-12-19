#!/usr/bin/env bun
/**
 * Generate a 3-tier hierarchical llms.txt tree for DEV ARTISAN // JOURNAL.
 *
 * Tier 1: <outDir>/llms.txt                                (lightweight root entry)
 * Tier 2: <outDir>/llms/<YYYY>/<MM>/llms.txt               (monthly article indexes)
 * Tier 3: <outDir>[/<locale>]/blog/<year>/<slug>/llms.txt  (per-article Markdown twins)
 *
 * Usage:
 *   bun scripts/generate-llms-txt.mjs
 *   bun scripts/generate-llms-txt.mjs --out dist
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'https://blog.alextrinitywolf.com';
const LOCALES = ['en', 'zh-hant', 'zh-hans'];
const LOCALE_META = {
  en: { prefix: '', label: 'English', short: 'EN' },
  'zh-hant': { prefix: '/zh-hant', label: '繁體中文', short: '繁中' },
  'zh-hans': { prefix: '/zh-hans', label: '简体中文', short: '简体' },
};

function parseArgs(argv) {
  let outDir = 'dist';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) {
      outDir = argv[++i];
    } else if (arg.startsWith('--out=')) {
      outDir = arg.slice('--out='.length);
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: bun scripts/generate-llms-txt.mjs [--out <dir>]');
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { outDir: path.resolve(process.cwd(), outDir) };
}

function unquoteScalar(raw) {
  const value = raw.trim();
  if (value === '') return '';
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null' || value === '~') return null;

  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    return value
      .slice(1, -1)
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }

  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    return value.slice(1, -1).replace(/''/g, "'");
  }

  return value;
}

function parseInlineArray(raw) {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let current = '';
  let quote = null;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (quote === '"' && ch === '\\' && i + 1 < inner.length) {
        current += ch + inner[++i];
        continue;
      }
      if (quote === "'" && ch === "'" && inner[i + 1] === "'") {
        current += "''";
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ',') {
      const cleaned = unquoteScalar(current);
      if (cleaned !== '') items.push(cleaned);
      current = '';
    } else {
      current += ch;
    }
  }

  const tail = unquoteScalar(current);
  if (tail !== '') items.push(tail);
  return items;
}

function parseFrontmatter(source, filePath) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${filePath}`);
  }

  const rawFm = match[1];
  const body = source.slice(match[0].length);
  const lines = rawFm.split(/\r?\n/);
  const data = {};

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;

    const key = kv[1];
    const rest = kv[2].trim();

    if (rest.startsWith('[') && rest.endsWith(']')) {
      data[key] = parseInlineArray(rest);
      continue;
    }

    if (rest === '|' || rest === '|-' || rest === '>' || rest === '>-') {
      const blockLines = [];
      let baseIndent = null;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (!next.trim()) {
          blockLines.push('');
          i++;
          continue;
        }
        const indent = next.match(/^\s*/)[0].length;
        if (indent === 0) break;
        if (baseIndent === null) baseIndent = indent;
        blockLines.push(next.slice(Math.min(indent, baseIndent)));
        i++;
      }
      data[key] = rest.startsWith('>')
        ? blockLines.join(' ').replace(/\s+/g, ' ').trim()
        : blockLines.join('\n').trim();
      continue;
    }

    if (rest === '') {
      const listItems = [];
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j];
        if (!next.trim()) {
          j++;
          continue;
        }
        const itemMatch = next.match(/^\s+-\s+(.*)$/);
        if (!itemMatch) break;
        listItems.push(unquoteScalar(itemMatch[1]));
        j++;
      }
      if (listItems.length > 0) {
        data[key] = listItems;
        i = j - 1;
      } else {
        data[key] = '';
      }
      continue;
    }

    data[key] = unquoteScalar(rest);
  }

  return { data, body };
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.valueOf()) ? null : date;
}

function toUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

function toUtcYearMonth(date) {
  return date.toISOString().slice(0, 7);
}

function oneLine(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function entryLangFromFile(fileName) {
  if (fileName === 'index.zh-hant.md') return 'zh-hant';
  if (fileName === 'index.zh-hans.md') return 'zh-hans';
  if (fileName === 'index.md') return 'en';
  return null;
}

function articleHtmlUrl(lang, slug) {
  return `${BASE_URL}${LOCALE_META[lang].prefix}/blog/${slug}/`;
}

function articleLlmsUrl(lang, slug) {
  return `${BASE_URL}${LOCALE_META[lang].prefix}/blog/${slug}/llms.txt`;
}

function monthlyLlmsUrl(ym) {
  const [year, month] = ym.split('-');
  return `${BASE_URL}/llms/${year}/${month}/llms.txt`;
}

/**
 * Strip inline/multiline <script> and <style> blocks outside fenced code blocks,
 * and collapse excessive blank lines (outside code blocks) to at most one blank line.
 */
function sanitizeBody(body) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let inRawStripTag = null; // 'script' | 'style' | null
  let blankRun = 0;

  for (const line of lines) {
    if (inFence) {
      out.push(line);
      const closeRe = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(line)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }

    if (!inRawStripTag) {
      const openFence = line.match(/^\s*(`{3,}|~{3,})/);
      if (openFence) {
        inFence = true;
        fenceChar = openFence[1][0];
        fenceLen = openFence[1].length;
        blankRun = 0;
        out.push(line);
        continue;
      }
    }

    let processed = line;

    // Handle active multi-line <script> or <style> block
    if (inRawStripTag) {
      const closeRe = new RegExp(`</${inRawStripTag}\\s*>`, 'i');
      const closeMatch = processed.match(closeRe);
      if (!closeMatch) continue;
      processed = processed.slice(closeMatch.index + closeMatch[0].length);
      inRawStripTag = null;
    }

    // Remove complete <script>...</script> and <style>...</style> on the same line
    processed = processed
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');

    // Check for an unclosed opening <script> or <style> tag on this line
    const openTagMatch = processed.match(/<(script|style)\b[^>]*>/i);
    if (openTagMatch) {
      inRawStripTag = openTagMatch[1].toLowerCase();
      processed = processed.slice(0, openTagMatch.index);
    }

    if (!processed.trim()) {
      blankRun++;
      if (blankRun <= 1) out.push('');
      continue;
    }

    blankRun = 0;
    out.push(processed);
  }

  return out.join('\n').trim();
}

async function collectPosts(blogRoot) {
  const articles = new Map();
  const yearEntries = await fs.readdir(blogRoot, { withFileTypes: true });
  const years = yearEntries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
    .map((entry) => entry.name)
    .sort();

  for (const year of years) {
    const yearDir = path.join(blogRoot, year);
    const postEntries = await fs.readdir(yearDir, { withFileTypes: true });
    const folders = postEntries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
      .map((entry) => entry.name)
      .sort();

    for (const folder of folders) {
      const postDir = path.join(yearDir, folder);
      const files = await fs.readdir(postDir, { withFileTypes: true });
      const slug = `${year}/${folder}`;
      const folderMonthMatch = folder.match(/^(\d{2})-/);
      const fallbackYm = folderMonthMatch ? `${year}-${folderMonthMatch[1]}` : `${year}-01`;

      for (const file of files) {
        if (!file.isFile() || file.name.startsWith('_')) continue;
        const lang = entryLangFromFile(file.name);
        if (!lang) continue;

        const filePath = path.join(postDir, file.name);
        const source = await fs.readFile(filePath, 'utf8');
        const { data, body } = parseFrontmatter(source, filePath);
        const pubDate = parseDate(data.pubDate);
        const updatedDate = parseDate(data.updatedDate);

        if (!articles.has(slug)) {
          articles.set(slug, {
            slug,
            fallbackYm,
            editions: new Map(),
          });
        }

        articles.get(slug).editions.set(lang, {
          lang,
          slug,
          filePath,
          data,
          body: sanitizeBody(body),
          pubDate,
          updatedDate,
        });
      }
    }
  }

  return [...articles.values()].map((article) => {
    const primary =
      article.editions.get('en') ??
      article.editions.get('zh-hant') ??
      article.editions.get('zh-hans');
    const pubDate = primary?.pubDate ?? null;
    const ym = pubDate ? toUtcYearMonth(pubDate) : article.fallbackYm;
    return { ...article, primary, pubDate, ym };
  });
}

function topCategories(articles, limit = 3) {
  const counts = new Map();
  for (const article of articles) {
    const cat = oneLine(article.primary?.data?.category || '');
    if (!cat) continue;
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([cat]) => cat);
}

function formatRootLlms(months, totalArticles, totalEditions) {
  const lines = [
    '# DEV ARTISAN // JOURNAL',
    '',
    '> Engineering journal, portfolio, and tri-lingual technical deep-dives (English, Traditional Chinese, Simplified Chinese) by Alex.Hsiao (Wei-Chun Hsiao) covering AI Agents, MCP, LLMOps, distributed systems, cloud security, and UX.',
    '',
    `Base URL: ${BASE_URL}`,
    '',
    `This site uses a 3-tier \`llms.txt\` hierarchy covering ${totalArticles} articles (${totalEditions} localized editions across \`en\`, \`zh-hant\`, and \`zh-hans\`): Root index -> Monthly article index -> Per-article Markdown twin (\`<article-url>llms.txt\`). Agents should fetch the relevant monthly index below before requesting individual articles.`,
    '',
    '## Core Pages',
    '',
    `- [Home (EN)](${BASE_URL}/): English landing page and featured engineering deep-dives.`,
    `- [Home (繁中)](${BASE_URL}/zh-hant/): Traditional Chinese landing page.`,
    `- [Home (简体)](${BASE_URL}/zh-hans/): Simplified Chinese landing page.`,
    `- [Articles (EN)](${BASE_URL}/articles/): Complete English article archive.`,
    `- [Articles (繁中)](${BASE_URL}/zh-hant/articles/): Complete Traditional Chinese article archive.`,
    `- [Articles (简体)](${BASE_URL}/zh-hans/articles/): Complete Simplified Chinese article archive.`,
    `- [Tags (EN)](${BASE_URL}/tags/): Browse articles by topic tag.`,
    `- [RSS Feed (EN)](${BASE_URL}/rss.xml): English RSS feed.`,
    `- [RSS Feed (繁中)](${BASE_URL}/zh-hant/rss.xml): Traditional Chinese RSS feed.`,
    `- [RSS Feed (简体)](${BASE_URL}/zh-hans/rss.xml): Simplified Chinese RSS feed.`,
    `- [Sitemap](${BASE_URL}/sitemap.xml): XML sitemap of all published HTML pages.`,
    `- [Robots Policy](${BASE_URL}/robots.txt): Crawler and indexing policy.`,
    '',
    '## Monthly Article Indexes',
    '',
  ];

  for (const month of months) {
    const editionCount = month.articles.reduce((sum, a) => sum + a.editions.size, 0);
    const cats = topCategories(month.articles, 3);
    const catSuffix = cats.length > 0 ? ` — ${cats.join(', ')}` : '';
    lines.push(
      `- [${month.ym}](${monthlyLlmsUrl(month.ym)}): ${month.articles.length} articles, ${editionCount} editions${catSuffix}`
    );
  }

  lines.push(
    '',
    '## Optional',
    '',
    `- [robots.txt](${BASE_URL}/robots.txt): Standard crawl directives and sitemap reference.`,
    `- Per-article Markdown twins are available by appending \`llms.txt\` to any canonical article URL (for example, \`${BASE_URL}/blog/<year>/<slug>/llms.txt\`, \`${BASE_URL}/zh-hant/blog/<year>/<slug>/llms.txt\`, or \`${BASE_URL}/zh-hans/blog/<year>/<slug>/llms.txt\`).`,
    ''
  );

  return lines.join('\n');
}

function formatMonthlyLlms(month, prevOlderMonth, nextNewerMonth) {
  const editionCount = month.articles.reduce((sum, a) => sum + a.editions.size, 0);
  const navParts = [`[Root Index](${BASE_URL}/llms.txt)`];
  if (nextNewerMonth) {
    navParts.push(`Next: [${nextNewerMonth.ym}](${monthlyLlmsUrl(nextNewerMonth.ym)})`);
  }
  if (prevOlderMonth) {
    navParts.push(`Previous: [${prevOlderMonth.ym}](${monthlyLlmsUrl(prevOlderMonth.ym)})`);
  }

  const lines = [
    `# DEV ARTISAN // JOURNAL — ${month.ym} Article Index`,
    '',
    `> ${month.articles.length} articles (${editionCount} localized editions) published in ${month.ym}.`,
    '',
    `Base URL: ${BASE_URL}`,
    '',
    `Navigation: ${navParts.join(' · ')}`,
    '',
    '## Articles',
    '',
  ];

  for (const article of month.articles) {
    const primary = article.primary;
    const title = oneLine(primary?.data?.title || article.slug);
    const description = oneLine(primary?.data?.description || '');
    const dateStr = primary?.pubDate ? toUtcDate(primary.pubDate) : month.ym;
    const category = oneLine(primary?.data?.category || 'General');
    const primaryLlms = articleLlmsUrl(primary.lang, article.slug);

    const editionLinks = LOCALES.filter((lang) => article.editions.has(lang)).map(
      (lang) => `[${LOCALE_META[lang].short}](${articleLlmsUrl(lang, article.slug)})`
    );
    const htmlUrl = articleHtmlUrl(primary.lang, article.slug);
    const htmlLabel = LOCALE_META[primary.lang].short;

    const descPart = description ? `: ${description}` : '';
    lines.push(
      `- [${title}](${primaryLlms})${descPart} (${dateStr} · ${category}). Editions: ${editionLinks.join(' | ')} · HTML: [${htmlLabel}](${htmlUrl})`
    );
  }

  lines.push('');
  return lines.join('\n');
}

function formatListValue(value) {
  if (!value) return '';
  if (Array.isArray(value)) return value.map((item) => oneLine(item)).filter(Boolean).join(', ');
  return oneLine(value);
}

function formatArticleLlms(article, edition) {
  const { data, body, lang, slug, pubDate, updatedDate } = edition;
  const title = oneLine(data.title || slug);
  const description = oneLine(data.description || '');
  const metaLines = [
    `- Language: ${LOCALE_META[lang].label} (${lang})`,
  ];

  if (pubDate) metaLines.push(`- Published: ${toUtcDate(pubDate)}`);
  if (updatedDate) metaLines.push(`- Updated: ${toUtcDate(updatedDate)}`);
  if (data.author) metaLines.push(`- Author: ${oneLine(data.author)}`);
  if (data.category) metaLines.push(`- Category: ${oneLine(data.category)}`);

  const tags = formatListValue(data.tags);
  if (tags) metaLines.push(`- Tags: ${tags}`);

  const keywords = formatListValue(data.keywords);
  if (keywords) metaLines.push(`- Keywords: ${keywords}`);

  metaLines.push(`- Canonical HTML: ${articleHtmlUrl(lang, slug)}`);
  metaLines.push(`- Monthly Index: ${monthlyLlmsUrl(article.ym)}`);
  metaLines.push(`- Root Index: ${BASE_URL}/llms.txt`);

  const siblingLinks = LOCALES.filter((code) => code !== lang && article.editions.has(code)).map(
    (code) => `[${LOCALE_META[code].short}](${articleLlmsUrl(code, slug)})`
  );
  if (siblingLinks.length > 0) {
    metaLines.push(`- Sibling Editions: ${siblingLinks.join(' | ')}`);
  }

  const lines = [`# ${title}`];
  if (description) {
    lines.push('', `> ${description}`);
  }
  lines.push('', ...metaLines, '', '---', '', body, '');
  return lines.join('\n');
}

async function writeTextFile(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf8');
}

async function main() {
  const { outDir } = parseArgs(process.argv.slice(2));
  const blogRoot = path.resolve(process.cwd(), 'src/content/blog');
  const articles = await collectPosts(blogRoot);

  // Group articles by YYYY-MM
  const monthMap = new Map();
  for (const article of articles) {
    if (!monthMap.has(article.ym)) {
      monthMap.set(article.ym, []);
    }
    monthMap.get(article.ym).push(article);
  }

  // Sort months newest-first; within each month sort newest-first by pubDate then slug
  const months = [...monthMap.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([ym, items]) => ({
      ym,
      articles: items.sort((a, b) => {
        const diff = (b.pubDate?.valueOf() ?? 0) - (a.pubDate?.valueOf() ?? 0);
        return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
      }),
    }));

  const totalArticles = articles.length;
  const totalEditions = articles.reduce((sum, a) => sum + a.editions.size, 0);

  // Tier 1: Root llms.txt
  const rootContent = formatRootLlms(months, totalArticles, totalEditions);
  const rootPath = path.join(outDir, 'llms.txt');
  await writeTextFile(rootPath, rootContent);
  const rootBytes = Buffer.byteLength(rootContent, 'utf8');

  // Tier 2: Monthly llms.txt indexes
  let monthlyCount = 0;
  for (let i = 0; i < months.length; i++) {
    const month = months[i];
    const nextNewerMonth = i > 0 ? months[i - 1] : null;
    const prevOlderMonth = i < months.length - 1 ? months[i + 1] : null;
    const [year, mm] = month.ym.split('-');
    const monthPath = path.join(outDir, 'llms', year, mm, 'llms.txt');
    await writeTextFile(monthPath, formatMonthlyLlms(month, prevOlderMonth, nextNewerMonth));
    monthlyCount++;
  }

  // Tier 3: Per-article llms.txt files
  let articleFileCount = 0;
  for (const article of articles) {
    for (const lang of LOCALES) {
      const edition = article.editions.get(lang);
      if (!edition) continue;
      const prefixSegments = LOCALE_META[lang].prefix
        ? LOCALE_META[lang].prefix.slice(1).split('/')
        : [];
      const articlePath = path.join(
        outDir,
        ...prefixSegments,
        'blog',
        ...article.slug.split('/'),
        'llms.txt'
      );
      await writeTextFile(articlePath, formatArticleLlms(article, edition));
      articleFileCount++;
    }
  }

  console.log(
    `llms.txt: generated 1 root (${rootBytes} bytes), ${monthlyCount} monthly indexes, ${articleFileCount} per-article files -> ${outDir}`
  );
}

main().catch((err) => {
  console.error(`llms.txt generation failed: ${err?.stack || err}`);
  process.exit(1);
});
