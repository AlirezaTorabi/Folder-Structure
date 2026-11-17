import { Suspense, lazy, useDeferredValue, useState } from 'react'
import {
  AlertCircle,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  FolderSearch,
  ExternalLink,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarTrigger,
} from '@/components/ui/menubar'
import './App.css'

const FolderTreeView = lazy(() => import('@/components/FolderTreeView'))
const MotionLoader = lazy(() => import('@/components/smoothui/motion-loader'))
const CopyTreeButton = lazy(() => import('@/components/CopyTreeButton'))
const MIN_LOADING_MS = 1000 / 3

async function keepLoaderVisible(startedAt: number) {
  const remaining = MIN_LOADING_MS - (performance.now() - startedAt)
  if (remaining > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, remaining))
  }
}

function CubeFlip({ size, label }: { size: number; label: string }) {
  return (
    <Suspense
      fallback={(
        <span
          aria-hidden="true"
          className="cube-flip-slot"
          style={{ height: size, width: size }}
        />
      )}
    >
      <MotionLoader color="currentColor" label={label} size={size} variant="cube-flip" />
    </Suspense>
  )
}

function cleanPath(value: string) {
  const trimmed = value.trim()
  if (trimmed.length >= 2 && ['"', "'"].includes(trimmed[0]) && trimmed[0] === trimmed.at(-1)) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

function countEntries(node: FolderTreeNode): { folders: number; files: number } {
  return (node.children ?? []).reduce(
    (counts, child) => {
      if (child.kind === 'directory') {
        const nested = countEntries(child)
        counts.folders += 1 + nested.folders
        counts.files += nested.files
      } else {
        counts.files += 1
      }
      return counts
    },
    { folders: 0, files: 0 },
  )
}

function treeAsText(node: FolderTreeNode, prefix = '', isLast = true): string[] {
  const line = `${prefix}${isLast ? '└── ' : '├── '}${node.name}${node.kind === 'directory' ? '/' : ''}`
  const children = node.children ?? []
  return [line, ...children.flatMap((child, index) =>
    treeAsText(child, `${prefix}${isLast ? '    ' : '│   '}`, index === children.length - 1),
  )]
}

function App() {
  const [folderPath, setFolderPath] = useState(() => localStorage.getItem('folder-studio:last-path') ?? '')
  const [depth, setDepth] = useState(8)
  const [tree, setTree] = useState<FolderTreeNode | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<'about' | 'creator' | null>(null)
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase())
  const counts = tree ? countEntries(tree) : { folders: 0, files: 0 }

  async function loadFolder(targetPath = folderPath) {
    const cleanedPath = cleanPath(targetPath)
    if (!cleanedPath) {
      setError('Enter a folder path or choose a folder.')
      return
    }

    const loadingStartedAt = performance.now()
    setLoading(true)
    setError('')
    try {
      const result = await window.folderStudio.readTree(cleanedPath, depth)
      await keepLoaderVisible(loadingStartedAt)
      setTree(result)
      setFolderPath(result.path)
      localStorage.setItem('folder-studio:last-path', result.path)
      setQuery('')
    } catch (loadError) {
      await keepLoaderVisible(loadingStartedAt)
      setError(loadError instanceof Error ? loadError.message : 'Could not read this folder.')
    } finally {
      setLoading(false)
    }
  }

  async function chooseFolder() {
    const selectedPath = await window.folderStudio.chooseDirectory()
    if (selectedPath) {
      setFolderPath(selectedPath)
      await loadFolder(selectedPath)
    }
  }

  async function copyTree() {
    if (!tree) return
    await navigator.clipboard.writeText(treeAsText(tree).join('\n'))
  }

  function openExternal(url: string) {
    if (window.folderStudio?.openExternal) {
      void window.folderStudio.openExternal(url)
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <main className="app-shell" dir="ltr">
      <nav aria-label="Application menu" className="app-menubar-row">
        <Menubar className="app-menubar">
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent className="app-menubar-content">
              <MenubarItem onSelect={() => void chooseFolder()}>Open Folder...</MenubarItem>
              <MenubarItem disabled={!folderPath} onSelect={() => void loadFolder()}>Refresh</MenubarItem>
              <MenubarItem disabled={!folderPath} onSelect={() => void loadFolder()}>Rescan Folder</MenubarItem>
              <MenubarSeparator />
              <MenubarItem onSelect={() => void window.folderStudio.quit()}>Exit</MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
            <MenubarContent className="app-menubar-content">
              <MenubarItem disabled={!tree} onSelect={() => void copyTree()}>Copy Tree</MenubarItem>
              <MenubarItem disabled={!folderPath} onSelect={() => void navigator.clipboard.writeText(folderPath)}>
                Copy Folder Path
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger>View</MenubarTrigger>
            <MenubarContent className="app-menubar-content">
              <MenubarRadioGroup onValueChange={(value) => setDepth(Number(value))} value={String(depth)}>
                <MenubarRadioItem value="2">Depth 2</MenubarRadioItem>
                <MenubarRadioItem value="4">Depth 4</MenubarRadioItem>
                <MenubarRadioItem value="6">Depth 6</MenubarRadioItem>
                <MenubarRadioItem value="8">Depth 8</MenubarRadioItem>
              </MenubarRadioGroup>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger>Window</MenubarTrigger>
            <MenubarContent className="app-menubar-content">
              <MenubarItem onSelect={() => void window.folderStudio.minimize()}>Minimize</MenubarItem>
            </MenubarContent>
          </MenubarMenu>

          <MenubarMenu>
            <MenubarTrigger>Help</MenubarTrigger>
            <MenubarContent className="app-menubar-content">
              <MenubarItem onSelect={() => setDialog('about')}>About Folder Structure</MenubarItem>
              <MenubarItem onSelect={() => setDialog('creator')}>About the Creator</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </nav>

      <header className="titlebar">
        <div className="brand-lockup">
          <img
            alt=""
            className="brand-image"
            src="./layered-plate-stack.webp"
          />
          <div>
            <div aria-label="Folder Structure" aria-level={1} className="app-title" role="heading">
              Folder Structure
            </div>
          </div>
        </div>
      </header>

      <form className="path-toolbar" onSubmit={(event) => { event.preventDefault(); void loadFolder() }}>
        <label className="path-field">
          <span className="field-caption">Folder path</span>
          <input
            autoCapitalize="off"
            autoComplete="off"
            dir="ltr"
            onChange={(event) => setFolderPath(event.target.value)}
            placeholder={'C:\\Users\\you\\project'}
            spellCheck={false}
            value={folderPath}
          />
        </label>
        <div className="toolbar-actions">
          <Button className="browse-button" onClick={chooseFolder} type="button" variant="outline" title="Choose a folder">
            <FolderOpen />
            Browse
          </Button>
          <Button className="scan-button" disabled={loading} type="submit">
            <FolderSearch />
            {loading ? 'Scanning...' : 'Scan folder'}
          </Button>
        </div>
      </form>

      <div className="content-grid">
        <aside className="project-sidebar">
          <div className="sidebar-section-heading">CURRENT PROJECT</div>
          {tree ? (
            <div className="project-summary">
              <div className="project-icon"><Folder size={18} /></div>
              <strong title={tree.name}>{tree.name}</strong>
              <code dir="ltr" title={tree.path}>{tree.path}</code>
            </div>
          ) : (
            <div className="project-empty">No folder selected</div>
          )}

          <div className="sidebar-divider" />
          <label className="depth-setting" htmlFor="depth-range">
            <span>Tree depth</span>
            <output>{depth}</output>
          </label>
          <input
            className="depth-range"
            id="depth-range"
            max="8"
            min="1"
            onChange={(event) => setDepth(Number(event.target.value))}
            type="range"
            value={depth}
          />
          <div className="depth-markers"><span>1</span><span>8</span></div>

          <div className="sidebar-divider" />
          <div className="stats-list">
            <div><Folder size={15} /><span>Folders</span><strong>{counts.folders}</strong></div>
            <div><FileText size={15} /><span>Files</span><strong>{counts.files}</strong></div>
          </div>
          <p className="excluded-note">Caches and dependency folders are hidden.</p>
        </aside>

        <section className="explorer">
          <div className="explorer-heading">
            <div>
              <p className="section-kicker">FOLDER TREE</p>
              <h2>{tree?.name ?? 'Project explorer'}</h2>
            </div>
            <div className="explorer-tools">
              <label className="search-field">
                <Search size={16} />
                <input
                  aria-label="Search the tree"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search files and folders"
                  value={query}
                />
              </label>
              {tree ? (
                <Suspense fallback={<span aria-hidden="true" className="copy-button-fallback" />}>
                  <CopyTreeButton content={treeAsText(tree).join('\n')} />
                </Suspense>
              ) : (
                <Button aria-label="Copy tree" className="copy-tree-button" disabled title="Copy tree" variant="outline">
                  <Copy />
                </Button>
              )}
            </div>
          </div>

          {error && <div className="error-banner" role="alert"><AlertCircle size={17} />{error}</div>}

          <div className="tree-surface">
            <div className="tree-scroll-area">
              {loading ? (
                <div aria-live="polite" className="tree-loading scan-loading" role="status">
                  <CubeFlip label="Scanning folder" size={32} />
                  <span>Scanning folder...</span>
                </div>
              ) : tree ? (
                <Suspense fallback={(
                  <div className="tree-loading">
                    <CubeFlip label="Loading tree view" size={32} />
                  </div>
                )}>
                  <FolderTreeView tree={tree} query={deferredQuery} />
                </Suspense>
              ) : (
                <div className="empty-state">
                  <img
                    alt=""
                    className="empty-art"
                    src="./layered-plate-stack.webp"
                  />
                  <strong>Choose a project folder to get started</strong>
                  <span>Enter a path or browse to a folder on your computer.</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
      {dialog && (
        <div className="about-overlay" onMouseDown={() => setDialog(null)}>
          <section
            aria-labelledby="about-title"
            aria-modal="true"
            className={`about-dialog${dialog === 'creator' ? ' creator-dialog' : ''}`}
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
          >
            <img alt="" src="./layered-plate-stack.webp" />
            {dialog === 'about' ? (
              <>
                <h2 id="about-title">Folder Structure</h2>
                <p>A local project tree viewer.</p>
              </>
            ) : (
              <>
                <p className="creator-kicker">CREATED BY</p>
                <h2 id="about-title">Alireza Torabi</h2>
                <p>Creator of Folder Structure</p>
                <div className="creator-links">
                  <a href="https://alito.ir/" onClick={(event) => { event.preventDefault(); openExternal('https://alito.ir/') }}>
                    <ExternalLink aria-hidden="true" size={15} />
                    alito.ir
                  </a>
                  <a href="https://github.com/AlirezaTorabi" onClick={(event) => { event.preventDefault(); openExternal('https://github.com/AlirezaTorabi') }}>
                    <ExternalLink aria-hidden="true" size={15} />
                    GitHub / AlirezaTorabi
                  </a>
                </div>
              </>
            )}
            <Button onClick={() => setDialog(null)} variant="outline">Close</Button>
          </section>
        </div>
      )}
    </main>
  )
}

export default App
