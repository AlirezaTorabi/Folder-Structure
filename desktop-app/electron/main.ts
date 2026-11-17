import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { buildFolderTree } from './structure'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const hasSingleInstanceLock = app.requestSingleInstanceLock()
const allowedExternalUrls = new Set([
  'https://alito.ir/',
  'https://github.com/AlirezaTorabi',
])

app.setPath('cache', path.join(app.getPath('temp'), 'folder-structure-cache'))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 840,
    minHeight: 600,
    show: false,
    title: 'Folder Structure',
    backgroundColor: '#111512',
    icon: path.join(process.env.VITE_PUBLIC, 'Layered Isometric Plate Stack.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  win.once('ready-to-show', () => win?.show())

  if (VITE_DEV_SERVER_URL) {
    void win.loadURL(VITE_DEV_SERVER_URL).catch((error: unknown) => console.error('Renderer failed to load:', error))
  } else {
    void win.loadFile(path.join(RENDERER_DIST, 'index.html')).catch((error: unknown) => console.error('Renderer failed to load:', error))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

if (hasSingleInstanceLock) {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)

    ipcMain.handle('folder:choose', async () => {
      const result = await dialog.showOpenDialog({
        title: 'Choose a project folder',
        properties: ['openDirectory'],
      })
      return result.canceled ? null : result.filePaths[0] ?? null
    })

    ipcMain.handle('folder:tree', async (_event, folderPath: string, depth: number) => {
      if (typeof folderPath !== 'string' || typeof depth !== 'number') {
        throw new Error('The folder path or depth is invalid.')
      }
      return buildFolderTree(folderPath, depth)
    })

    ipcMain.handle('app:quit', () => app.quit())
    ipcMain.handle('app:open-external', async (_event, target: unknown) => {
      if (typeof target !== 'string' || !allowedExternalUrls.has(new URL(target).href)) {
        throw new Error('This external link is not allowed.')
      }
      await shell.openExternal(target)
    })
    ipcMain.handle('window:minimize', (event) => {
      BrowserWindow.fromWebContents(event.sender)?.minimize()
    })

    createWindow()
  })
} else {
  app.quit()
}
