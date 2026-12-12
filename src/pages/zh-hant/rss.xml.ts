import type { APIRoute } from 'astro';
import { buildRssResponse } from '../../i18n/rss';

export const GET: APIRoute = ({ site }) => buildRssResponse('zh-hant', site);
