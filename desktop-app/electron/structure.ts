import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'

export type FolderTreeNode = {
  name: string
  path: string
  kind: 'directory' | 'file'
  children?: FolderTreeNode[]
}

const EXCLUDED_DIRECTORIES = new Set([
  '.git', '.venv', 'venv', '__pycache__', 'node_modules', '.next',
  '.pytest_cache', 'build', 'dist', '.turbo', '.idea', '.vscode',
  'coverage', 'backups',
])
const EXCLUDED_SUFFIXES = ['.pyc', '.pyo', '.tsbuildinfo']

export function normalizeDirectoryPath(input: string): string {
  let normalized = input.trim()
  if (normalized.length >= 2) {
    const first = normalized[0]
    const last = normalized[normalized.length - 1]
    if ((first === '"' || first === "'") && first === last) {
      normalized = normalized.slice(1, -1).trim()
    }
  }
  if (!normalized) throw new Error('Enter a folder path.')
  return path.resolve(normalized)
}

export async function buildFolderTree(inputPath: string, requestedDepth = 8): Promise<FolderTreeNode> {
  const rootPath = normalizeDirectoryPath(inputPath)
  const rootStats = await stat(rootPath).catch(() => null)
  if (!rootStats?.isDirectory()) throw new Error('This folder path is invalid or cannot be accessed.')

  const maxDepth = Math.max(1, Math.min(8, Math.floor(requestedDepth) || 1))

  async function readDirectory(directoryPath: string, depth: number): Promise<FolderTreeNode[]> {
    const entries = await readdir(directoryPath, { withFileTypes: true })
    const visibleEntries = entries
      .filter((entry) => {
        if (entry.isDirectory()) return !EXCLUDED_DIRECTORIES.has(entry.name)
        return !EXCLUDED_SUFFIXES.some((suffix) => entry.name.endsWith(suffix))
          && entry.name !== '.DS_Store'
          && entry.name !== 'Thumbs.db'
      })
      .sort((left, right) => {
        if (left.isDirectory() !== right.isDirectory()) return left.isDirectory() ? -1 : 1
        return left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
      })

    return Promise.all(visibleEntries.map(async (entry) => {
      const entryPath = path.join(directoryPath, entry.name)
      if (entry.isDirectory()) {
        const node: FolderTreeNode = { name: entry.name, path: entryPath, kind: 'directory' }
        if (depth < maxDepth) node.children = await readDirectory(entryPath, depth + 1)
        return node
      }
      return { name: entry.name, path: entryPath, kind: 'file' }
    }))
  }

  return {
    name: path.basename(rootPath) || rootPath,
    path: rootPath,
    kind: 'directory',
    children: await readDirectory(rootPath, 1),
  }
}
