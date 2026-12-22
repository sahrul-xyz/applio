import { fromNodeHeaders } from "better-auth/node";
import { Op } from "sequelize";
import { User, Account } from "../models/index.js";
import { auth } from "../config/auth.js";
import { sendSuccess, sendError } from "../utils/api-response.js";

export async function updateMe(req, res, next) {
  try {
    const { name, email, about, interests, education, skills } = req.body;
    const conflict = await User.findOne({
      where: { email, id: { [Op.ne]: req.user.id } },
    });
    if (conflict) {
      return sendError(res, {
        status: 409,
        code: "DUPLICATE_EMAIL",
        message: "Email already registered",
      });
    }

    const updates = { name, email };
    if (about !== undefined) updates.about = about || null;
    if (interests !== undefined) updates.interests = interests ?? [];
    if (education !== undefined) updates.education = education;
    if (skills !== undefined) updates.skills = skills ?? [];

    await req.user.update(updates);
    return sendSuccess(res, {
      status: 200,
      message: "Profile updated successfully",
      data: req.user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;
    const credential = await Account.findOne({
      where: { user_id: req.user.id, provider_id: "credential" },
    });
    const headers = fromNodeHeaders(req.headers);

    if (!credential?.password) {
      await auth.api.setPassword({ headers, body: { newPassword: new_password } });
    } else {
      if (!current_password) {
        return sendError(res, {
          status: 401,
          code: "UNAUTHORIZED",
          message: "Current password is incorrect",
        });
      }
      try {
        await auth.api.changePassword({
          headers,
          body: {
            currentPassword: current_password,
            newPassword: new_password,
            revokeOtherSessions: true,
          },
        });
      } catch (error) {
        if (error?.body?.code === "INVALID_PASSWORD" || error?.code === "INVALID_PASSWORD") {
          return sendError(res, {
            status: 401,
            code: "UNAUTHORIZED",
            message: "Current password is incorrect",
          });
        }
        throw error;
      }
    }

    return sendSuccess(res, {
      status: 200,
      message: "Password updated successfully",
    });
  } catch (error) {
    return next(error);
  }
}
