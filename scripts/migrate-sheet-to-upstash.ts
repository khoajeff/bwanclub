import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { readCollection, writeCollection } from '../api/_lib/storage.js';
import { sanitizePublicDonorName } from '../api/_lib/security.js';
import type { VerifiedDonationRecord } from '../api/_lib/donationService.js';

dotenv.config();

interface SheetSeedRow {
  time: string;
  timestampIso: string;
  orderCode: string;
  name: string;
  amountVnd: number;
  message?: string;
}

const VERIFIED_COLLECTION = 'verified-donations';
const DEFAULT_AFFILIATION = 'Thành viên & Người yêu Hóa học BWAN CLUB';

function parseArgs(argv: string[]) {
  const dryRun = argv.includes('--dry-run');
  const excludeSet = new Set<string>();

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--exclude-order' && argv[i + 1]) {
      for (const code of argv[i + 1].split(',')) {
        const clean = code.trim();
        if (clean) excludeSet.add(clean);
      }
      i++;
    }
  }

  return { dryRun, excludeSet };
}

async function main() {
  const { dryRun, excludeSet } = parseArgs(process.argv.slice(2));
  const seedPath = path.resolve(
    process.cwd(),
    'scripts',
    'top-donate-sheet-seed.json'
  );

  const rawRows = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as SheetSeedRow[];
  const filteredRows = rawRows.filter((row) => !excludeSet.has(row.orderCode));

  const incoming: VerifiedDonationRecord[] = filteredRows.map((row) => {
    const cleanCode = String(row.orderCode).replace(/[^a-zA-Z0-9_-]/g, '');
    return {
      id: `sheet_${cleanCode}`,
      paymentLinkId: `sheet_${cleanCode}`,
      orderCode: cleanCode,
      name: sanitizePublicDonorName(row.name, 60),
      affiliation: DEFAULT_AFFILIATION,
      amountVnd: Math.max(0, Math.round(Number(row.amountVnd) || 0)),
      message: row.message ? row.message.trim() : '',
      timestampIso: row.timestampIso,
      verifiedReceiptCode: `ORD-${cleanCode}`,
      wishLocked: Boolean(row.message && row.message.trim().length > 0),
      source: 'apps-script',
    };
  });

  const totalVnd = incoming.reduce((sum, r) => sum + r.amountVnd, 0);

  if (dryRun) {
    console.log(
      `[DRY RUN] Ready to migrate ${incoming.length} records (total: ${totalVnd.toLocaleString('vi-VN')} VND).`
    );
    for (const r of incoming) {
      console.log(
        `  - #${r.orderCode} | ${r.name} | ${r.amountVnd.toLocaleString('vi-VN')} VND | ${r.timestampIso}`
      );
    }
    return;
  }

  const redisUrl = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
  if (!redisUrl || !redisToken) {
    console.error(
      'Missing UPSTASH_REDIS_REST_URL/KV_REST_API_URL or UPSTASH_REDIS_REST_TOKEN/KV_REST_API_TOKEN in environment (.env).'
    );
    process.exit(1);
  }

  const existing = await readCollection<VerifiedDonationRecord>(VERIFIED_COLLECTION);
  const existingCodes = new Set(existing.map((r) => r.orderCode));
  const toAdd = incoming.filter((r) => !existingCodes.has(r.orderCode));

  const merged = [...existing, ...toAdd].sort((a, b) =>
    b.timestampIso.localeCompare(a.timestampIso)
  );

  await writeCollection(VERIFIED_COLLECTION, merged, 500);

  // Read back directly from Upstash Redis REST API to verify durable persistence
  const verifyRes = await fetch(
    `${redisUrl.replace(/\/+$/, '')}/get/${encodeURIComponent(`bwan:data:${VERIFIED_COLLECTION}`)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${redisToken}` },
    }
  );
  if (!verifyRes.ok) {
    console.error(`Upstash Redis verification failed with HTTP ${verifyRes.status}`);
    process.exit(1);
  }
  const verifyJson = (await verifyRes.json()) as { result?: string | null };
  const verifiedList = verifyJson.result ? (JSON.parse(verifyJson.result) as VerifiedDonationRecord[]) : [];
  const verifiedTotal = verifiedList.reduce((sum, r) => sum + r.amountVnd, 0);

  console.log(
    `Migrated ${toAdd.length} new records into Upstash Redis (existing: ${existing.length}, verified in Redis: ${verifiedList.length} records, total: ${verifiedTotal.toLocaleString('vi-VN')} VND).`
  );
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
