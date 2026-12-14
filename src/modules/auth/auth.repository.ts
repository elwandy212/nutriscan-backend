import { db } from "../../db";
import { users, authSessions } from "../../db/schema";
import { eq, and, isNull, gt } from "drizzle-orm";

type CreateGuestWithSessionInput = {
  guestId: string;
  tokenHash: string;
  expiresAt: Date;
};

export const authRepository = {
  async createGuestWithSession(input: CreateGuestWithSessionInput) {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          guestId: input.guestId,
          accountType: "guest",
        })
        .returning({
          id: users.id,
          guestId: users.guestId,
          accountType: users.accountType,
          status: users.status,
          createdAt: users.createdAt,
        });

      if (!user) {
        throw new Error("Failed to create guest account");
      }

      const [session] = await tx
        .insert(authSessions)
        .values({
          userId: user.id,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        })
        .returning({
          id: authSessions.id,
          expiresAt: authSessions.expiresAt,
          createdAt: authSessions.createdAt,
        });

      if (!session) {
        throw new Error("Failed to create guest session");
      }

      return {
        user,
        session,
      };
    });
  },

  async findActiveSessionByTokenHash(tokenHash: string) {
    const now = new Date();

    const [result] = await db
      .select({
        session: {
          id: authSessions.id,
          userId: authSessions.userId,
          expiresAt: authSessions.expiresAt,
          revokedAt: authSessions.revokedAt,
        },
        user: {
          id: users.id,
          guestId: users.guestId,
          email: users.email,
          accountType: users.accountType,
          status: users.status,
        },
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, now),
          eq(users.status, "active"),
        ),
      )
      .limit(1);

    return result ?? null;
  },

  async revokeSession(sessionId: string) {
    const [session] = await db
      .update(authSessions)
      .set({
        revokedAt: new Date(),
      })
      .where(
        and(eq(authSessions.id, sessionId), isNull(authSessions.revokedAt)),
      )
      .returning({
        id: authSessions.id,
        revokedAt: authSessions.revokedAt,
      });

    return session ?? null;
  },

  async upgradeGuestAccount(input: {
    userId: string;
    email: string;
    passwordHash: string;
  }) {
    const [user] = await db
      .update(users)
      .set({
        email: input.email,
        passwordHash: input.passwordHash,
        accountType: "registered",
      })
      .where(
        and(
          eq(users.id, input.userId),
          eq(users.accountType, "guest"),
          eq(users.status, "active"),
        ),
      )
      .returning({
        id: users.id,
        guestId: users.guestId,
        email: users.email,
        accountType: users.accountType,
        status: users.status,
        createdAt: users.createdAt,
      });

    return user ?? null;
  },

  async findRegisteredUserByEmail(email: string) {
    const [user] = await db
      .select({
        id: users.id,
        guestId: users.guestId,
        email: users.email,
        passwordHash: users.passwordHash,
        accountType: users.accountType,
        status: users.status,
      })
      .from(users)
      .where(
        and(
          eq(users.email, email),
          eq(users.accountType, "registered"),
          eq(users.status, "active"),
        ),
      )
      .limit(1);

    return user ?? null;
  },

  async createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }) {
    const [session] = await db
      .insert(authSessions)
      .values({
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      })
      .returning({
        id: authSessions.id,
        expiresAt: authSessions.expiresAt,
        createdAt: authSessions.createdAt,
      });

    if (!session) {
      throw new Error("Failed to create session");
    }

    return session;
  },
};
