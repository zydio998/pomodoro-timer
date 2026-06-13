const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification } = require('electron')
const path = require('path')

let mainWindow
let tray

function showMainWindow () {
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
  }
}

function createWindow () {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    resizable: false,
    frame: false,
    transparent: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.loadFile('index.html')
  createTray()
}

function createTray () {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)

  const contextMenu = Menu.buildFromTemplate([
    { label: '显示窗口', click: showMainWindow },
    { label: '退出', click: () => app.quit() }
  ])

  tray.setToolTip('番茄钟')
  tray.setContextMenu(contextMenu)
  tray.on('click', showMainWindow)
}

// IPC — use .on() for fire-and-forget messages (no return value)
ipcMain.on('send-notification', (event, title, body) => {
  new Notification({ title, body, silent: false }).show()
})

ipcMain.on('minimize-window', () => {
  mainWindow?.minimize()
})

ipcMain.on('close-window', () => {
  mainWindow?.hide()
})

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  // Tray app: keep running on all platforms
})
