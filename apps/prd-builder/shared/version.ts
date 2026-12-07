// Which PRD Builder this is (D59), said the same way by Settings, the home screen and main.log, so two copies can be told
// apart. The version is package.json's, the one place it is set: the installers' names and the app's own version
// (electron-builder) come from there too. The build date and the commit are stamped by the build (__PRD_BUILDER_BUILT__,
// made by builtFrom in electron/main/buildstamp.ts; electron.vite.config.mts and vite.web.config.mts); a copy not stamped
// (a unit test) says the version alone.
import { version } from '../package.json'

export interface Build {
  /** package.json's version. */
  version: string
  /** When the build was made, as ISO 8601; '' when not stamped. */
  date: string
  /** git's short commit the build was made from; '' when it could not be read. */
  commit: string
}

declare const __PRD_BUILDER_BUILT__: { date: string; commit: string } | undefined
const built = typeof __PRD_BUILDER_BUILT__ === 'undefined' ? undefined : __PRD_BUILDER_BUILT__

/** This copy of PRD Builder. */
export const BUILD: Build = { version, date: built?.date ?? '', commit: built?.commit ?? '' }

/** "PRD Builder 0.2.0". */
export const versionName = (b: Build = BUILD): string => `PRD Builder ${b.version}`

/** "PRD Builder 0.2.0, built 4 October 2026", the date in this computer's own time zone; the name alone without one. */
export function versionLine(b: Build = BUILD): string {
  const d = b.date ? new Date(b.date) : undefined
  if (!d || Number.isNaN(d.getTime())) return versionName(b)
  return `${versionName(b)}, built ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
}

/** "Built from commit 5ee9d3a." under Details; '' when the build could not read it. */
export const commitLine = (b: Build = BUILD): string => (b.commit ? `Built from commit ${b.commit}.` : '')

/** main.log's first line: "PRD Builder 0.2.0, built 2026-10-04T12:00:00.000Z from commit 5ee9d3a". */
export const logLine = (b: Build = BUILD): string =>
  `${versionName(b)}${b.date ? `, built ${b.date}` : ''}${b.commit ? ` from commit ${b.commit}` : ''}`
