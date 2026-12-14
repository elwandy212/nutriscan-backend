const SESSION_DURATION_DAYS = 30;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function generateSessionToken(): string {
  const randomBytes = new Uint8Array(32);

  crypto.getRandomValues(randomBytes);

  return bytesToHex(randomBytes);
}

export async function hashSessionToken(token: string): Promise<string> {
  const encodedToken = new TextEncoder().encode(token);

  const hashBuffer = await crypto.subtle.digest("SHA-256", encodedToken);

  return bytesToHex(new Uint8Array(hashBuffer));
}

export function calculateSessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DURATION_DAYS * MILLISECONDS_PER_DAY);
}
