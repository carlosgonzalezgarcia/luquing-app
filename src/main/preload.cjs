const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  all: () => ipcRenderer.invoke('db:all'),
  list: (table) => ipcRenderer.invoke('db:list', table),
  insert: (table, obj) => ipcRenderer.invoke('db:insert', table, obj),
  update: (table, obj) => ipcRenderer.invoke('db:update', table, obj),
  remove: (table, id) => ipcRenderer.invoke('db:remove', table, id),
  setCp: (conjuntoId, items) => ipcRenderer.invoke('db:setCp', conjuntoId, items),
  saveFoto: (dataUrl) => ipcRenderer.invoke('foto:save', dataUrl),
  addFoto: (filename, type, id) => ipcRenderer.invoke('foto:add', filename, type, id),
  removeFoto: (id) => ipcRenderer.invoke('foto:remove', id),
  readFoto: (name) => ipcRenderer.invoke('foto:read', name),
  addUso: (conjuntoId, fecha, nota) => ipcRenderer.invoke('uso:add', conjuntoId, fecha, nota),
  clearDemo: () => ipcRenderer.invoke('data:clearDemo'),
  info: () => ipcRenderer.invoke('app:info'),
  openData: () => ipcRenderer.invoke('app:openData'),
  exportData: () => ipcRenderer.invoke('data:export'),
  importData: () => ipcRenderer.invoke('data:import'),
})
