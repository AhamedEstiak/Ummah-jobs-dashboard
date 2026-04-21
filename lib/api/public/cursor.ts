import { z } from "zod";

const jobFeedCursorSchema = z.object({
  approvedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  id: z.string().cuid(),
});

export type JobFeedCursor = z.infer<typeof jobFeedCursorSchema>;

export function encodeJobFeedCursor(payload: JobFeedCursor): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeJobFeedCursor(cursor: string): JobFeedCursor | null {
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const raw = JSON.parse(json) as unknown;
    const parsed = jobFeedCursorSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
