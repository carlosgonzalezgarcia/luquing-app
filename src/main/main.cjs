const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const path = require('path')
const fs = require('fs')
const initSqlJs = require('sql.js')
const { Database } = require('./db.cjs')

let db = null
let win = null

function registerIpc() {
  const handle = (name, fn) => ipcMain.handle(name, async (_event, ...args) => fn(...args))

  handle('db:all', () => db.all())
  handle('db:list', (table) => db.list(table))
  handle('db:insert', (table, obj) => db.insert(table, obj))
  handle('db:update', (table, obj) => db.update(table, obj))
  handle('db:remove', (table, id) => db.remove(table, id))
  handle('db:setCp', (conjuntoId, items) => db.setConjuntoPrendas(conjuntoId, items))
  handle('foto:save', (dataUrl) => db.saveFoto(dataUrl))
  handle('foto:add', (filename, type, id) => db.addFoto(filename, type, id))
  handle('foto:remove', (id) => db.removeFoto(id))
  handle('foto:read', (name) => db.readFoto(name))
  handle('uso:add', (conjuntoId, fecha, nota) => db.addUso(conjuntoId, fecha, nota))
  handle('data:clearDemo', () => db.clearDemo())

  handle('app:info', () => ({ dataDir: db.dataDir, dbFile: db.file, version: app.getVersion() }))
  handle('app:openData', () => shell.openPath(db.dataDir))

  handle('data:export', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Exportar armario',
      defaultPath: `luquing-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    })
    if (canceled || !filePath) return false
    fs.writeFileSync(filePath, db.exportData(), 'utf8')
    shell.showItemInFolder(filePath)
    return true
  })

  handle('data:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Importar armario',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    })
    if (canceled || !filePaths[0]) return false
    const text = fs.readFileSync(filePaths[0], 'utf8')
    const approval = await dialog.showMessageBox(win, {
      type: 'warning',
      buttons: ['Cancelar', 'Importar (reemplaza todo)'],
      defaultId: 0,
      title: 'Importar datos',
      message: 'Esto sustituye todo tu armario actual por el contenido del archivo.',
      detail: 'Haz una copia antes si no estás seguro. Las fotos se copian por separado desde la carpeta de datos.',
    })
    if (approval.response !== 1) return false
    db.importData(text)
    return true
  })
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1050,
    minHeight: 640,
    title: 'Luquing · Tu armario',
    icon: path.join(__dirname, '..', '..', 'build', 'icon.ico'),
    backgroundColor: '#f5f3ee',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  })
  win.setMenuBarVisibility(false)
  if (app.isPackaged || process.env.LUQUING_LOAD_DIST) {
    win.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'))
  } else {
    win.loadURL('http://127.0.0.1:5173')
    win.webContents.openDevTools({ mode: 'detach' })
  }
  win.on('closed', () => { win = null })
}

app.whenReady().then(async () => {
  const SQL = await initSqlJs({ locateFile: () => require.resolve('sql.js/dist/sql-wasm.wasm') })
  const dataDir = path.join(app.getPath('userData'), 'Luquing')
  db = new Database(SQL, new SQL.Database(), dataDir)
  registerIpc()
  await createWindow()
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
