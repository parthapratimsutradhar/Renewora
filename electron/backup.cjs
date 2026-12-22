const { randomUUID } = require("node:crypto");

function requireArray(value, label) {
  if (!Array.isArray(value)) throw new Error(`This backup has no ${label} to import`);
  return value;
}

function requireString(value, label) {
  if (typeof value !== "string") throw new Error(`Backup ${label} must be a string`);
  return value;
}

function normalizeBackup(backup, selection, now = new Date().toISOString()) {
  if (!backup || typeof backup !== "object" || Array.isArray(backup)) {
    throw new Error("Invalid backup format");
  }
  if (backup.version !== 1 && backup.version !== 2) {
    throw new Error("Unsupported backup version");
  }
  if (!selection || typeof selection !== "object" || Array.isArray(selection)) {
    throw new Error("Invalid backup selection");
  }
  for (const key of ["subscriptions", "categories", "accounts"]) {
    if (typeof selection[key] !== "boolean") {
      throw new Error(`Backup selection for ${key} must be a boolean`);
    }
  }

  const accounts = selection.accounts
    ? requireArray(backup.accounts, "accounts").map((account) => {
        if (!account || typeof account !== "object" || Array.isArray(account)) {
          throw new Error("Some accounts are missing required fields");
        }
        const id = requireString(account.id, "account id");
        const email = requireString(account.email, "account email").trim();
        if (!id || !email) throw new Error("Some accounts are missing required fields");
        if (account.phone != null && typeof account.phone !== "string") {
          throw new Error("Some accounts are missing required fields");
        }
        if (account.password != null && typeof account.password !== "string") {
          throw new Error("Some accounts are missing required fields");
        }
        return {
          id,
          email,
          phone: account.phone ?? "",
          password: account.password ?? null,
          createdAt: typeof account.createdAt === "string" ? account.createdAt : now,
          updatedAt: typeof account.updatedAt === "string" ? account.updatedAt : now,
        };
      })
    : [];

  const categories = selection.categories
    ? requireArray(backup.categories, "categories").map((category) => {
        if (!category || typeof category !== "object" || Array.isArray(category)) {
          throw new Error("Some categories are missing required fields");
        }
        const id = requireString(category.id, "category id");
        const name = requireString(category.name, "category name").trim();
        if (!id || !name || !Array.isArray(category.customFields)) {
          throw new Error("Some categories are missing required fields");
        }
        return {
          id,
          name,
          customFields: category.customFields.map((field) => {
            if (!field || typeof field !== "object" || Array.isArray(field)) {
              throw new Error("Some category fields are invalid");
            }
            const label = requireString(field.label, "category field label").trim();
            if (!label) throw new Error("Some category fields are invalid");
            return { id: typeof field.id === "string" && field.id ? field.id : randomUUID(), label };
          }),
        };
      })
    : [];

  const subscriptions = selection.subscriptions
    ? requireArray(backup.subscriptions, "records").map((subscription) => {
        if (!subscription || typeof subscription !== "object" || Array.isArray(subscription)) {
          throw new Error("Some records are missing required fields");
        }
        const id = requireString(subscription.id, "record id");
        const name = requireString(subscription.name, "record name");
        const renewalDate = requireString(subscription.renewalDate, "renewal date");
        const category = requireString(subscription.category, "record category");
        if (
          !id ||
          !name ||
          !renewalDate ||
          !["renewal", "expiry"].includes(subscription.eventType) ||
          !Array.isArray(subscription.customFields)
        ) {
          throw new Error("Some records are missing required fields");
        }
        const customFields = subscription.customFields.map((field) => {
          if (
            !field ||
            typeof field !== "object" ||
            typeof field.id !== "string" ||
            typeof field.label !== "string" ||
            typeof field.value !== "string"
          ) {
            throw new Error("Some record fields are invalid");
          }
          return field;
        });
        if (
          subscription.visibleFieldIds !== undefined &&
          (!Array.isArray(subscription.visibleFieldIds) ||
            !subscription.visibleFieldIds.every((id) => typeof id === "string"))
        ) {
          throw new Error("Some record field visibility settings are invalid");
        }
        let reminder = subscription.reminder ?? null;
        if (reminder !== null) {
          if (reminder.mode === "specific" && typeof reminder.remindAt === "string") {
            reminder = { mode: "specific", remindAt: reminder.remindAt };
          } else if (
            reminder.mode === "offset" &&
            Number.isFinite(reminder.offsetMinutes) &&
            (reminder.offsetMonths === undefined || Number.isFinite(reminder.offsetMonths))
          ) {
            reminder = {
              mode: "offset",
              offsetMinutes: reminder.offsetMinutes,
              ...(reminder.offsetMonths === undefined ? {} : { offsetMonths: reminder.offsetMonths }),
            };
          } else {
            throw new Error("Some record reminders are invalid");
          }
        }
        return {
          id,
          name,
          renewalDate,
          eventType: subscription.eventType,
          category,
          accountId: typeof subscription.accountId === "string" ? subscription.accountId : undefined,
          customFields,
          visibleFieldIds: subscription.visibleFieldIds,
          reminder,
          createdAt: typeof subscription.createdAt === "string" ? subscription.createdAt : now,
          updatedAt: typeof subscription.updatedAt === "string" ? subscription.updatedAt : now,
        };
      })
    : [];

  return { accounts, categories, subscriptions };
}

