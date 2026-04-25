/**
 * Idempotent RBAC seed — ADMIN_DASHBOARD_PLAN.md §1.3 matrix (MVP interpretation).
 * Roles: super_admin, admin, moderator, verification_mgr, support, viewer
 *
 * Track B — position categories from `kowmi_khedmot.md` (stable slugs, bn/en labels).
 *
 * Optional first admin (credentials login): set both in `.env` then run `npm run db:seed`:
 *   SEED_SUPER_ADMIN_EMAIL — normalized like auth (trim + lowercase)
 *   SEED_SUPER_ADMIN_PASSWORD — bcrypt cost 10; minimum 8 characters
 * If either is unset or empty, super-admin user seeding is skipped.
 */
import "./load-env";

import { hash } from "bcryptjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { prisma } from "../lib/db/prisma";
import { UserStatus, UserType } from "../lib/generated/prisma/enums";

type RoleSlug =
  | "super_admin"
  | "admin"
  | "moderator"
  | "verification_mgr"
  | "support"
  | "viewer";

const ROLES: {
  slug: RoleSlug;
  name: string;
  description: string;
}[] = [
  {
    slug: "super_admin",
    name: "Super Admin",
    description:
      "Full system control, role management, billing, system settings",
  },
  {
    slug: "admin",
    name: "Admin",
    description:
      "Most operations except role/permission edits and destructive system ops",
  },
  {
    slug: "moderator",
    name: "Moderator",
    description:
      "Content moderation, review job posts, handle reports, approve content",
  },
  {
    slug: "verification_mgr",
    name: "Verification Manager",
    description:
      "Institution and certificate verification, trusted badge assignment",
  },
  {
    slug: "support",
    name: "Support Agent",
    description:
      "Read user/job data, reply to support tickets, limited edits",
  },
  {
    slug: "viewer",
    name: "Analyst / Viewer",
    description: "Read-only dashboards, exports, reports",
  },
];

/** Plan §1.2: resource:action. One row per concrete permission used in §1.3. */
const PERMISSIONS: {
  slug: string;
  resource: string;
  action: string;
  description?: string;
}[] = [
  { slug: "user:read", resource: "user", action: "read" },
  { slug: "user:create", resource: "user", action: "create" },
  { slug: "user:update", resource: "user", action: "update" },
  { slug: "user:delete", resource: "user", action: "delete" },
  { slug: "user:impersonate", resource: "user", action: "impersonate" },
  { slug: "employer:read", resource: "employer", action: "read" },
  { slug: "employer:update", resource: "employer", action: "update" },
  { slug: "employer:verify", resource: "employer", action: "verify" },
  { slug: "job:read", resource: "job", action: "read" },
  { slug: "job:create", resource: "job", action: "create" },
  { slug: "job:update", resource: "job", action: "update" },
  { slug: "job:delete", resource: "job", action: "delete" },
  { slug: "job:approve", resource: "job", action: "approve" },
  { slug: "application:read", resource: "application", action: "read" },
  { slug: "application:update", resource: "application", action: "update" },
  { slug: "category:read", resource: "category", action: "read" },
  { slug: "category:create", resource: "category", action: "create" },
  { slug: "category:update", resource: "category", action: "update" },
  { slug: "category:delete", resource: "category", action: "delete" },
  { slug: "district:read", resource: "district", action: "read" },
  { slug: "district:create", resource: "district", action: "create" },
  { slug: "district:update", resource: "district", action: "update" },
  { slug: "district:delete", resource: "district", action: "delete" },
  { slug: "upazila:read", resource: "upazila", action: "read" },
  { slug: "upazila:create", resource: "upazila", action: "create" },
  { slug: "upazila:update", resource: "upazila", action: "update" },
  { slug: "upazila:delete", resource: "upazila", action: "delete" },
  { slug: "skill:read", resource: "skill", action: "read" },
  { slug: "skill:create", resource: "skill", action: "create" },
  { slug: "skill:update", resource: "skill", action: "update" },
  { slug: "skill:delete", resource: "skill", action: "delete" },
  { slug: "specialization:read", resource: "specialization", action: "read" },
  { slug: "specialization:create", resource: "specialization", action: "create" },
  { slug: "specialization:update", resource: "specialization", action: "update" },
  { slug: "specialization:delete", resource: "specialization", action: "delete" },
  { slug: "language:read", resource: "language", action: "read" },
  { slug: "language:create", resource: "language", action: "create" },
  { slug: "language:update", resource: "language", action: "update" },
  { slug: "language:delete", resource: "language", action: "delete" },
  {
    slug: "verification:approve",
    resource: "verification",
    action: "approve",
  },
  { slug: "notification:send", resource: "notification", action: "send" },
  { slug: "blog:read", resource: "blog", action: "read" },
  { slug: "blog:create", resource: "blog", action: "create" },
  { slug: "blog:update", resource: "blog", action: "update" },
  { slug: "blog:delete", resource: "blog", action: "delete" },
  { slug: "report:read", resource: "report", action: "read" },
  { slug: "report:export", resource: "report", action: "export" },
  { slug: "role:read", resource: "role", action: "read" },
  { slug: "role:create", resource: "role", action: "create" },
  { slug: "role:update", resource: "role", action: "update" },
  { slug: "role:delete", resource: "role", action: "delete" },
  { slug: "permission:read", resource: "permission", action: "read" },
  { slug: "permission:create", resource: "permission", action: "create" },
  { slug: "permission:update", resource: "permission", action: "update" },
  { slug: "permission:delete", resource: "permission", action: "delete" },
  { slug: "setting:read", resource: "setting", action: "read" },
  { slug: "setting:create", resource: "setting", action: "create" },
  { slug: "setting:update", resource: "setting", action: "update" },
  { slug: "setting:delete", resource: "setting", action: "delete" },
  { slug: "audit_log:read", resource: "audit_log", action: "read" },
];

