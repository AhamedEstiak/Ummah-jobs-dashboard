import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

import { createAdminUserBodySchema, listUsersQuerySchema } from "@/lib/api/admin/user-schemas";
import { logAudit } from "@/lib/audit/log-audit";
import { ADMIN_PANEL_ROLE_SLUG_SET } from "@/lib/auth/admin-panel-roles";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const userListSelect = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
  phone: true,
  roles: true,
  status: true,
  locale: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const GET = withAuth(
  async (request) => {
    const sp = new URL(request.url).searchParams;
    const qRaw = sp.get("q");
    const raw = {
      page: sp.get("page") ?? undefined,
      limit: sp.get("limit") ?? undefined,
      userType: sp.get("userType") ?? undefined,
      status: sp.get("status") ?? undefined,
      q: qRaw === null || qRaw === "" ? undefined : qRaw,
    };

    const parsed = listUsersQuerySchema.safeParse(raw);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      return NextResponse.json(
        { error: "Invalid query parameters.", details: first },
        { status: 400 },
      );
    }

    const { page, limit, userType, status, q } = parsed.data;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(userType ? { roles: { has: userType } } : {}),
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: userListSelect,
        orderBy: [{ createdAt: "desc" }],
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  },
  { permissions: ["user:read"] },
);

export const POST = withAuth(
  async (request, { user }) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = createAdminUserBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { email, password, name, roleId, locale } = parsed.data;

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      select: { id: true, slug: true },
    });
    if (!role || !ADMIN_PANEL_ROLE_SLUG_SET.has(role.slug)) {
      return NextResponse.json({ error: "Invalid admin role." }, { status: 400 });
    }

    const passwordHash = await hash(password, 10);
    const localeTrimmed =
      locale === undefined ? undefined : locale === null ? null : locale.trim() || null;
    const localeValue = localeTrimmed === undefined ? "bn" : localeTrimmed;

    try {
      const created = await prisma.$transaction(async (tx) => {
        const row = await tx.user.create({
          data: {
            email,
            passwordHash,
            name: name ?? null,
            roles: [UserType.ADMIN],
            status: UserStatus.ACTIVE,
            locale: localeValue,
          },
          select: {
            id: true,
            name: true,
            email: true,
            emailVerified: true,
            image: true,
            phone: true,
            roles: true,
            status: true,
            locale: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        await tx.adminUser.create({
          data: {
            userId: row.id,
            primaryRoleId: role.id,
          },
        });

        await tx.userRole.create({
          data: {
            userId: row.id,
            roleId: role.id,
            grantedBy: user.id,
          },
        });

        return row;
      });

      await logAudit({
        actorId: user.id,
        action: "user.create",
        resourceType: "user",
        resourceId: created.id,
        diffJson: { email: created.email, roles: created.roles, roleSlug: role.slug },
      });

      return NextResponse.json({ data: created }, { status: 201 });
    } catch (e: unknown) {
      const code = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (code === "P2002") {
        return NextResponse.json(
          { error: "Email or phone already in use." },
          { status: 409 },
        );
      }
      throw e;
    }
  },
  { roles: ["super_admin"], permissions: ["user:create"] },
);
