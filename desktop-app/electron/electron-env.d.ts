/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

type FolderTreeNode = {
  name: string
  path: string
  kind: 'directory' | 'file'
  children?: FolderTreeNode[]
}

interface Window {
  folderStudio: {
    chooseDirectory: () => Promise<string | null>
    readTree: (folderPath: string, depth: number) => Promise<FolderTreeNode>
    quit: () => Promise<void>
    openExternal: (url: string) => Promise<void>
    minimize: () => Promise<void>
  }
}
