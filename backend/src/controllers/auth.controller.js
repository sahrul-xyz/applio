import { Op } from "sequelize";
import { User, RefreshToken, sequelize } from "../models/index.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getTokenExpiresAt,
  hashToken,
} from "../utils/jwt.js";
import { sendSuccess, sendError } from "../utils/api-response.js";
import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
  clearRefreshCookie,
} from "../utils/cookie.js";

function setRefreshCookie(res, token) {
  const expiresAt = getTokenExpiresAt(token);
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieOptions(),
    maxAge: expiresAt.getTime() - Date.now(),
  });
}

async function issueRefreshToken(userId, transaction) {
  const token = signRefreshToken(userId);
  await RefreshToken.create(
    {
      user_id: userId,
      token_hash: hashToken(token),
      expires_at: getTokenExpiresAt(token),
    },
    { transaction }
  );
  return token;
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return sendError(res, {
        status: 409,
        code: "DUPLICATE_EMAIL",
        message: "Email already registered",
      });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, password: passwordHash });
    return sendSuccess(res, {
      status: 201,
      message: "Registration successful",
      data: { id: Number(user.id), name: user.name, email: user.email },
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return sendError(res, {
        status: 409,
        code: "DUPLICATE_EMAIL",
        message: "Email already registered",
      });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    const valid = user ? await comparePassword(password, user.password) : false;
    if (!valid) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    const accessToken = signAccessToken(Number(user.id));
    const refreshToken = await issueRefreshToken(Number(user.id));
    setRefreshCookie(res, refreshToken);

    return sendSuccess(res, {
      status: 200,
      message: "Login successful",
      data: {
        user: {
          id: Number(user.id),
          name: user.name,
          email: user.email,
          about: user.about ?? null,
          interests: user.interests,
          education: user.education,
          skills: user.skills,
          created_at: user.created_at,
        },
        accessToken,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired refresh token",
      });
    }

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired refresh token",
      });
    }

    const tokenHash = hashToken(token);
    const stored = await RefreshToken.findOne({ where: { token_hash: tokenHash } });
    if (
      !stored ||
      stored.revoked_at !== null ||
      Number(stored.user_id) !== Number(payload.userId) ||
      new Date(stored.expires_at).getTime() <= Date.now()
    ) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired refresh token",
      });
    }

    const user = await User.findByPk(payload.userId);
    if (!user) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired refresh token",
      });
    }

    const newRefreshToken = await sequelize.transaction(async (transaction) => {
      await stored.update({ revoked_at: new Date() }, { transaction });
      return issueRefreshToken(Number(user.id), transaction);
    });

    setRefreshCookie(res, newRefreshToken);
    return sendSuccess(res, {
      status: 200,
      message: "Token refreshed successfully",
      data: { accessToken: signAccessToken(Number(user.id)) },
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      await RefreshToken.update(
        { revoked_at: new Date() },
        { where: { token_hash: hashToken(token), revoked_at: { [Op.is]: null } } }
      );
    }
    clearRefreshCookie(res);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res) {
  return sendSuccess(res, {
    status: 200,
    message: "Request successful",
    data: req.user,
  });
}
