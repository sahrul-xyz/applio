import { Application, Interview } from "../models/index.js";
import { sendSuccess, sendError } from "../utils/api-response.js";
import {
  deleteInterviewCalendarEvents,
  findGoogleConnection,
  isConnectionActive,
  syncInterviewCalendar,
} from "../services/calendar-sync.service.js";

function calendarError(res) {
  return sendError(res, {
    status: 502,
    code: "GOOGLE_CALENDAR_ERROR",
    message: "Google Calendar request failed. Please try again.",
  });
}

function notFound(res, message = "Interview not found") {
  return sendError(res, { status: 404, code: "NOT_FOUND", message });
}

const ownedApplication = {
  model: Application,
  attributes: [],
  where: {},
  required: true,
};

async function findOwnedInterview(req) {
  return Interview.findOne({
    where: { id: req.params.id },
    include: [
      {
        ...ownedApplication,
        where: { user_id: req.user.id },
      },
    ],
  });
}

export async function listInterviews(req, res, next) {
  try {
    const { page, limit, application_id, sortBy, sortOrder } = req.validatedQuery;
    const where = {};
    if (application_id) {
      const application = await Application.findOne({
        where: { id: application_id, user_id: req.user.id },
      });
      if (!application) return notFound(res, "Application not found");
      where.application_id = application.id;
    }

    const { rows, count } = await Interview.findAndCountAll({
      where,
      include: [
        {
          ...ownedApplication,
          where: { user_id: req.user.id },
        },
      ],
      order: [
        [sortBy, sortOrder],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
      distinct: true,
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

export async function getInterview(req, res, next) {
  try {
    const interview = await findOwnedInterview(req);
    if (!interview) return notFound(res);

    return sendSuccess(res, { status: 200, message: "Request successful", data: interview });
  } catch (error) {
    return next(error);
  }
}

export async function createInterview(req, res, next) {
  try {
    const application = await Application.findOne({
      where: { id: req.body.application_id, user_id: req.user.id },
    });
    if (!application) return notFound(res, "Application not found");

    const interview = await Interview.create({
      application_id: application.id,
      interview_date: new Date(req.body.interview_date),
      duration_minutes: req.body.duration_minutes,
      timezone: req.body.timezone,
      interview_type: req.body.interview_type,
      location: req.body.location ?? null,
      meeting_url: req.body.meeting_url ?? null,
      notes: req.body.notes ?? null,
      google_event_id: null,
      calendar_sync_status: "not_connected",
      last_calendar_sync_at: null,
      calendar_sync_error: null,
    });

    await syncInterviewCalendar(interview, application);

    return sendSuccess(res, {
      status: 201,
      message: "Interview created successfully",
      data: interview,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateInterview(req, res, next) {
  try {
    const interview = await findOwnedInterview(req);
    if (!interview) return notFound(res);

    if (Number(req.body.application_id) !== Number(interview.application_id)) {
      return sendError(res, {
        status: 422,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        errors: [
          {
            field: "application_id",
            message: "Application cannot be changed on update",
          },
        ],
      });
    }

    await interview.update({
      interview_date: new Date(req.body.interview_date),
      duration_minutes: req.body.duration_minutes,
      timezone: req.body.timezone,
      interview_type: req.body.interview_type,
      location: req.body.location ?? null,
      meeting_url: req.body.meeting_url ?? null,
      notes: req.body.notes ?? null,
    });

    const application = await Application.findOne({
      where: { id: interview.application_id, user_id: req.user.id },
    });
    await syncInterviewCalendar(interview, application);

    return sendSuccess(res, {
      status: 200,
      message: "Interview updated successfully",
      data: interview,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteInterview(req, res, next) {
  try {
    const interview = await findOwnedInterview(req);
    if (!interview) return notFound(res);

    try {
      await deleteInterviewCalendarEvents(req.user.id, [interview]);
    } catch {
      return calendarError(res);
    }

    await interview.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function syncInterview(req, res, next) {
  try {
    const interview = await findOwnedInterview(req);
    if (!interview) return notFound(res);

    const connection = await findGoogleConnection(req.user.id);
    if (!isConnectionActive(connection)) {
      return sendError(res, {
        status: 409,
        code: "GOOGLE_NOT_CONNECTED",
        message: "Google Calendar is not connected",
      });
    }

    const application = await Application.findOne({
      where: { id: interview.application_id, user_id: req.user.id },
    });
    await syncInterviewCalendar(interview, application);

    if (interview.calendar_sync_status === "failed") return calendarError(res);

    return sendSuccess(res, {
      status: 200,
      message: "Interview synced successfully",
      data: interview,
    });
  } catch (error) {
    return next(error);
  }
}
