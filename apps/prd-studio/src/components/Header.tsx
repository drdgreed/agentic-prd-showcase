// White header with the supplied Indigo logo at 123px wide (brand minimum 72px),
// clear space kept around it (design record §11). The session's working name and
// who is present sit on the right, then the Details switch: in Working density only, where technical detail can show
// (D6, D18); in Sharing it did nothing, and a presenter could take it for broken (D60).
import logo from '../assets/logo-indigo.png'

interface Props {
  product?: string
  withWhom?: string
  details: boolean
  onDetails: (on: boolean) => void
  /** Working density: the switch is offered. */
  working: boolean
}

export function Header({ product, withWhom, details, onDetails, working }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 px-[clamp(1rem,3vw,3rem)] py-4">
      <div className="flex items-center gap-4">
        <img src={logo} alt="Agentic Governance" width={123} height={42} className="h-[42px] w-[123px]" />
        <span aria-hidden className="h-6 w-px bg-rule" />
        <span className="text-ui font-bold text-anchor">PRD Studio</span>
      </div>
      {product && (
        <p className="min-w-0 flex-1 truncate text-ui text-ink">
          <span className="font-bold">{product}</span>
          {withWhom && <span className="text-ink-quiet">, with {withWhom}</span>}
        </p>
      )}
      {working && (
        <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-ui text-ink">
          <input type="checkbox" role="switch" checked={details} onChange={(e) => onDetails(e.target.checked)} className="size-5 accent-anchor" />
          Details
        </label>
      )}
    </header>
  )
}
