import { t } from "elysia";

export const createGuestSchema = t.Object({
  guestId: t.String({
    format: "uuid",
  }),
});

export const upgradeGuestSchema = t.Object({
  email: t.String({
    minLength: 1,
    maxLength: 320,
  }),
  password: t.String({
    minLength: 8,
    maxLength: 128,
  }),
});

export const loginSchema = t.Object({
  email: t.String({
    minLength: 1,
    maxLength: 320,
  }),
  password: t.String({
    minLength: 1,
    maxLength: 128,
  }),
});
