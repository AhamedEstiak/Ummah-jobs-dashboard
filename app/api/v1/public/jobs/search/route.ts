import { publicError } from "@/lib/api/public/errors";
import { publicJobsListResponse } from "@/lib/api/public/jobs-list-handler";
import { publicJobsSearchQuerySchema } from "@/lib/api/public/schemas";

function rawQueryFromSearchParams(sp: URLSearchParams) {
  return {
    limit: sp.get("limit") ?? undefined,
    cursor: sp.get("cursor") ?? undefined,
    category_id: sp.get("category_id") ?? undefined,
    district_id: sp.get("district_id") ?? undefined,
    upazila_id: sp.get("upazila_id") ?? undefined,
    employment_type: sp.get("employment_type") ?? undefined,
    q: sp.get("q") ?? undefined,
  };
}

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const parsed = publicJobsSearchQuerySchema.safeParse(rawQueryFromSearchParams(sp));
  if (!parsed.success) {
    return publicError(400, "invalid_query", "Invalid search parameters.", parsed.error.flatten());
  }
  return publicJobsListResponse(parsed.data);
}
