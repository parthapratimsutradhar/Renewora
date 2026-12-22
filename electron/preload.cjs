const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("reneworaDatabase", {
  getSubscriptions: () => ipcRenderer.invoke("subscriptions:get"),
  removeDemoSubscriptions: () => ipcRenderer.invoke("subscriptions:remove-demo"),
  saveSubscription: (subscription) => ipcRenderer.invoke("subscriptions:save", subscription),
  deleteSubscription: (id) => ipcRenderer.invoke("subscriptions:delete", id),
  bulkDeleteSubscriptions: (ids) => ipcRenderer.invoke("subscriptions:bulk-delete", ids),
  replaceSubscriptions: (subscriptions) => ipcRenderer.invoke("subscriptions:replace", subscriptions),
  scheduleReminders: (reminders) => ipcRenderer.invoke("reminders:schedule", reminders),
  getCategories: () => ipcRenderer.invoke("categories:get"),
  saveCategory: (category) => ipcRenderer.invoke("categories:save", category),
  deleteCategory: (id) => ipcRenderer.invoke("categories:delete", id),
  bulkDeleteCategories: (ids) => ipcRenderer.invoke("categories:bulk-delete", ids),
  getAccounts: () => ipcRenderer.invoke("accounts:get"),
  saveAccount: (account) => ipcRenderer.invoke("accounts:save", account),
  deleteAccount: (id) => ipcRenderer.invoke("accounts:delete", id),
  bulkDeleteAccounts: (ids) => ipcRenderer.invoke("accounts:bulk-delete", ids),
  restoreBackup: (backup, selection) => ipcRenderer.invoke("backup:restore", backup, selection),
});
