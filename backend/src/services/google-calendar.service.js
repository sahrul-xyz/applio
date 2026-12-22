import { env } from "../config/environment.js";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const CALENDAR_EVENTS_URL =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.events",
];

export class GoogleCalendarError extends Error {
  constructor(message, { code = "GOOGLE_CALENDAR_ERROR", status } = {}) {
    super(message);
    this.name = "GoogleCalendarError";
    this.code = code;
    this.status = status;
  }
}

function ensureConfigured() {
  if (!env.googleClientId || !env.googleClientSecret) {
    throw new GoogleCalendarError("Google Calendar is not configured");
  }
}

function decodeIdToken(idToken) {
  const payload = String(idToken).split(".")[1];
  if (!payload) throw new GoogleCalendarError("Google account information is missing");
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}

async function googleRequest(url, options = {}, { allowNotFound = false } = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new GoogleCalendarError("Google Calendar request failed. Please try again.");
  }

  if (allowNotFound && response.status === 404) return { notFound: true };

  if (!response.ok) {
    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    const error = new GoogleCalendarError(
      "Google Calendar request failed. Please try again.",
      { status: response.status }
    );
    if (body?.error === "invalid_grant") error.code = "invalid_grant";
    throw error;
  }

  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function buildAuthorizationUrl(state) {
  ensureConfigured();
  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: env.googleRedirectUri,
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

export async function exchangeAuthorizationCode(code) {
  ensureConfigured();
  const body = new URLSearchParams({
    code,
    client_id: env.googleClientId,
    client_secret: env.googleClientSecret,
    redirect_uri: env.googleRedirectUri,
    grant_type: "authorization_code",
  });
  const token = await googleRequest(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!token?.refresh_token) {
    throw new GoogleCalendarError("Google did not return a refresh token. Please reconnect.");
  }

  const claims = decodeIdToken(token.id_token);
  if (!claims.sub || !claims.email) {
    throw new GoogleCalendarError("Google account information is missing");
  }

  return {
    refreshToken: token.refresh_token,
    scopes: token.scope || GOOGLE_SCOPES.join(" "),
    subject: claims.sub,
    email: claims.email,
  };
}

export async function refreshAccessToken(refreshToken) {
  ensureConfigured();
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: env.googleClientId,
    client_secret: env.googleClientSecret,
    grant_type: "refresh_token",
  });
  const token = await googleRequest(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!token?.access_token) {
    throw new GoogleCalendarError("Google Calendar request failed. Please try again.");
  }
  return token.access_token;
}

export async function revokeToken(refreshToken) {
  const body = new URLSearchParams({ token: refreshToken });
  try {
    await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  } catch {
    // Revoking remote access is best effort; local credentials are removed regardless.
  }
}

export function buildEventPayload(interview, application) {
  const start = new Date(interview.interview_date);
  const end = new Date(start.getTime() + Number(interview.duration_minutes) * 60_000);
  const description = [
    `Tipe: ${interview.interview_type}`,
    interview.notes,
    interview.meeting_url,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    summary: `Interview – ${application.company_name} – ${application.job_position}`,
    description: description || undefined,
    location: interview.location || undefined,
    start: {
      dateTime: start.toISOString(),
      timeZone: interview.timezone,
    },
    end: {
      dateTime: end.toISOString(),
      timeZone: interview.timezone,
    },
    reminders: {
      useDefault: false,
      overrides: [{ method: "popup", minutes: 1440 }],
    },
  };
}

function eventRequest(accessToken, { method = "POST", eventId, body, allowNotFound = false } = {}) {
  const url = eventId
    ? `${CALENDAR_EVENTS_URL}/${encodeURIComponent(eventId)}`
    : CALENDAR_EVENTS_URL;
  return googleRequest(
    url,
    {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
    { allowNotFound }
  );
}

export function createEvent(accessToken, interview, application) {
  return eventRequest(accessToken, { body: buildEventPayload(interview, application) });
}

export function updateEvent(accessToken, eventId, interview, application) {
  return eventRequest(accessToken, {
    method: "PUT",
    eventId,
    body: buildEventPayload(interview, application),
    allowNotFound: true,
  });
}

export function deleteEvent(accessToken, eventId) {
  return eventRequest(accessToken, { method: "DELETE", eventId, allowNotFound: true });
}
