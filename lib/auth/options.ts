import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { logAudit } from "@/lib/audit/log-audit";
import { ADMIN_PANEL_ROLE_SLUG_SET } from "@/lib/auth/admin-panel-roles";
import { prisma } from "@/lib/db/prisma";
import { UserType } from "@/lib/generated/prisma/enums";

function getRequiredEnv(name: "NEXTAUTH_SECRET" | "NEXTAUTH_URL") {
  const value = process.env[name];
  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`${name} is required for authentication.`);
    }

    if (name === "NEXTAUTH_SECRET") {
      return "dev-only-nextauth-secret-change-me";
    }

    return "http://localhost:3000";
  }
  return value;
}

const nextAuthSecret = getRequiredEnv("NEXTAUTH_SECRET");
const nextAuthUrl = getRequiredEnv("NEXTAUTH_URL");

export const authOptions: NextAuthOptions = {
  secret: nextAuthSecret,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            userRoles: {
              include: {
                role: true,
              },
            },
          },
        });

        if (
          !user ||
          !user.roles.includes(UserType.ADMIN) ||
          user.status !== "ACTIVE" ||
          !user.passwordHash
        ) {
          return null;
        }

        const isPasswordValid = await compare(password, user.passwordHash);
        if (!isPasswordValid) {
          return null;
        }

        const roleSlugs = user.userRoles
          .map((entry) => entry.role.slug)
          .filter((slug) => ADMIN_PANEL_ROLE_SLUG_SET.has(slug));

        if (roleSlugs.length === 0) {
          return null;
        }

        await logAudit({
          actorId: user.id,
          action: "auth.login",
          resourceType: "user",
          resourceId: user.id,
          diffJson: {
            email: user.email,
            roles: roleSlugs,
          },
        });

        return {
          id: user.id,
          name: user.name ?? user.email ?? "Admin",
          email: user.email,
          roles: roleSlugs,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.roles = user.roles ?? [];
        return token;
      }

      if (token.sub) {
        const roles = await prisma.userRole.findMany({
          where: { userId: token.sub },
          include: { role: true },
        });
        token.roles = roles
          .map((entry) => entry.role.slug)
          .filter((slug) => ADMIN_PANEL_ROLE_SLUG_SET.has(slug));
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.roles = token.roles ?? [];
      }
      return session;
    },
  },
  useSecureCookies:
    nextAuthUrl.startsWith("https://") || process.env.NODE_ENV === "production",
};
