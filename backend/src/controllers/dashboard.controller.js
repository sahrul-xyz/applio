import { Op, fn, col } from "sequelize";
import { Application, Interview } from "../models/index.js";
import { APPLICATION_STATUSES } from "../models/application.model.js";
import { sendSuccess } from "../utils/api-response.js";

const ownedApplicationInclude = (userId, attributes = []) => ({
  model: Application,
  attributes,
  where: { user_id: userId },
  required: true,
});

export async function getSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const [totalApplications, activeApplications, totalInterviews, totalOffers, totalRejections] =
      await Promise.all([
        Application.count({ where: { user_id: userId } }),
        Application.count({
          where: { user_id: userId, status: { [Op.in]: ["Wishlist", "Applied", "Interview"] } },
        }),
        Interview.count({ include: [ownedApplicationInclude(userId)] }),
        Application.count({ where: { user_id: userId, status: "Offered" } }),
        Application.count({ where: { user_id: userId, status: "Rejected" } }),
      ]);

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: {
        total_applications: totalApplications,
        active_applications: activeApplications,
        total_interviews: totalInterviews,
        total_offers: totalOffers,
        total_rejections: totalRejections,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getStatusDistribution(req, res, next) {
  try {
    const rows = await Application.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      where: { user_id: req.user.id },
      group: ["status"],
      raw: true,
    });

    const counts = new Map(APPLICATION_STATUSES.map((status) => [status, 0]));
    for (const row of rows) {
      if (counts.has(row.status)) counts.set(row.status, Number(row.count));
    }
    const total = [...counts.values()].reduce((sum, value) => sum + value, 0);

    const distribution = APPLICATION_STATUSES.map((status) => {
      const count = counts.get(status);
      const percentage = total === 0 ? 0 : Number(((count / total) * 100).toFixed(2));
      return { status, count, percentage };
    });

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: { total, distribution },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getUpcomingInterviews(req, res, next) {
  try {
    const { limit } = req.validatedQuery;
    const rows = await Interview.findAll({
      where: { interview_date: { [Op.gte]: new Date() } },
      include: [
        ownedApplicationInclude(req.user.id, ["company_name", "job_position"]),
      ],
      order: [
        ["interview_date", "ASC"],
        ["id", "ASC"],
      ],
      limit,
    });

    const data = rows.map((row) => ({
      id: Number(row.id),
      application_id: Number(row.application_id),
      company_name: row.Application.company_name,
      job_position: row.Application.job_position,
      interview_date: row.interview_date,
      duration_minutes: row.duration_minutes,
      timezone: row.timezone,
      interview_type: row.interview_type,
      location: row.location,
      meeting_url: row.meeting_url,
      calendar_sync_status: row.calendar_sync_status,
    }));

    return sendSuccess(res, { status: 200, message: "Request successful", data });
  } catch (error) {
    return next(error);
  }
}
