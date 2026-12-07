// Preload for the hidden print window only: the page may ask for its one print job
// and say when it has drawn it. Nothing else crosses.
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('prdPrint', {
  job: () => ipcRenderer.invoke('prd:print:job'),
  rendered: () => ipcRenderer.send('prd:print:rendered')
})
