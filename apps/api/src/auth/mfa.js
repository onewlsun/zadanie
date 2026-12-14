import { TOTP } from "otpauth";

export function createTotpSecret(fullName) {
  const totp = new TOTP({
    issuer: "NCIS-KVE",
    label: fullName,
    digits: 6,
    period: 30,
  });

  return {
    secret: totp.secret.base32,
    uri: totp.toString(),
  };
}

export function verifyTotp(secret, token) {
  if (!secret || typeof token !== "string") {
    return false;
  }

  const totp = new TOTP({
    issuer: "NCIS-KVE",
    secret,
    digits: 6,
    period: 30,
  });

  return totp.validate({ token, window: 1 }) !== null;
}
