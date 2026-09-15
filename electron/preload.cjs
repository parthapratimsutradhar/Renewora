const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("reneworaDatabase", {
  getSubscriptions: () => ipcRenderer.invoke("subscriptions:get"),
  removeDemoSubscriptions: () => ipcRenderer.invoke("subscriptions:remove-demo"),
  saveSubscription: (subscription) => ipcRenderer.invoke("subscriptions:save", subscription),
  deleteSubscription: (id) => ipcRenderer.invoke("subscriptions:delete", id),
  replaceSubscriptions: (subscriptions) => ipcRenderer.invoke("subscriptions:replace", subscriptions),
  getCategories: () => ipcRenderer.invoke("categories:get"),
  saveCategory: (category) => ipcRenderer.invoke("categories:save", category),
  deleteCategory: (id) => ipcRenderer.invoke("categories:delete", id),
});