const ALL_SLUGS = PERMISSIONS.map((p) => p.slug);

/** §1.3 assignments — ⚠️ cells use coarse `*:update`-style grants; see chat notes. */
const ROLE_PERMISSIONS: Record<RoleSlug, readonly string[]> = {
  super_admin: ALL_SLUGS,

  admin: ALL_SLUGS.filter(
    (s) =>
      s !== "user:impersonate" &&
      !s.startsWith("role:") &&
      !s.startsWith("permission:") &&
      s !== "setting:delete",
  ),

  moderator: [
    "user:read",
    "user:update",
    "job:read",
    "job:update",
    "job:delete",
    "job:approve",
    "application:read",
    "application:update",
    "category:read",
    "district:read",
    "upazila:read",
    "notification:send",
    "blog:read",
    "blog:create",
    "blog:update",
    "blog:delete",
    "report:read",
  ],

  verification_mgr: [
    "user:read",
    "user:update",
    "employer:read",
    "employer:verify",
    "job:read",
    "application:read",
    "verification:approve",
    "report:read",
  ],

  support: [
    "user:read",
    "user:update",
    "job:read",
    "application:read",
    "category:read",
    "district:read",
    "upazila:read",
    "report:read",
  ],

  viewer: [
    "user:read",
    "job:read",
    "application:read",
    "category:read",
    "district:read",
    "upazila:read",
    "skill:read",
    "specialization:read",
    "language:read",
    "blog:read",
    "report:read",
    "report:export",
  ],
};

const SYSTEM_ROLE_SLUGS = ROLES.map((r) => r.slug);

/** Pipe rows: `| slug | name_en | name_bn |` (header + markdown separator lines skipped). */
function parseKowmiCategoryTable(md: string): {
  slug: string;
  nameEn: string;
  nameBn: string;
}[] {
  const out: { slug: string; nameEn: string; nameBn: string }[] = [];
  for (const line of md.split("\n")) {
    const t = line.trim();
    if (!t.startsWith("|") || !t.endsWith("|")) continue;
    const cells = t
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());
    if (cells.length < 3) continue;
    const [slug, nameEn, nameBn] = cells;
    if (slug === "slug" || slug.startsWith("-")) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
    out.push({ slug, nameEn, nameBn });
  }
  return out;
}

