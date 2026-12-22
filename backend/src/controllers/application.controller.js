import { Op } from "sequelize";
import {
  Application,
  ApplicationStatusHistory,
  Interview,
  sequelize,
} from "../models/index.js";
import { sendSuccess, sendError } from "../utils/api-response.js";
import { deleteInterviewCalendarEvents } from "../services/calendar-sync.service.js";

function notFound(res) {
  return sendError(res, {
    status: 404,
    code: "NOT_FOUND",
    message: "Application not found",
  });
}

async function findOwnedApplication(req) {
  return Application.findOne({
    where: { id: req.params.id, user_id: req.user.id },
  });
}

export async function createApplication(req, res, next) {
  try {
    const application = await sequelize.transaction(async (transaction) => {
      const created = await Application.create(
        { ...req.body, user_id: req.user.id, status: "Wishlist" },
        { transaction }
      );
      await ApplicationStatusHistory.create(
        {
          application_id: created.id,
          old_status: null,
          new_status: "Wishlist",
        },
        { transaction }
      );
      return created;
    });

    return sendSuccess(res, {
      status: 201,
      message: "Application created successfully",
      data: application,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listApplications(req, res, next) {
  try {
    const { search, status, job_type, page, limit, sortBy, sortOrder } =
      req.validatedQuery;

    const where = { user_id: req.user.id };
    if (search) {
      where[Op.or] = [
        { company_name: { [Op.like]: `%${search}%` } },
        { job_position: { [Op.like]: `%${search}%` } },
      ];
    }
    if (status) where.status = status;
    if (job_type) where.job_type = job_type;

    const { rows, count } = await Application.findAndCountAll({
      where,
      order: [
        [sortBy, sortOrder],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
    });

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: rows,
      meta: {
        currentPage: page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req);
    if (!application) return notFound(res);

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: application,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req);
    if (!application) return notFound(res);

    const {
      company_name,
      job_position,
      job_type,
      location = null,
      salary_min = null,
      salary_max = null,
      application_date,
      job_url = null,
      description = null,
    } = req.body;

    await application.update({
      company_name,
      job_position,
      job_type,
      location,
      salary_min,
      salary_max,
      application_date,
      job_url,
      description,
    });

    return sendSuccess(res, {
      status: 200,
      message: "Application updated successfully",
      data: application,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req);
    if (!application) return notFound(res);

    const interviews = await Interview.findAll({
      where: { application_id: application.id },
    });
    try {
      await deleteInterviewCalendarEvents(req.user.id, interviews);
    } catch {
      return sendError(res, {
        status: 502,
        code: "GOOGLE_CALENDAR_ERROR",
        message: "Google Calendar request failed. Please try again.",
      });
    }

    await application.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const application = await findOwnedApplication(req);
    if (!application) return notFound(res);

    const oldStatus = application.status;
    const newStatus = req.body.status;

    if (oldStatus !== newStatus) {
      await sequelize.transaction(async (transaction) => {
        await application.update({ status: newStatus }, { transaction });
        await ApplicationStatusHistory.create(
          {
            application_id: application.id,
            old_status: oldStatus,
            new_status: newStatus,
          },
          { transaction }
        );
      });
    }

    return sendSuccess(res, {
      status: 200,
      message: "Application status updated successfully",
      data: {
        application_id: Number(application.id),
        old_status: oldStatus,
        new_status: newStatus,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getHistory(req, res, next) {
  try {
    const application = await findOwnedApplication(req);
    if (!application) return notFound(res);

    const history = await ApplicationStatusHistory.findAll({
      where: { application_id: application.id },
      order: [
        ["changed_at", "DESC"],
        ["id", "DESC"],
      ],
    });

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: history,
    });
  } catch (error) {
    return next(error);
  }
}
