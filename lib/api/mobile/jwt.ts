import * as jose from "jose";

export const MOBILE_ACCESS_TOKEN_TTL_SEC = 15 * 60;

function getMobileJwtSecretKey(): Uint8Array {
  const secret = process.env.MOBILE_JWT_SECRET?.trim();
  if (secret) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("MOBILE_JWT_SECRET is required in production for mobile JWTs.");
  }
  const fallback = process.env.NEXTAUTH_SECRET?.trim();
  if (!fallback) {
    throw new Error("MOBILE_JWT_SECRET or NEXTAUTH_SECRET is required for mobile JWTs in development.");
  }
  return new TextEncoder().encode(fallback);
}

export async function signMobileAccessToken(userId: string): Promise<string> {
  return new jose.SignJWT({ typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MOBILE_ACCESS_TOKEN_TTL_SEC}s`)
    .sign(getMobileJwtSecretKey());
}

export async function verifyMobileAccessToken(token: string): Promise<jose.JWTPayload> {
  const { payload } = await jose.jwtVerify(token, getMobileJwtSecretKey(), {
    algorithms: ["HS256"],
  });
  return payload;
}
