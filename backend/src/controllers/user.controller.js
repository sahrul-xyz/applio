import { Op } from "sequelize";
import { User, RefreshToken, sequelize } from "../models/index.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { sendSuccess, sendError } from "../utils/api-response.js";
import { clearRefreshCookie } from "../utils/cookie.js";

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
    const user = await User.findByPk(req.user.id);
    const valid = await comparePassword(current_password, user.password);
    if (!valid) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Current password is incorrect",
      });
    }

    const newHash = await hashPassword(new_password);
    await sequelize.transaction(async (transaction) => {
      await user.update({ password: newHash }, { transaction });
      await RefreshToken.update(
        { revoked_at: new Date() },
        {
          where: { user_id: user.id, revoked_at: { [Op.is]: null } },
          transaction,
        }
      );
    });

    clearRefreshCookie(res);

    return sendSuccess(res, {
      status: 200,
      message: "Password updated successfully",
    });
  } catch (error) {
    return next(error);
  }
}
