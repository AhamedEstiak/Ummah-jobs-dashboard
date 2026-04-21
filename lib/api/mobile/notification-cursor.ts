import { z } from "zod";

const notificationCursorSchema = z.object({
  createdAt: z.string().datetime(),
  id: z.string().cuid(),
});

export type NotificationCursor = z.infer<typeof notificationCursorSchema>;

export function encodeNotificationCursor(payload: NotificationCursor): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeNotificationCursor(cursor: string): NotificationCursor | null {
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const raw = JSON.parse(json) as unknown;
    const parsed = notificationCursorSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
