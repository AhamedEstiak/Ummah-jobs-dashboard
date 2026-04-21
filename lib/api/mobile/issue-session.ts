import { MOBILE_ACCESS_TOKEN_TTL_SEC, signMobileAccessToken } from "./jwt";
import { newOpaqueRefreshToken, storeRefreshToken } from "./refresh-token";

export type MobileSessionTokens = {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  expires_in: number;
};

export async function issueMobileSessionTokens(userId: string): Promise<MobileSessionTokens> {
  const access_token = await signMobileAccessToken(userId);
  const refresh_token = newOpaqueRefreshToken();
  await storeRefreshToken(userId, refresh_token);

  return {
    access_token,
    refresh_token,
    token_type: "Bearer",
    expires_in: MOBILE_ACCESS_TOKEN_TTL_SEC,
  };
}
