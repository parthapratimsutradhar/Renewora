export function parseDateAndTime(value: string): { date: string; time: string } {
  if (!value) return { date: "", time: "" };
  if (value.includes("T")) {
    const [d, t] = value.split("T");
    return { date: d, time: t ? t.slice(0, 5) : "" };
  }
  return { date: value, time: "" };
}

export function combineDateAndTime(date: string, time?: string): string {
  if (!date) return "";
  if (!time) return date;
  return `${date}T${time.slice(0, 5)}`;
}

export function formatDateOnly(dateStr: string): string {
  if (!dateStr) return "Select a date";
  const { date } = parseDateAndTime(dateStr);
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const d = new Date(year, month - 1, day, 12, 0, 0);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(dateTimeStr: string): string {
  if (!dateTimeStr) return "—";
  const { date, time } = parseDateAndTime(dateTimeStr);
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return dateTimeStr;

  let hours = 12;
  let minutes = 0;
  if (time) {
    const [h, m] = time.split(":").map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      hours = h;
      minutes = m;
    }
  }

  const d = new Date(year, month - 1, day, hours, minutes, 0);
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);

  if (time) {
    const formattedTime = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d);
    return `${formattedDate} · ${formattedTime}`;
  }

  return formattedDate;
}

export function daysUntil(dateTimeStr: string): number {
  if (!dateTimeStr) return 0;
  const { date } = parseDateAndTime(dateTimeStr);
  const todayOnly = new Date().toISOString().slice(0, 10);
  return Math.ceil(
    (new Date(`${date}T12:00:00`).getTime() - new Date(`${todayOnly}T12:00:00`).getTime()) / 86400000
  );
}

/**
 * Formats relative duration in day, week, month, year format
 * e.g. "Today", "in 3 days", "in 2 weeks", "in 1 mo, 2 wk", "in 1 year, 2 mo"
 * or "2 weeks overdue"
 */
export function formatRelativeRenewal(days: number): string {
  if (days === 0) return "Today";

  const isOverdue = days < 0;
  const absDays = Math.abs(days);
  let text = "";

  if (absDays === 1) {
    text = "1 day";
  } else if (absDays < 7) {
    text = `${absDays} days`;
  } else if (absDays < 30) {
    const weeks = Math.floor(absDays / 7);
    const remDays = absDays % 7;
    if (remDays === 0) {
      text = `${weeks} week${weeks > 1 ? "s" : ""}`;
    } else {
      text = `${weeks} week${weeks > 1 ? "s" : ""}, ${remDays} day${remDays > 1 ? "s" : ""}`;
    }
  } else if (absDays < 365) {
    const months = Math.floor(absDays / 30);
    const remDays = absDays % 30;
    const weeks = Math.floor(remDays / 7);
    if (weeks === 0) {
      text = `${months} month${months > 1 ? "s" : ""}`;
    } else {
      text = `${months} month${months > 1 ? "s" : ""}, ${weeks} week${weeks > 1 ? "s" : ""}`;
    }
  } else {
    const years = Math.floor(absDays / 365);
    const remDays = absDays % 365;
    const months = Math.floor(remDays / 30);
    if (months === 0) {
      text = `${years} year${years > 1 ? "s" : ""}`;
    } else {
      text = `${years} year${years > 1 ? "s" : ""}, ${months} month${months > 1 ? "s" : ""}`;
    }
  }

  return isOverdue ? `${text} overdue` : `in ${text}`;
}