function restoreBackup(db, backup, selection) {
  const normalized = normalizeBackup(backup, selection);
  const importedCounts = {
    accounts: normalized.accounts.length,
    categories: normalized.categories.length,
    subscriptions: normalized.subscriptions.length,
  };

  const restore = db.transaction(() => {
    const saveAccount = db.prepare(`
      INSERT INTO accounts (id, email, phone, password, created_at, updated_at)
      VALUES (@id, @email, @phone, @password, @createdAt, @updatedAt)
      ON CONFLICT(id) DO UPDATE SET
        email = excluded.email,
        phone = excluded.phone,
        password = excluded.password,
        updated_at = excluded.updated_at
    `);
    for (const account of normalized.accounts) saveAccount.run(account);

    const saveCategory = db.prepare(`
      INSERT INTO categories (id, name, custom_fields)
      VALUES (@id, @name, @customFields)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        custom_fields = excluded.custom_fields
    `);
    for (const category of normalized.categories) {
      saveCategory.run({ ...category, customFields: JSON.stringify(category.customFields) });
    }

    if (selection.subscriptions) {
      const validAccountIds = new Set(db.prepare("SELECT id FROM accounts").all().map((row) => row.id));
      const categoryRows = db.prepare("SELECT id, name FROM categories").all();
      const validCategories = new Set(categoryRows.flatMap((category) => [category.id, category.name]));
      const existing = db.prepare("SELECT * FROM subscriptions").all();
      const merged = new Map(existing.map((row) => [row.id, row]));
      for (const subscription of normalized.subscriptions) {
        const row = {
          id: subscription.id,
          name: subscription.name,
          renewal_date: subscription.renewalDate,
          event_type: subscription.eventType,
          category: validCategories.has(subscription.category) ? subscription.category : "",
          account_id: validAccountIds.has(subscription.accountId) ? subscription.accountId : null,
          custom_fields: JSON.stringify(subscription.customFields),
          visible_field_ids: JSON.stringify(
            subscription.visibleFieldIds ?? subscription.customFields.slice(0, 2).map((field) => field.id)
          ),
          reminder: subscription.reminder ? JSON.stringify(subscription.reminder) : null,
          created_at: subscription.createdAt,
          updated_at: subscription.updatedAt,
        };
        merged.set(row.id, row);
      }

      db.prepare("DELETE FROM subscriptions").run();
      const insert = db.prepare(`
        INSERT INTO subscriptions (
          id, name, renewal_date, event_type, category, account_id,
          custom_fields, visible_field_ids, reminder, created_at, updated_at
        ) VALUES (
          @id, @name, @renewal_date, @event_type, @category, @account_id,
          @custom_fields, @visible_field_ids, @reminder, @created_at, @updated_at
        )
      `);
      for (const row of merged.values()) insert.run(row);
    }
  });

  restore();
  return importedCounts;
}

module.exports = { normalizeBackup, restoreBackup };
