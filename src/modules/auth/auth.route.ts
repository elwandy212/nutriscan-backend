import { Elysia } from "elysia";
import { authPlugin } from "../../plugins/auth.plugin";
import {
  successResponse,
  errorResponse,
} from "../../shared/utils/api-response";
import { authService } from "./auth.service";
import {
  createGuestSchema,
  loginSchema,
  upgradeGuestSchema,
} from "./auth.schema";
import { hasPostgresErrorCode } from "../../shared/utils/postgres-error";

export const authRoute = new Elysia({
  prefix: "/auth",
})
  .use(authPlugin)
  .get("/me", ({ auth, set }) => {
    if (!auth) {
      set.status = 401;

      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    return successResponse({
      user: auth.user,
      session: {
        expiresAt: auth.session.expiresAt,
      },
    });
  })
  .post(
    "/guest",
    async ({ body, set }) => {
      try {
        const result = await authService.createGuest(body.guestId);

        set.status = 201;

        return successResponse({
          user: result.user,
          session: {
            expiresAt: result.session.expiresAt,
          },
          token: result.token,
        });
      } catch (error) {
        if (hasPostgresErrorCode(error, "23505")) {
          set.status = 409;

          return errorResponse(
            "GUEST_ALREADY_EXISTS",
            "This guest account already exists",
          );
        }

        throw error;
      }
    },
    {
      body: createGuestSchema,
    },
  )
  .post("/logout", async ({ auth, set }) => {
    if (!auth) {
      set.status = 401;

      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    await authService.revokeSession(auth.session.id);

    return successResponse({
      message: "Successfully logged out",
    });
  })
  .post(
    "/upgrade",
    async ({ auth, body, set }) => {
      if (!auth) {
        set.status = 401;

        return errorResponse("UNAUTHORIZED", "Authentication required");
      }

      try {
        const user = await authService.upgradeGuest({
          userId: auth.user.id,
          email: body.email,
          password: body.password,
        });

        if (!user) {
          set.status = 409;

          return errorResponse(
            "ACCOUNT_NOT_GUEST",
            "This account is not eligible for guest upgrade",
          );
        }

        return successResponse({
          user,
          session: {
            expiresAt: auth.session.expiresAt,
          },
        });
      } catch (error) {
        if (error instanceof Error && error.message === "INVALID_EMAIL") {
          set.status = 400;

          return errorResponse("INVALID_EMAIL", "Email format is invalid");
        }

        if (hasPostgresErrorCode(error, "23505")) {
          set.status = 409;

          return errorResponse(
            "EMAIL_ALREADY_EXISTS",
            "This email is already registered",
          );
        }

        throw error;
      }
    },
    {
      body: upgradeGuestSchema,
    },
  )
  .post(
    "/login",
    async ({ body, set }) => {
      const result = await authService.login({
        email: body.email,
        password: body.password,
      });

      if (!result) {
        set.status = 401;

        return errorResponse(
          "INVALID_CREDENTIALS",
          "Email or password is incorrect",
        );
      }

      set.status = 200;

      return successResponse({
        user: result.user,
        session: {
          expiresAt: result.session.expiresAt,
        },
        token: result.token,
      });
    },
    {
      body: loginSchema,
    },
  );
