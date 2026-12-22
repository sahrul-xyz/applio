import { Op } from "sequelize";
import { Application, GoogleCalendarConnection, Interview } from "../models/index.js";
import { decryptGoogleToken, encryptGoogleToken } from "../utils/google-token.js";
import * as googleCalendar from "./google-calendar.service.js";

const SYNC_ERROR_MESSAGE = "Google Calendar request failed. Please try again.";

export function isConnectionActive(connection) {
  return connection?.connection_status === "connected";
}

export async function findGoogleConnection(userId) {
  return GoogleCalendarConnection.findOne({ where: { user_id: userId } });
}

async function getAccessToken(connection) {
  try {
    const refreshToken = decryptGoogleToken(connection.refresh_token_encrypted);
    return await googleCalendar.refreshAccessToken(refreshToken);
  } catch (error) {
    if (error.code === "invalid_grant") {
      connection.connection_status = "revoked";
      await connection.save();
    }
    throw error;
  }
}

export async function syncInterviewCalendar(interview, application) {
  const connection = await findGoogleConnection(application.user_id);
  if (!isConnectionActive(connection)) {
    await interview.update({
      calendar_sync_status: "not_connected",
      calendar_sync_error: null,
    });
    return interview;
  }

  await interview.update({
    calendar_sync_status: "pending",
    calendar_sync_error: null,
  });

  try {
    const accessToken = await getAccessToken(connection);
    let eventId = interview.google_event_id;

    if (eventId) {
      const result = await googleCalendar.updateEvent(accessToken, eventId, interview, application);
      if (result?.notFound) {
        const created = await googleCalendar.createEvent(accessToken, interview, application);
        eventId = created.id;
      }
    } else {
      const created = await googleCalendar.createEvent(accessToken, interview, application);
      eventId = created.id;
    }

    await interview.update({
      google_event_id: eventId,
      calendar_sync_status: "synced",
      last_calendar_sync_at: new Date(),
      calendar_sync_error: null,
    });
  } catch (error) {
    await interview.update({
      calendar_sync_status: "failed",
      calendar_sync_error: SYNC_ERROR_MESSAGE,
    });
  }

  return interview;
}

export async function deleteInterviewCalendarEvents(userId, interviews) {
  const connection = await findGoogleConnection(userId);
  if (!isConnectionActive(connection)) return;

  const events = interviews.filter((interview) => interview.google_event_id);
  if (events.length === 0) return;

  const accessToken = await getAccessToken(connection);
  for (const interview of events) {
    await googleCalendar.deleteEvent(accessToken, interview.google_event_id);
  }
}

export async function connectGoogleAccount(
  { userId, googleSubject, googleEmail, refreshToken, scopes },
  { transaction } = {}
) {
  const lock = transaction?.LOCK?.UPDATE;
  const conflict = await GoogleCalendarConnection.findOne({
    where: { google_subject: googleSubject, user_id: { [Op.ne]: userId } },
    transaction,
    lock,
  });
  if (conflict) {
    const error = new Error("Google account already connected");
    error.code = "GOOGLE_ACCOUNT_ALREADY_CONNECTED";
    throw error;
  }

  const existing = await GoogleCalendarConnection.findOne({
    where: { user_id: userId },
    transaction,
    lock,
  });

  if (!existing || existing.google_subject !== googleSubject) {
    const applications = await Application.findAll({
      attributes: ["id"],
      where: { user_id: userId },
      transaction,
    });
    if (applications.length > 0) {
      await Interview.update(
        {
          google_event_id: null,
          calendar_sync_status: "not_connected",
          last_calendar_sync_at: null,
          calendar_sync_error: null,
        },
        {
          where: {
            application_id: { [Op.in]: applications.map((application) => application.id) },
          },
          transaction,
        }
      );
    }
  }

  const connectionData = {
    google_subject: googleSubject,
    google_email: googleEmail,
    refresh_token_encrypted: encryptGoogleToken(refreshToken),
    granted_scopes: scopes,
    connection_status: "connected",
    connected_at: new Date(),
  };

  if (existing) {
    return existing.update(connectionData, { transaction });
  }
  return GoogleCalendarConnection.create(
    { user_id: userId, ...connectionData },
    { transaction }
  );
}

export async function revokeGoogleConnection(connection) {
  try {
    const refreshToken = decryptGoogleToken(connection.refresh_token_encrypted);
    await googleCalendar.revokeToken(refreshToken);
  } catch {
    // Local credentials are removed even if remote revocation fails.
  }
}
