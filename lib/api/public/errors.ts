import { NextResponse } from "next/server";

export type PublicApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function publicError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): NextResponse<PublicApiErrorBody> {
  const body: PublicApiErrorBody = {
    error: details !== undefined ? { code, message, details } : { code, message },
  };
  return NextResponse.json(body, { status });
}
