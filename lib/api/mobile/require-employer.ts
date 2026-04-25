import type { EmployerAuthContext } from "./require-role";
import { requireRole } from "./require-role";

export type { EmployerAuthContext, EmployerAuthUser } from "./require-role";

export function requireEmployerAuth(request: Request) {
  return requireRole(request, "employer");
}
