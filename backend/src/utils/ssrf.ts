import dns from 'dns/promises';
import net from 'net';
import { AppError } from '../middleware/errorHandler';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return 0;
  }
  return (
    ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0
  );
}

function isPrivateIpv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  const first = (n >>> 24) & 255;
  const second = (n >>> 16) & 255;

  if (first === 0) return true; // 0.0.0.0/8
  if (first === 10) return true; // 10.0.0.0/8
  if (first === 127) return true; // 127.0.0.0/8 loopback
  if (first === 169 && second === 254) return true; // 169.254.0.0/16 link-local
  if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12
  if (first === 192 && second === 168) return true; // 192.168.0.0/16
  if (first === 100 && second >= 64 && second <= 127) return true; // 100.64.0.0/10 CGNAT
  if (first === 192 && second === 0 && ((n >>> 8) & 255) === 0) return true; // 192.0.0.0/24
  if (first >= 224) return true; // multicast / reserved

  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().split('%')[0] ?? '';

  if (lower === '::' || lower === '::1') {
    return true;
  }

  // Handle IPv4-mapped IPv6 like ::ffff:127.0.0.1
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isPrivateIpv4(mapped);
    }
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(mapped);
    if (hexMatch) {
      const high = parseInt(hexMatch[1]!, 16);
      const low = parseInt(hexMatch[2]!, 16);
      const reconstructed = `${(high >> 8) & 255}.${high & 255}.${(low >> 8) & 255}.${low & 255}`;
      return isPrivateIpv4(reconstructed);
    }
  }

  const firstHextet = lower.split(':')[0] || '0';
  const firstVal = parseInt(firstHextet, 16);
  if (!Number.isNaN(firstVal)) {
    // fc00::/7 unique local addresses (fc00..fdff)
    if ((firstVal & 0xfe00) === 0xfc00) {
      return true;
    }
    // fe80::/10 link-local
    if ((firstVal & 0xffc0) === 0xfe80) {
      return true;
    }
    // ff00::/8 multicast
    if ((firstVal & 0xff00) === 0xff00) {
      return true;
    }
  }

  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 4) {
    return isPrivateIpv4(ip);
  }
  if (kind === 6) {
    return isPrivateIpv6(ip);
  }
  return true;
}

export interface SafeUrlOptions {
  requireHttps?: boolean;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  options: SafeUrlOptions = {}
): Promise<URL> {
  const { requireHttps = false } = options;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid URL format', 400);
  }

  if (requireHttps) {
    if (parsed.protocol !== 'https:') {
      throw new AppError('URL must use https://', 400);
    }
  } else if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError('URL must use http:// or https://', 400);
  }

  if (parsed.username || parsed.password) {
    throw new AppError('URL must not include credentials', 400);
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    throw new AppError('URL hostname is required', 400);
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new AppError('Private or local hostnames are not allowed', 400);
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new AppError('Private or loopback IP addresses are not allowed', 400);
    }
    return parsed;
  }

  let records;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new AppError(`Could not resolve hostname: ${hostname}`, 400);
  }

  if (!records || records.length === 0) {
    throw new AppError(`Could not resolve hostname: ${hostname}`, 400);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new AppError(
        'Host resolves to a private, loopback, or link-local IP address',
        400
      );
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  userAgent?: string;
  requireHttps?: boolean;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_REDIRECTS = 5;
const DEFAULT_USER_AGENT = 'PlacementPrepNewsBot/1.0 (+https://placementprep.local)';

export async function safeFetchText(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  const requireHttps = options.requireHttps ?? true;

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let currentUrl = rawUrl;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const safeUrl = await assertSafePublicUrl(currentUrl, { requireHttps });

      const response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location) {
          throw new Error(`Redirect (${response.status}) missing Location header`);
        }
        currentUrl = new URL(location, safeUrl).toString();
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const contentLengthHeader = response.headers.get('content-length');
      if (contentLengthHeader) {
        const declaredSize = Number(contentLengthHeader);
        if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
          await response.body?.cancel();
          throw new Error(`Response exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit`);
        }
      }

      if (!response.body) {
        return '';
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel();
            throw new Error(`Response exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit`);
          }
          chunks.push(value);
        }
      }

      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }

      return new TextDecoder('utf-8').decode(combined);
    }

    throw new Error('Too many redirects');
  } finally {
    clearTimeout(timeoutHandle);
  }
}
