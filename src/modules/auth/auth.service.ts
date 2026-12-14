import { authRepository } from "./auth.repository";

import {
  generateSessionToken,
  hashSessionToken,
  calculateSessionExpiry,
} from "../../shared/utils/session-token";
import {
  isValidEmail,
  normalizeEmail,
} from "../../shared/utils/normalize-email";

export const authService = {
  async createGuest(guestId: string) {
    const token = generateSessionToken();
    const tokenHash = await hashSessionToken(token);
    const expiresAt = calculateSessionExpiry();

    const result = await authRepository.createGuestWithSession({
      guestId,
      tokenHash,
      expiresAt,
    });

    return {
      user: result.user,
      session: result.session,
      token,
    };
  },

  async revokeSession(sessionId: string) {
    return await authRepository.revokeSession(sessionId);
  },

  async upgradeGuest(input: {
    userId: string;
    email: string;
    password: string;
  }) {
    const email = normalizeEmail(input.email);

    if (!isValidEmail(email)) {
      throw new Error("INVALID_EMAIL");
    }

    const passwordHash = await Bun.password.hash(input.password);

    return await authRepository.upgradeGuestAccount({
      userId: input.userId,
      email,
      passwordHash,
    });
  },

  async login(input: { email: string; password: string }) {
    const email = normalizeEmail(input.email);

    if (!isValidEmail(email)) {
      return null;
    }

    const user = await authRepository.findRegisteredUserByEmail(email);

    // Gunakan pesan yang sama untuk email dan password yang salah.
    if (!user || !user.passwordHash) {
      return null;
    }

    const isPasswordValid = await Bun.password.verify(
      input.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      return null;
    }

    const token = generateSessionToken();
    const tokenHash = await hashSessionToken(token);
    const expiresAt = calculateSessionExpiry();

    const session = await authRepository.createSession({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    return {
      user: {
        id: user.id,
        guestId: user.guestId,
        email: user.email,
        accountType: user.accountType,
        status: user.status,
      },
      session,
      token,
    };
  },
};
