const ISO_OFFSET_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

export function hasIsoOffset(value) {
  return typeof value === "string" && ISO_OFFSET_PATTERN.test(value);
}

export function isValidTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function isoOffsetMinutes(value) {
  const suffix = value.slice(-6);
  if (suffix === "Z" || suffix === "z") return 0;
  const sign = suffix.startsWith("-") ? -1 : 1;
  const [hours, minutes] = suffix.slice(1).split(":").map(Number);
  return sign * (hours * 60 + minutes);
}

function timezoneOffsetMinutes(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset",
  }).formatToParts(date);
  const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const match = name.match(/^GMT([+-])(\d{2}):(\d{2})$/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

export function offsetMatchesTimezone(value, date, timeZone) {
  return isoOffsetMinutes(value) === timezoneOffsetMinutes(date, timeZone);
}
