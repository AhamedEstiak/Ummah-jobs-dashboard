/** Slugs that may log into the admin panel (NextAuth credentials + JWT role filter). */
export const ADMIN_PANEL_ROLE_SLUGS = [
  "super_admin",
  "admin",
  "moderator",
  "verification_mgr",
  "support",
  "viewer",
] as const;

export type AdminPanelRoleSlug = (typeof ADMIN_PANEL_ROLE_SLUGS)[number];

export const ADMIN_PANEL_ROLE_SLUG_SET = new Set<string>(ADMIN_PANEL_ROLE_SLUGS);
