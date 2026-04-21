import { z } from "zod";

const savedJobCursorSchema = z.object({
  createdAt: z.string().datetime(),
  id: z.string().cuid(),
});

export type SavedJobCursor = z.infer<typeof savedJobCursorSchema>;

export function encodeSavedJobCursor(payload: SavedJobCursor): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeSavedJobCursor(cursor: string): SavedJobCursor | null {
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const raw = JSON.parse(json) as unknown;
    const parsed = savedJobCursorSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
