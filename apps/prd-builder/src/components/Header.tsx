// White header with the supplied Indigo logo at 123px wide (brand minimum 72px),
// clear space kept around it (design record §11). The session's working name and
// who is present sit on the right. In the top right corner are the Details switch, which shows or hides technical
// detail on every screen (D6; always offered, as PRD Builder has one density, B3), and Help, which opens the help
// panel (B7); each has its information bubble.
import { CircleHelp } from 'lucide-react'
import logo from '../assets/logo-indigo.png'
import { Button } from './Button'
import { WithBubble } from './InfoBubble'

interface Props {
  product?: string
  withWhom?: string
  details: boolean
  onDetails: (on: boolean) => void
  onHelp: () => void
}

export function Header({ product, withWhom, details, onDetails, onHelp }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 px-[clamp(1rem,3vw,3rem)] py-4">
      <div className="flex items-center gap-4">
        <img src={logo} alt="Agentic Governance" width={123} height={42} className="h-[42px] w-[123px]" />
        <span aria-hidden className="h-6 w-px bg-rule" />
        <span className="text-ui font-bold text-anchor">PRD Builder</span>
      </div>
      {product && (
        <p className="min-w-0 flex-1 truncate text-ui text-ink">
          <span className="font-bold">{product}</span>
          {withWhom && <span className="text-ink-quiet">, with {withWhom}</span>}
        </p>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
        <WithBubble id="header.details">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ui text-ink">
            <input type="checkbox" role="switch" checked={details} onChange={(e) => onDetails(e.target.checked)} className="size-5 accent-anchor" />
            Details
          </label>
        </WithBubble>
        <WithBubble id="header.help">
          <Button kind="tertiary" onClick={onHelp}><CircleHelp aria-hidden size={18} />Help</Button>
        </WithBubble>
      </div>
    </header>
  )
}
