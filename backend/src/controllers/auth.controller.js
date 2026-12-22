import { Account } from "../models/index.js";
import { sendSuccess } from "../utils/api-response.js";

export async function me(req, res, next) {
  try {
    const account = await Account.findOne({
      where: { user_id: req.user.id, provider_id: "credential" },
    });
    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: {
        ...req.user.toJSON(),
        password: undefined,
        has_password: Boolean(account?.password),
      },
    });
  } catch (error) {
    return next(error);
  }
}
