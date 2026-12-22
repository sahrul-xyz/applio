import { createHash, randomBytes } from "node:crypto";
import { OAuthState, sequelize } from "../models/index.js";
import { env } from "../config/environment.js";
import { sendError, sendSuccess } from "../utils/api-response.js";
import * as googleCalendar from "../services/google-calendar.service.js";
import {
  connectGoogleAccount,
  findGoogleConnection,
  revokeGoogleConnection,
} from "../services/calendar-sync.service.js";

const STATE_TTL_MS = 10 * 60 * 1000;

function hashState(value) {
  return createHash("sha256").update(value).digest("hex");
}

function redirectToSettings(res, status) {
  return res.redirect(302, `${env.clientUrl}/settings/calendar?status=${status}`);
}

function connectionResponse(connection) {
  if (!connection) {
    return {
      connection_status: "not_connected",
      google_email: null,
      connected_at: null,
      updated_at: null,
    };
  }
  return {
    connection_status: connection.connection_status,
    google_email: connection.google_email,
    connected_at: connection.connected_at,
    updated_at: connection.updated_at,
  };
}

export async function getStatus(req, res, next) {
  try {
    const connection = await findGoogleConnection(req.user.id);
    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: connectionResponse(connection),
    });
  } catch (error) {
    return next(error);
  }
}

export async function connect(req, res, next) {
  try {
    const state = randomBytes(32).toString("hex");
    await OAuthState.create({
      user_id: req.user.id,
      state_hash: hashState(state),
      expires_at: new Date(Date.now() + STATE_TTL_MS),
    });
    const authorizationUrl = googleCalendar.buildAuthorizationUrl(state);
    return sendSuccess(res, {
      status: 200,
      message: "Authorization URL generated",
      data: { authorization_url: authorizationUrl },
    });
  } catch (error) {
    return next(error);
  }
}

export async function callback(req, res, next) {
  try {
    const { code, state, error: googleError } = req.query;
    if (!state) {
      return sendError(res, {
        status: 400,
        code: "BAD_REQUEST",
        message: "Invalid or expired OAuth state",
      });
    }

    const oauthState = await OAuthState.findOne({
      where: { state_hash: hashState(String(state)) },
    });
    const now = new Date();
    if (
      !oauthState ||
      oauthState.used_at ||
      new Date(oauthState.expires_at).getTime() <= now.getTime()
    ) {
      return sendError(res, {
        status: 400,
        code: "BAD_REQUEST",
        message: "Invalid or expired OAuth state",
      });
    }

    if (googleError) {
      await oauthState.update({ used_at: new Date() });
      return redirectToSettings(res, "denied");
    }

    if (!code) {
      await oauthState.update({ used_at: new Date() });
      return redirectToSettings(res, "error");
    }

    let googleAccount;
    try {
      googleAccount = await googleCalendar.exchangeAuthorizationCode(String(code));
    } catch (error) {
      await oauthState.update({ used_at: new Date() }).catch(() => {});
      return redirectToSettings(res, "error");
    }

    try {
      await sequelize.transaction(async (transaction) => {
        await oauthState.update({ used_at: new Date() }, { transaction });
        await connectGoogleAccount(
          {
            userId: oauthState.user_id,
            googleSubject: googleAccount.subject,
            googleEmail: googleAccount.email,
            refreshToken: googleAccount.refreshToken,
            scopes: googleAccount.scopes,
          },
          { transaction }
        );
      });
    } catch (error) {
      await oauthState.update({ used_at: new Date() }).catch(() => {});
      if (
        error.code === "GOOGLE_ACCOUNT_ALREADY_CONNECTED" ||
        error.name === "SequelizeUniqueConstraintError"
      ) {
        return redirectToSettings(res, "conflict");
      }
      return redirectToSettings(res, "error");
    }

    return redirectToSettings(res, "success");
  } catch (error) {
    return next(error);
  }
}

export async function disconnect(req, res, next) {
  try {
    const connection = await findGoogleConnection(req.user.id);
    if (!connection) return res.status(204).send();

    await revokeGoogleConnection(connection);
    await connection.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
