// Types for scripts/audit.mjs (CI's advisory check), for its tests.
export interface Exception { id: string; record: string; expires: string; why: string }
export interface Finding { id: string; pkg?: string; severity?: string; title?: string; why?: string }
export const EXCEPTED: Exception[]
export function judge(report: unknown, today?: string, excepted?: Exception[]): {
  failing: Finding[]
  lapsed: (Finding & Exception)[]
  allowed: (Finding & Exception)[]
}
