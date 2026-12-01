export const TIME_ZONES = [
  { id: "America/New_York", label: "Eastern time" },
  { id: "America/Chicago", label: "Central time" },
  { id: "America/Denver", label: "Mountain time" },
  { id: "America/Phoenix", label: "Arizona time" },
  { id: "America/Los_Angeles", label: "Pacific time" },
  { id: "America/Anchorage", label: "Alaska time" },
  { id: "Pacific/Honolulu", label: "Hawaii time" },
] as const;

export type TimeZoneId = (typeof TIME_ZONES)[number]["id"];

const ZONE_IDS = new Set<string>(TIME_ZONES.map((zone) => zone.id));

export function isTimeZone(value: string): value is TimeZoneId {
  return ZONE_IDS.has(value);
}

function partsOf(instant: Date, timeZone: string, withSeconds = false) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" as const } : {}),
  }).formatToParts(instant);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  let hour = pick("hour");
  if (hour === "24") hour = "00";
  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
    hour: hour.padStart(2, "0"),
    minute: pick("minute").padStart(2, "0"),
    second: pick("second") || "00",
  };
}

export function wallParts(iso: string | null, timeZone: string): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return { date: "", time: "" };
  const p = partsOf(instant, timeZone);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

function offsetMs(instant: Date, timeZone: string): number {
  const p = partsOf(instant, timeZone, true);
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return asUtc - instant.getTime();
}

function numbers(value: string, sep: string): number[] {
  return value.split(sep).map(Number);
}

export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [year = 0, month = 1, day = 1] = numbers(date, "-");
  const [hour = 0, minute = 0] = numbers(time, ":");
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const first = offsetMs(utcGuess, timeZone);
  const adjusted = new Date(utcGuess.getTime() - first);
  const second = offsetMs(adjusted, timeZone);
  if (second !== first) return new Date(utcGuess.getTime() - second);
  return adjusted;
}

/** Turns a date + clock time in the host's timezone into an exact moment, or null if invalid. */
export function parseWall(date: string, time: string, timeZone: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const [, month = 0, day = 0] = numbers(date, "-");
  const [hour = 0, minute = 0] = numbers(time, ":");
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const utc = zonedToUtc(date, time, timeZone);
  const back = wallParts(utc.toISOString(), timeZone);
  if (back.date !== date || back.time !== time) return null;
  return utc;
}

export function scheduleParts(event: {
  startsAt: string | null;
  endsAt: string | null;
  timeZone: string;
}): { date: string; time: string } | null {
  if (!event.startsAt) return null;
  const start = new Date(event.startsAt);
  if (Number.isNaN(start.getTime())) return null;
  const zone = event.timeZone;
  const dateText = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(start);
  const clock = (instant: Date) =>
    new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(instant);
  const zoneName =
    new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" })
      .formatToParts(start)
      .find((part) => part.type === "timeZoneName")?.value ?? "";
  const suffix = zoneName ? ` ${zoneName}` : "";
  if (!event.endsAt) return { date: dateText, time: `${clock(start)}${suffix}` };
  const end = new Date(event.endsAt);
  if (Number.isNaN(end.getTime())) return { date: dateText, time: `${clock(start)}${suffix}` };
  const sameDay = wallParts(start.toISOString(), zone).date === wallParts(end.toISOString(), zone).date;
  if (sameDay) return { date: dateText, time: `${clock(start)} – ${clock(end)}${suffix}` };
  const endDate = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(end);
  return { date: dateText, time: `${clock(start)} – ${endDate}, ${clock(end)}${suffix}` };
}

export function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
