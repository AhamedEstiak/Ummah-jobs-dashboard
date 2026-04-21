import { NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/with-auth";
import {
  importBangladeshGeography,
  loadBangladeshGeoFromDisk,
  normalizeBangladeshGeo,
} from "@/lib/geography/import-bangladesh";
import { prisma } from "@/lib/db/prisma";

/**
 * POST /api/admin/geography/import
 * Bulk import Bangladesh districts + upazilas (idempotent upsert by `code`).
 * Body: optional JSON `{ "districts": [...], "upazilas": [...] }` matching
 * [bangladesh-geojson](https://github.com/ifahimreza/bangladesh-geojson) bd-*.json shape;
 * if omitted or invalid, imports from `data/bangladesh/*.json`.
 */
export const POST = withAuth(
  async (request) => {
    let source;
    try {
      const raw = (await request.json()) as unknown;
      if (
        raw &&
        typeof raw === "object" &&
        "districts" in raw &&
        "upazilas" in raw &&
        Array.isArray((raw as { districts: unknown }).districts) &&
        Array.isArray((raw as { upazilas: unknown }).upazilas)
      ) {
        source = normalizeBangladeshGeo(raw);
      } else {
        source = loadBangladeshGeoFromDisk();
      }
    } catch {
      source = loadBangladeshGeoFromDisk();
    }

    const result = await importBangladeshGeography(prisma, source);
    return NextResponse.json({ ok: true, ...result });
  },
  { permissions: ["district:create", "upazila:create"] },
);
