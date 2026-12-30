export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
  tokenType: "access";
}

export interface RefreshTokenPayload {
  userId: string;
  sessionId: string;
  tokenType: "refresh";
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
