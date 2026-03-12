const { Tray, Menu, app, nativeImage } = require('electron')
const path = require('path')

let tray = null

/**
 * Create tray icon for Linux
 * This functionality was missing in the original codebase
 * Issue: https://github.com/BoostIO/BoostNote-Legacy/issues/377
 */
function createTray(mainWindow) {
  // Only create tray on Linux
  if (process.platform !== 'linux') {
    return null
  }

  // Get the appropriate tray icon
  const iconPath = path.join(__dirname, '../resources/tray-icon.png')
  
  // Create native image for tray icon
  let icon
  try {
    icon = nativeImage.createFromPath(iconPath)
    
    // Try @2x version for HiDPI displays
    if (icon.isEmpty()) {
      const iconPath2x = path.join(__dirname, '../resources/tray-icon@2x.png')
      icon = nativeImage.createFromPath(iconPath2x)
    }
  } catch (e) {
    console.error('Failed to load tray icon:', e)
    return null
  }

  if (icon.isEmpty()) {
    console.warn('Tray icon is empty, skipping tray creation')
    return null
  }

  // Create tray
  tray = new Tray(icon)

  // Set tooltip
  tray.setToolTip('Boostnote')

  // Context menu
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Boostnote',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    },
    {
      label: 'Hide Boostnote',
      click: () => {
        if (mainWindow) {
          mainWindow.hide()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)

  // Handle click - show/hide window
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    }
  })

  // Handle double-click - show window
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })

  return tray
}

module.exports = {
  createTray,
  getTray: () => tray
}