async function seedCategories() {
  const filePath = join(process.cwd(), "kowmi_khedmot.md");
  const md = readFileSync(filePath, "utf-8");
  const rows = parseKowmiCategoryTable(md);
  if (rows.length < 30) {
    throw new Error(
      `Expected at least 30 categories from kowmi_khedmot.md, got ${rows.length}.`,
    );
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    await prisma.category.upsert({
      where: { slug: row.slug },
      create: {
        slug: row.slug,
        nameEn: row.nameEn,
        nameBn: row.nameBn,
        sortOrder: i,
      },
      update: {
        nameEn: row.nameEn,
        nameBn: row.nameBn,
        sortOrder: i,
      },
    });
  }

  console.log(
    `Seed OK: ${rows.length} job categories from kowmi_khedmot.md (upsert by slug).`,
  );
}

async function seedSkillsSpecializationsLanguages() {
  const skills: { slug: string; nameEn: string; nameBn: string }[] = [
    { slug: "hadith-science", nameEn: "Hadith sciences", nameBn: "হাদিস বিজ্ঞান" },
    { slug: "fiqh", nameEn: "Fiqh", nameBn: "ফিকহ" },
    { slug: "arabic-language", nameEn: "Arabic language", nameBn: "আরবি ভাষা" },
  ];
  for (const s of skills) {
    await prisma.skill.upsert({
      where: { slug: s.slug },
      create: { slug: s.slug, nameEn: s.nameEn, nameBn: s.nameBn },
      update: { nameEn: s.nameEn, nameBn: s.nameBn },
    });
  }

  const specs: { slug: string; nameEn: string; nameBn: string }[] = [
    { slug: "hadith", nameEn: "Hadith", nameBn: "হাদিস" },
    { slug: "fiqh", nameEn: "Fiqh", nameBn: "ফিকহ" },
    { slug: "tafsir", nameEn: "Tafsir", nameBn: "তাফসীর" },
  ];
  for (const s of specs) {
    await prisma.specialization.upsert({
      where: { slug: s.slug },
      create: { slug: s.slug, nameEn: s.nameEn, nameBn: s.nameBn },
      update: { nameEn: s.nameEn, nameBn: s.nameBn },
    });
  }

  const langs: { slug: string; nameEn: string; nameBn: string }[] = [
    { slug: "bn", nameEn: "Bengali", nameBn: "বাংলা" },
    { slug: "en", nameEn: "English", nameBn: "ইংরেজি" },
    { slug: "ar", nameEn: "Arabic", nameBn: "আরবি" },
  ];
  for (const l of langs) {
    await prisma.language.upsert({
      where: { slug: l.slug },
      create: { slug: l.slug, nameEn: l.nameEn, nameBn: l.nameBn },
      update: { nameEn: l.nameEn, nameBn: l.nameBn },
    });
  }

  console.log(
    `Seed OK: ${skills.length} skills, ${specs.length} specializations, ${langs.length} languages (upsert by slug).`,
  );
}

const SUPER_ADMIN_SLUG = "super_admin" satisfies RoleSlug;
const BCRYPT_ROUNDS = 10;
const SEED_SUPER_ADMIN_PASSWORD_MIN = 8;

function envTrimmed(name: "SEED_SUPER_ADMIN_EMAIL" | "SEED_SUPER_ADMIN_PASSWORD") {
  const v = process.env[name];
  if (v === undefined) return "";
  return v.trim();
}

/**
 * Ensures one panel user with `super_admin` when both env vars are set.
 * Idempotent: re-run updates password hash and restores ACTIVE / admin_user / user_role.
 */
