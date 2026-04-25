import { prisma } from "@/lib/db/prisma";

/** Map key: `${resourceType}:${resourceId}` → human-readable label (no raw ids). */
export async function resolveAuditResourceLabels(
  rows: Array<{ resourceType: string; resourceId: string | null }>,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const byType = new Map<string, Set<string>>();

  for (const row of rows) {
    if (!row.resourceId) continue;
    const set = byType.get(row.resourceType) ?? new Set();
    set.add(row.resourceId);
    byType.set(row.resourceType, set);
  }

  const userIds = new Set<string>();
  for (const id of byType.get("user") ?? []) userIds.add(id);
  for (const id of byType.get("employer") ?? []) userIds.add(id);

  if (userIds.size > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: [...userIds] } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        employerProfile: {
          select: { institutionNameEn: true, institutionNameBn: true },
        },
      },
    });
    const byId = new Map(users.map((u) => [u.id, u]));

    for (const id of byType.get("user") ?? []) {
      const u = byId.get(id);
      if (u) result.set(`user:${id}`, userDisplayLabel(u));
    }
    for (const id of byType.get("employer") ?? []) {
      const u = byId.get(id);
      if (u) {
        const inst =
          u.employerProfile?.institutionNameEn?.trim() ||
          u.employerProfile?.institutionNameBn?.trim();
        result.set(`employer:${id}`, inst || userDisplayLabel(u));
      }
    }
  }

  const jobIds = [...(byType.get("job") ?? [])];
  if (jobIds.length > 0) {
    const jobs = await prisma.job.findMany({
      where: { id: { in: jobIds } },
      select: {
        id: true,
        titleEn: true,
        titleBn: true,
        employerProfile: {
          select: { institutionNameEn: true, institutionNameBn: true },
        },
      },
    });
    for (const j of jobs) {
      const title = j.titleEn?.trim() || j.titleBn?.trim() || "Untitled job";
      const inst =
        j.employerProfile?.institutionNameEn?.trim() ||
        j.employerProfile?.institutionNameBn?.trim();
      result.set(`job:${j.id}`, inst ? `${title} — ${inst}` : title);
    }
  }

  const applicationIds = [...(byType.get("application") ?? [])];
  if (applicationIds.length > 0) {
    const apps = await prisma.application.findMany({
      where: { id: { in: applicationIds } },
      select: {
        id: true,
        job: { select: { titleEn: true, titleBn: true } },
        seeker: { select: { name: true, email: true, phone: true } },
      },
    });
    for (const a of apps) {
      const jobTitle =
        a.job.titleEn?.trim() || a.job.titleBn?.trim() || "Untitled job";
      const seeker =
        a.seeker.name?.trim() ||
        a.seeker.email?.trim() ||
        a.seeker.phone?.trim() ||
        "Unnamed seeker";
      result.set(`application:${a.id}`, `${jobTitle} — ${seeker}`);
    }
  }

  const taxonomySelect = { id: true, slug: true, nameBn: true, nameEn: true } as const;

  const categoryIds = [...(byType.get("category") ?? [])];
  if (categoryIds.length > 0) {
    const cats = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: taxonomySelect,
    });
    for (const c of cats) {
      result.set(`category:${c.id}`, taxonomyLabel(c));
    }
  }

  const skillIds = [...(byType.get("skill") ?? [])];
  if (skillIds.length > 0) {
    const skills = await prisma.skill.findMany({
      where: { id: { in: skillIds } },
      select: taxonomySelect,
    });
    for (const s of skills) {
      result.set(`skill:${s.id}`, taxonomyLabel(s));
    }
  }

  const specIds = [...(byType.get("specialization") ?? [])];
  if (specIds.length > 0) {
    const specs = await prisma.specialization.findMany({
      where: { id: { in: specIds } },
      select: taxonomySelect,
    });
    for (const s of specs) {
      result.set(`specialization:${s.id}`, taxonomyLabel(s));
    }
  }

  const districtIds = [...(byType.get("district") ?? [])];
  if (districtIds.length > 0) {
    const districts = await prisma.district.findMany({
      where: { id: { in: districtIds } },
      select: { id: true, code: true, nameBn: true, nameEn: true },
    });
    for (const d of districts) {
      result.set(`district:${d.id}`, geoLabel(d));
    }
  }

  const upazilaIds = [...(byType.get("upazila") ?? [])];
  if (upazilaIds.length > 0) {
    const upazilas = await prisma.upazila.findMany({
      where: { id: { in: upazilaIds } },
      select: { id: true, code: true, nameBn: true, nameEn: true },
    });
    for (const u of upazilas) {
      result.set(`upazila:${u.id}`, geoLabel(u));
    }
  }

  return result;
}

export function auditResourceMapKey(resourceType: string, resourceId: string | null): string | null {
  if (!resourceId) return null;
  return `${resourceType}:${resourceId}`;
}

function userDisplayLabel(u: {
  name: string | null;
  email: string | null;
  phone: string | null;
}): string {
  return u.name?.trim() || u.email?.trim() || u.phone?.trim() || "Unnamed user";
}

function taxonomyLabel(row: { slug: string; nameBn: string; nameEn: string | null }): string {
  return row.nameEn?.trim() || row.nameBn?.trim() || row.slug;
}

function geoLabel(row: { code: string; nameBn: string; nameEn: string }): string {
  return row.nameEn?.trim() || row.nameBn?.trim() || row.code;
}
