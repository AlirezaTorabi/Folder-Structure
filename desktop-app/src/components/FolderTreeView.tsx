import {
  TreeExpander,
  TreeIcon,
  TreeLabel,
  TreeNode,
  TreeNodeContent,
  TreeNodeTrigger,
  TreeProvider,
  TreeView,
} from '@/components/kibo-ui/tree'

type FolderTreeNode = {
  name: string
  path: string
  kind: 'directory' | 'file'
  children?: FolderTreeNode[]
}

type FolderTreeViewProps = {
  tree: FolderTreeNode
  query: string
}

function filterTree(node: FolderTreeNode, query: string): FolderTreeNode | null {
  if (!query) return node
  if (node.kind === 'file') return node.name.toLocaleLowerCase().includes(query) ? node : null

  const children = (node.children ?? [])
    .map((child) => filterTree(child, query))
    .filter((child): child is FolderTreeNode => child !== null)

  return node.name.toLocaleLowerCase().includes(query) || children.length
    ? { ...node, children }
    : null
}

function getExpandedIds(node: FolderTreeNode, query: string): string[] {
  if (!query) return [node.path]
  return [node.path, ...(node.children ?? [])
    .filter((child) => child.kind === 'directory' && (child.children?.length || child.name.toLocaleLowerCase().includes(query)))
    .flatMap((child) => getExpandedIds(child, query))]
}

function renderNode(node: FolderTreeNode, level: number, isLast: boolean, parentPath: boolean[]) {
  const children = node.children ?? []
  const hasChildren = children.length > 0

  return (
    <TreeNode key={node.path} nodeId={node.path} level={level} isLast={isLast} parentPath={parentPath}>
      <TreeNodeTrigger className="file-tree-row">
        <TreeExpander className="folder-tree-expander" hasChildren={hasChildren} />
        <TreeIcon
          className="folder-tree-icon"
          hasChildren={node.kind === 'directory'}
        />
        <TreeLabel className="file-tree-label">{node.name}</TreeLabel>
        {node.kind === 'directory' && <span className="tree-kind">Folder</span>}
      </TreeNodeTrigger>
      <TreeNodeContent hasChildren={hasChildren} className="file-tree-children">
        {children.map((child, index) => renderNode(
          child,
          level + 1,
          index === children.length - 1,
          [...parentPath, isLast],
        ))}
      </TreeNodeContent>
    </TreeNode>
  )
}

export default function FolderTreeView({ tree, query }: FolderTreeViewProps) {
  const visibleTree = filterTree(tree, query)
  if (!visibleTree) return <div className="tree-empty">No matching files or folders.</div>

  return (
    <TreeProvider
      key={`${tree.path}-${query}`}
      animateExpand
      defaultExpandedIds={getExpandedIds(visibleTree, query)}
      selectable={false}
      showIcons
      showLines
    >
      <TreeView className="file-tree">
        {renderNode(visibleTree, 0, true, [])}
      </TreeView>
    </TreeProvider>
  )
}
