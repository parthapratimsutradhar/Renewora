export function createBackup(subscriptions, categories, accounts) {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    subscriptions,
    categories,
    accounts,
  };
}
