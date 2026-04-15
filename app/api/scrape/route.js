import axios from 'axios';
import * as cheerio from 'cheerio';
import { detectAuthComponents } from '@/lib/scrapeAuth';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const ACCEPT =
  'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
const ACCEPT_LANG = 'en-US,en;q=0.5';

function jsonResponse(data, status = 200) {
  return Response.json(data, { status });
}

function isProbablyHtml(contentType) {
  if (!contentType) return true;
  const ct = contentType.toLowerCase();
  if (ct.includes('text/html')) return true;
  if (ct.includes('application/xhtml+xml')) return true;
  if (ct.includes('text/plain')) return true;
  if (ct.includes('application/json')) return false;
  if (ct.startsWith('image/')) return false;
  if (ct.includes('application/octet-stream')) return false;
  return true;
}

export async function POST(request) {
  let inputUrl = '';
  try {
    const body = await request.json();
    inputUrl = typeof body.url === 'string' ? body.url.trim() : '';

    let parsed;
    try {
      parsed = new URL(inputUrl);
    } catch {
      return jsonResponse({
        success: false,
        error:
          'Please provide a valid URL starting with http:// or https://',
        url: inputUrl || undefined,
      });
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return jsonResponse({
        success: false,
        error:
          'Please provide a valid URL starting with http:// or https://',
        url: inputUrl,
      });
    }

    const scrapingBeeApiKey = process.env.SCRAPINGBEE_API_KEY;
    if (!scrapingBeeApiKey || !scrapingBeeApiKey.trim()) {
      return jsonResponse({
        success: false,
        error: 'ScrapingBee API key not configured.',
        url: inputUrl,
      });
    }

    let response;
    try {
      const scrapingBeeUrl = `https://app.scrapingbee.com/api/v1/?api_key=${scrapingBeeApiKey}&url=${encodeURIComponent(inputUrl)}&render_js=true&wait=2000`;
      response = await axios.get(scrapingBeeUrl, {
        timeout: 30000,
        validateStatus: () => true,
      });
    } catch (err) {
      const code = err && err.code;
      if (code === 'ECONNABORTED') {
        return jsonResponse({
          success: false,
          error:
            'Request timed out. The site may be blocking scrapers.',
          url: inputUrl,
        });
      }
      const msg =
        err && err.message ? String(err.message) : 'Unknown network error';
      return jsonResponse({
        success: false,
        error: `Could not fetch page: ${msg}`,
        url: inputUrl,
      });
    }

    const status = response.status;
    if (status === 401 || status === 403) {
      return jsonResponse({
        success: false,
        error:
          'Access denied (403). This site blocks automated scraping.',
        url: inputUrl,
      });
    }

    if (status < 200 || status >= 300) {
      return jsonResponse({
        success: false,
        error: `Could not fetch page: HTTP ${status}`,
        url: inputUrl,
      });
    }

    const contentType =
      response.headers &&
      (response.headers['content-type'] ||
        response.headers['Content-Type'] ||
        '');

    if (!isProbablyHtml(contentType)) {
      return jsonResponse({
        success: false,
        error: 'URL did not return an HTML page.',
        url: inputUrl,
      });
    }

    const html =
      typeof response.data === 'string'
        ? response.data
        : String(response.data ?? '');
    const finalUrl = inputUrl;

    const $ = cheerio.load(html);
    const title = $('title').first().text().trim();
    const detection = detectAuthComponents(html, $);

    return jsonResponse({
      success: true,
      url: finalUrl,
      title,
      found: detection.found,
      components: detection.components,
      summary: detection.summary,
      scrapedAt: new Date().toISOString(),
    });
  } catch {
    return jsonResponse(
      {
        success: false,
        error: 'Could not fetch page: Invalid request body.',
        url: inputUrl || undefined,
      },
      400,
    );
  }
}

export async function GET() {
  return jsonResponse(
    { success: false, error: 'Method not allowed. Use POST.' },
    405,
  );
}
