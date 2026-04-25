import type { SeekerAuthContext } from "./require-role";
import { requireRole } from "./require-role";

export type { SeekerAuthContext, SeekerAuthUser } from "./require-role";

export function requireSeekerAuth(request: Request) {
  return requireRole(request, "seeker");
}
