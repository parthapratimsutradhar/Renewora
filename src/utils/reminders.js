export function reminderTimestamp(subscription) {
  const reminder = subscription.reminder;
  if (!reminder) return null;

  const parseLocal = (value) => {
    const [date, time = "09:00"] = value.split("T");
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    return new Date(year, month - 1, day, hours || 0, minutes || 0).getTime();
  };

  if (reminder.mode === "specific") return parseLocal(reminder.remindAt);
  const target = new Date(parseLocal(subscription.renewalDate));
  if (reminder.offsetMonths) {
    target.setMonth(target.getMonth() - reminder.offsetMonths);
  } else {
    target.setTime(target.getTime() - reminder.offsetMinutes * 60_000);
  }
  return target.getTime();
}
