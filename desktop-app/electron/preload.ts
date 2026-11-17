import { ipcRenderer, contextBridge } from 'electron'

contextBridge.exposeInMainWorld('folderStudio', {
  chooseDirectory: () => ipcRenderer.invoke('folder:choose'),
  readTree: (folderPath: string, depth: number) =>
    ipcRenderer.invoke('folder:tree', folderPath, depth),
  quit: () => ipcRenderer.invoke('app:quit'),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  minimize: () => ipcRenderer.invoke('window:minimize'),
})
