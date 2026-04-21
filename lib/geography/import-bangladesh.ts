import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { PrismaClient } from "@/lib/generated/prisma/client";

/** Normalized rows: upstream BBS-style string ids are stored as `code` (unique per model / per district for upazila). */
export type BangladeshGeoSource = {
  districts: { code: string; nameEn: string; nameBn: string }[];
  upazilas: {
    code: string;
    districtCode: string;
    nameEn: string;
    nameBn: string;
  }[];
};

type RawDistrict = { id: string; name: string; bn_name: string };
type RawUpazila = {
  id: string;
  district_id: string;
  name: string;
  bn_name: string;
};

function assertGeoPayload(raw: unknown): asserts raw is {
  districts: RawDistrict[];
  upazilas: RawUpazila[];
} {
  if (!raw || typeof raw !== "object") throw new Error("Invalid geography JSON: expected an object.");
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.districts) || !Array.isArray(o.upazilas)) {
    throw new Error("Invalid geography JSON: expected `districts` and `upazilas` arrays.");
  }
}

export function normalizeBangladeshGeo(raw: unknown): BangladeshGeoSource {
  assertGeoPayload(raw);
  const districts = raw.districts.map((d) => ({
    code: String(d.id).trim(),
    nameEn: String(d.name).trim(),
    nameBn: String(d.bn_name).trim(),
  }));
  const upazilas = raw.upazilas.map((u) => ({
    code: String(u.id).trim(),
    districtCode: String(u.district_id).trim(),
    nameEn: String(u.name).trim(),
    nameBn: String(u.bn_name).trim(),
  }));
  return { districts, upazilas };
}

export function loadBangladeshGeoFromDisk(rootDir = join(process.cwd(), "data/bangladesh")): BangladeshGeoSource {
  const districtsRaw = JSON.parse(
    readFileSync(join(rootDir, "bd-districts.json"), "utf-8"),
  ) as unknown;
  const upazilasRaw = JSON.parse(
    readFileSync(join(rootDir, "bd-upazilas.json"), "utf-8"),
  ) as unknown;
  const d = districtsRaw && typeof districtsRaw === "object" && "districts" in (districtsRaw as object);
  const u = upazilasRaw && typeof upazilasRaw === "object" && "upazilas" in (upazilasRaw as object);
  if (!d || !u) {
    throw new Error("Expected bd-districts.json / bd-upazilas.json shape from bangladesh-geojson.");
  }
  return normalizeBangladeshGeo({
    districts: (districtsRaw as { districts: RawDistrict[] }).districts,
    upazilas: (upazilasRaw as { upazilas: RawUpazila[] }).upazilas,
  });
}

export async function importBangladeshGeography(
  prisma: PrismaClient,
  source: BangladeshGeoSource,
): Promise<{ districtsUpserted: number; upazilasUpserted: number }> {
  const districtIdByCode = new Map<string, string>();

  for (const d of source.districts) {
    const row = await prisma.district.upsert({
      where: { code: d.code },
      create: {
        code: d.code,
        nameEn: d.nameEn,
        nameBn: d.nameBn,
      },
      update: {
        nameEn: d.nameEn,
        nameBn: d.nameBn,
      },
    });
    districtIdByCode.set(d.code, row.id);
  }

  let upazilasUpserted = 0;
  for (const u of source.upazilas) {
    const districtId = districtIdByCode.get(u.districtCode);
    if (!districtId) {
      throw new Error(
        `Upazila "${u.nameEn}" (code ${u.code}) references unknown district code "${u.districtCode}".`,
      );
    }
    await prisma.upazila.upsert({
      where: {
        districtId_code: {
          districtId,
          code: u.code,
        },
      },
      create: {
        districtId,
        code: u.code,
        nameEn: u.nameEn,
        nameBn: u.nameBn,
      },
      update: {
        nameEn: u.nameEn,
        nameBn: u.nameBn,
      },
    });
    upazilasUpserted += 1;
  }

  return {
    districtsUpserted: source.districts.length,
    upazilasUpserted,
  };
}
