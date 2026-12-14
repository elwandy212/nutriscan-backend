import { Elysia } from "elysia";
import { authRepository } from "../modules/auth/auth.repository";
import { hashSessionToken } from "../shared/utils/session-token";

export const authPlugin = new Elysia({
  name: "auth-plugin",
}).derive({ as: "scoped" }, async ({ request }) => {
  const authorization = request.headers.get("authorization");

  // Request tanpa Authorization tetap diperbolehkan.
  // Route yang membutuhkan authentication akan menolaknya.
  if (!authorization) {
    return { auth: null };
  }

  const parts = authorization.trim().split(/\s+/);

  // Format yang diterima: Bearer <token>
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
    return { auth: null };
  }

  const token = parts[1];
  const tokenHash = await hashSessionToken(token);

  const result = await authRepository.findActiveSessionByTokenHash(tokenHash);

  if (!result) {
    return { auth: null };
  }

  return {
    auth: {
      user: result.user,
      session: result.session,
    },
  };
});
