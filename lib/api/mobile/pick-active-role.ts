import { UserType } from "@/lib/generated/prisma/enums";

export type ApiRole = "seeker" | "employer";

function hasEmployer(roles: UserType[]) {
  return roles.includes(UserType.EMPLOYER);
}

function hasSeeker(roles: UserType[]) {
  return roles.includes(UserType.SEEKER);
}

/** Picks landing mode: preference when allowed, else first sensible default. */
export function pickActiveRole(
  roles: UserType[],
  preference?: ApiRole | null,
): ApiRole {
  const he = hasEmployer(roles);
  const hs = hasSeeker(roles);
  if (preference === "employer" && he) return "employer";
  if (preference === "seeker" && hs) return "seeker";
  if (he && !hs) return "employer";
  if (hs && !he) return "seeker";
  if (he) return "employer";
  return "seeker";
}

export function userRolesToApi(roles: UserType[]): ApiRole[] {
  const out: ApiRole[] = [];
  for (const r of roles) {
    if (r === UserType.ADMIN) continue;
    if (r === UserType.EMPLOYER && !out.includes("employer")) out.push("employer");
    if (r === UserType.SEEKER && !out.includes("seeker")) out.push("seeker");
  }
  return out;
}

export function legacyUserType(roles: UserType[]): ApiRole {
  const api = userRolesToApi(roles);
  return api[0] ?? "seeker";
}
