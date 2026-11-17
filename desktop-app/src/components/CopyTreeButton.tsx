import { CopyButton, CopyButtonIcon } from '@animate-ui/react/primitives/buttons/copy'
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

type CopyTreeButtonProps = {
  content: string
  disabled?: boolean
}

export default function CopyTreeButton({ content, disabled = false }: CopyTreeButtonProps) {
  return (
    <CopyButton
      aria-label="Copy tree"
      className="copy-tree-button"
      content={content}
      disabled={disabled}
      title="Copy tree"
    >
      <CopyButtonIcon
        copiedIcon={<HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />}
        icon={<HugeiconsIcon icon={Copy01Icon} strokeWidth={2} />}
      />
    </CopyButton>
  )
}
