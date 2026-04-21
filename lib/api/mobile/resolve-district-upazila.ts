import { publicError } from "@/lib/api/public/errors";
import { prisma } from "@/lib/db/prisma";

export async function resolveDistrictUpazila(
  districtId: string | null | undefined,
  upazilaId: string | null | undefined,
): Promise<
  | { ok: true; districtId: string | null | undefined; upazilaId: string | null | undefined }
  | { ok: false; response: ReturnType<typeof publicError> }
> {
  let effDistrict = districtId;
  const effUpazila = upazilaId;

  if (effUpazila != null && effDistrict === undefined) {
    const u = await prisma.upazila.findUnique({ where: { id: effUpazila } });
    if (!u) return { ok: false, response: publicError(400, "invalid_upazila", "upazila_id is not valid.") };
    effDistrict = u.districtId;
  }

  if (effDistrict) {
    const d = await prisma.district.findUnique({ where: { id: effDistrict } });
    if (!d) return { ok: false, response: publicError(400, "invalid_district", "district_id is not valid.") };
  }

  if (effUpazila != null) {
    const u = await prisma.upazila.findUnique({ where: { id: effUpazila } });
    if (!u) return { ok: false, response: publicError(400, "invalid_upazila", "upazila_id is not valid.") };
    if (effDistrict && u.districtId !== effDistrict) {
      return { ok: false, response: publicError(400, "invalid_upazila", "upazila_id does not belong to district_id.") };
    }
  }

  return { ok: true, districtId: effDistrict, upazilaId: effUpazila };
}