async function seedSuperAdminFromEnv(superAdminRoleId: string) {
  const emailRaw = envTrimmed("SEED_SUPER_ADMIN_EMAIL");
  const passwordRaw = process.env.SEED_SUPER_ADMIN_PASSWORD ?? "";
  const passwordTrimmed = passwordRaw.trim();

  const hasEmail = emailRaw.length > 0;
  const hasPassword = passwordTrimmed.length > 0;

  if (!hasEmail && !hasPassword) {
    console.log(
      "Seed skip: optional super admin — set SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD to bootstrap one admin user.",
    );
    return;
  }

  if (!hasEmail || !hasPassword) {
    throw new Error(
      "SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD must both be set, or both omitted, for optional super-admin bootstrap.",
    );
  }

  if (passwordTrimmed.length < SEED_SUPER_ADMIN_PASSWORD_MIN) {
    throw new Error(
      `SEED_SUPER_ADMIN_PASSWORD must be at least ${SEED_SUPER_ADMIN_PASSWORD_MIN} characters.`,
    );
  }

  const email = emailRaw.toLowerCase();
  const passwordHash = await hash(passwordTrimmed, BCRYPT_ROUNDS);

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, roles: true },
  });

  if (existing && !existing.roles.includes(UserType.ADMIN)) {
    throw new Error(
      `Cannot seed super admin: user with email ${email} exists with roles ${existing.roles.join(", ")}.`,
    );
  }

  const userId =
    existing?.id ??
    (
      await prisma.user.create({
        data: {
          email,
          passwordHash,
          name: "Super Admin",
          roles: [UserType.ADMIN],
          status: UserStatus.ACTIVE,
          locale: "bn",
        },
        select: { id: true },
      })
    ).id;

  if (existing) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        roles: [UserType.ADMIN],
        status: UserStatus.ACTIVE,
        deletedAt: null,
      },
    });
  }

  await prisma.adminUser.upsert({
    where: { userId },
    create: {
      userId,
      primaryRoleId: superAdminRoleId,
    },
    update: { primaryRoleId: superAdminRoleId },
  });

  const hasSuperAdminRole = await prisma.userRole.findUnique({
    where: {
      userId_roleId: { userId, roleId: superAdminRoleId },
    },
    select: { userId: true },
  });
  if (!hasSuperAdminRole) {
    await prisma.userRole.create({
      data: {
        userId,
        roleId: superAdminRoleId,
        grantedBy: null,
      },
    });
  }

  console.log(
    `Seed OK: super admin user for ${email} (password from SEED_SUPER_ADMIN_PASSWORD; rotate after first login in production).`,
  );
}

async function main() {
  for (const r of ROLES) {
    await prisma.role.upsert({
      where: { slug: r.slug },
      create: {
        slug: r.slug,
        name: r.name,
        description: r.description,
        isSystem: true,
      },
      update: {
        name: r.name,
        description: r.description,
        isSystem: true,
      },
    });
  }

  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        resource: p.resource,
        action: p.action,
        description: p.description ?? null,
      },
      update: {
        resource: p.resource,
        action: p.action,
        description: p.description ?? null,
      },
    });
  }

  const roles = await prisma.role.findMany({
    where: { slug: { in: [...SYSTEM_ROLE_SLUGS] } },
    select: { id: true, slug: true },
  });
  const roleIdBySlug = new Map(
    roles.map((x) => [x.slug as RoleSlug, x.id] as const),
  );

  const perms = await prisma.permission.findMany({
    select: { id: true, slug: true },
  });
  const permIdBySlug = new Map(perms.map((x) => [x.slug, x.id] as const));

  const systemRoleIds = SYSTEM_ROLE_SLUGS.map((s) => roleIdBySlug.get(s)!);

  await prisma.rolePermission.deleteMany({
    where: { roleId: { in: systemRoleIds } },
  });

  const links: { roleId: string; permissionId: string }[] = [];
  for (const slug of SYSTEM_ROLE_SLUGS) {
    const roleId = roleIdBySlug.get(slug)!;
    for (const pslug of ROLE_PERMISSIONS[slug]) {
      const pid = permIdBySlug.get(pslug);
      if (!pid) throw new Error(`Unknown permission slug: ${pslug}`);
      links.push({ roleId, permissionId: pid });
    }
  }

  await prisma.rolePermission.createMany({ data: links });

  console.log(
    `Seed OK: ${ROLES.length} roles, ${PERMISSIONS.length} permissions, ${links.length} role_permission rows (system roles replaced).`,
  );

  const superAdminRoleId = roleIdBySlug.get(SUPER_ADMIN_SLUG);
  if (!superAdminRoleId) {
    throw new Error(`Missing seeded role: ${SUPER_ADMIN_SLUG}`);
  }
  await seedSuperAdminFromEnv(superAdminRoleId);

  await seedCategories();
  await seedSkillsSpecializationsLanguages();
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
