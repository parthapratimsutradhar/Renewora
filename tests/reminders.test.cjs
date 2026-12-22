const test = require("node:test");
const assert = require("node:assert/strict");
const { createReminderScheduler, MAX_TIMER_DELAY } = require("../electron/reminders.cjs");

test("schedules future reminders and ignores already-due reminders", () => {
  const timers = [];
  const notifications = [];
  let clock = 1000;
  const scheduler = createReminderScheduler({
    now: () => clock,
    setTimer: (callback, delay) => {
      const timer = { callback, delay, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      timer.cleared = true;
    },
    onReminder: (reminder) => notifications.push(reminder.id),
  });

  scheduler.schedule([
    { id: "future", timestamp: 2000, body: "future" },
    { id: "due", timestamp: 1000, body: "due" },
  ]);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].delay, 1000);

  clock = 2000;
  timers[0].callback();
  assert.deepEqual(notifications, ["future"]);
});

test("reschedules long timers and cancels prior schedules", () => {
  const timers = [];
  const scheduler = createReminderScheduler({
    now: () => 0,
    setTimer: (callback, delay) => {
      const timer = { callback, delay, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      timer.cleared = true;
    },
    onReminder: () => {},
  });

  scheduler.schedule([{ id: "long", timestamp: MAX_TIMER_DELAY + 5, body: "long" }]);
  assert.equal(timers[0].delay, MAX_TIMER_DELAY);
  scheduler.schedule([]);
  assert.equal(timers[0].cleared, true);
});

test("rejects malformed or duplicate reminders without cancelling current timers", () => {
  const timers = [];
  const scheduler = createReminderScheduler({
    now: () => 0,
    setTimer: (callback, delay) => {
      const timer = { callback, delay, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      timer.cleared = true;
    },
    onReminder: () => {},
  });
  scheduler.schedule([{ id: "keep", timestamp: 10, body: "keep" }]);

  assert.throws(() => scheduler.schedule([{ id: "", timestamp: NaN }]), /non-empty id/);
  assert.throws(
    () => scheduler.schedule([{ id: "x", timestamp: 10 }, { id: "x", timestamp: 20 }]),
    /Duplicate reminder id/
  );
  assert.equal(timers[0].cleared, false);
});

test("reminder dates produce stable timestamps and invalid dates are rejected by finite checks", async () => {
  const { reminderTimestamp } = await import("../src/utils/reminders.js");
  const specific = reminderTimestamp({
    reminder: { mode: "specific", remindAt: "2027-01-02T03:04" },
  });
  assert.equal(specific, new Date(2027, 0, 2, 3, 4).getTime());

  const offset = reminderTimestamp({
    renewalDate: "2027-01-02T03:04",
    reminder: { mode: "offset", offsetMinutes: 60 },
  });
  assert.equal(offset, new Date(2027, 0, 2, 2, 4).getTime());

  const invalid = reminderTimestamp({
    reminder: { mode: "specific", remindAt: "not-a-date" },
  });
  assert.equal(Number.isFinite(invalid), false);
});
