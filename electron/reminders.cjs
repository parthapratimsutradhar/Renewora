const MAX_TIMER_DELAY = 2147483647;

function createReminderScheduler({
  onReminder,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  now = Date.now,
}) {
  const timers = new Map();
  let generation = 0;

  const cancelAll = () => {
    generation += 1;
    for (const timer of timers.values()) clearTimer(timer);
    timers.clear();
  };

  const schedule = (reminders) => {
    if (!Array.isArray(reminders)) {
      throw new TypeError("Reminders must be an array");
    }

    const ids = new Set();
    for (const reminder of reminders) {
      if (
        !reminder ||
        typeof reminder.id !== "string" ||
        reminder.id.length === 0 ||
        !Number.isFinite(reminder.timestamp)
      ) {
        throw new TypeError("Each reminder requires a non-empty id and finite timestamp");
      }
      if (ids.has(reminder.id)) throw new Error(`Duplicate reminder id: ${reminder.id}`);
      ids.add(reminder.id);
    }

    cancelAll();
    const scheduledGeneration = generation;
    const scheduleOne = (reminder) => {
      const delay = reminder.timestamp - now();
      if (delay <= 0) return;
      const timer = setTimer(() => {
        if (scheduledGeneration !== generation) return;
        if (now() < reminder.timestamp) {
          scheduleOne(reminder);
          return;
        }
        timers.delete(reminder.id);
        onReminder(reminder);
      }, Math.min(delay, MAX_TIMER_DELAY));
      timers.set(reminder.id, timer);
    };

    for (const reminder of reminders) scheduleOne(reminder);
  };

  return { schedule, cancelAll };
}

module.exports = { createReminderScheduler, MAX_TIMER_DELAY };
