import fs from 'fs';
import path from 'path';

/**
 * Hybrid serverless storage adapter for BWAN CLUB:
 * 1. If `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` are configured, stores JSON state
 *    durably in Upstash Redis (works seamlessly across Vercel Serverless Functions).
 * 2. Otherwise falls back to local JSON files on disk (for local Express / persistent Node host),
 *    with a safe in-memory fallback when running in a read-only filesystem environment.
 */

const memoryStore = new Map<string, unknown>();

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

function getLocalFilePath(collectionName: string): string {
  const safeName = collectionName.replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(process.cwd(), `${safeName}.json`);
}

export async function readCollection<T>(collectionName: string): Promise<T[]> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const key = `bwan:data:${collectionName}`;
      const res = await fetch(`${redis.url}/get/${encodeURIComponent(key)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${redis.token}`,
        },
      });
      if (res.ok) {
        const payload = (await res.json()) as { result?: string | null };
        if (typeof payload.result === 'string' && payload.result.length > 0) {
          const parsed = JSON.parse(payload.result);
          if (Array.isArray(parsed)) {
            return parsed as T[];
          }
        }
        return [];
      }
    } catch {
      // Fallback to local/memory below
    }
  }

  try {
    const filePath = getLocalFilePath(collectionName);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as T[];
      }
    }
  } catch {
    // Ignore FS errors in read-only serverless containers
  }

  const mem = memoryStore.get(collectionName);
  return Array.isArray(mem) ? (mem as T[]) : [];
}

export async function writeCollection<T>(
  collectionName: string,
  items: T[],
  maxItems = 500
): Promise<void> {
  const trimmed = items.slice(0, maxItems);
  memoryStore.set(collectionName, trimmed);

  const redis = getRedisConfig();
  if (redis) {
    try {
      const key = `bwan:data:${collectionName}`;
      const res = await fetch(`${redis.url}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redis.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', key, JSON.stringify(trimmed)]),
      });
      if (res.ok) {
        return;
      }
    } catch {
      // Fallback to local disk below
    }
  }

  try {
    const filePath = getLocalFilePath(collectionName);
    fs.writeFileSync(filePath, JSON.stringify(trimmed, null, 2), 'utf-8');
  } catch {
    // Ignore write errors on read-only serverless FS; memoryStore still retains state in warm instance
  }
}

export function _clearMemoryStoreForTests(): void {
  memoryStore.clear();
}
