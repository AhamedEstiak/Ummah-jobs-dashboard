/**
 * CLI: upsert Bangladesh districts + upazilas from `data/bangladesh/bd-*.json`
 * (same source as POST /api/admin/geography/import).
 */
import "dotenv/config";

import {
  importBangladeshGeography,
  loadBangladeshGeoFromDisk,
} from "../lib/geography/import-bangladesh";
import { prisma } from "../lib/db/prisma";

async function main() {
  const source = loadBangladeshGeoFromDisk();
  const out = await importBangladeshGeography(prisma, source);
  console.log(JSON.stringify({ ok: true, ...out }, null, 2));
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
