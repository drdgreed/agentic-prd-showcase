// The browser build's owner passphrase (B70), enforcing the same lock as the sidecar (service/owner.py): the same
// codes, lengths and wait. Held in memory only, so a reload locks it and forgets the passphrase; the real hash and the
// salt are the sidecar's. The mock is a stand-in for screens and tests, not a store.
import type { OwnerStatus } from '../../shared/bridge'

const MIN_LEN = 8
const MAX_LEN = 200
const STRIKES = 5
const WAITS = [30, 120, 600, 1800, 3600]
const refuse = (code: string, message: string, extra: object = {}) => ({ code, message, ...extra })
const plain = (s: number) => (s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`)

export function makeOwner(clock: () => number = Date.now) {
  let phrase: string | undefined
  let unlocked = false
  let failures = 0
  let blockedUntil = 0

  const wait = () => (blockedUntil > clock() ? Math.ceil((blockedUntil - clock()) / 1000) : 0)
  const status = (): OwnerStatus => ({ has_passphrase: phrase !== undefined, unlocked, retry_after: wait() })
  const refuseWaiting = () => {
    const w = wait()
    if (w) throw refuse('owner_wait', `Too many wrong passphrases in a row. Try again in ${plain(w)}.`, { retry_after: w })
  }
  const check = (given: unknown) => {
    if (typeof given === 'string' && given.length <= MAX_LEN && !given.includes('\0') && phrase !== undefined && given === phrase) { failures = 0; blockedUntil = 0; return }
    failures += 1
    if (failures % STRIKES === 0) blockedUntil = clock() + WAITS[Math.min(failures / STRIKES - 1, WAITS.length - 1)]! * 1000
    const w = wait()
    if (w) throw refuse('owner_wait', `That passphrase is not right, and that was wrong try number ${failures} in a row. Try again in ${plain(w)}.`, { retry_after: w })
    throw refuse('wrong_passphrase', 'That passphrase is not right.')
  }
  const requireCurrent = (current: unknown) => { refuseWaiting(); check(current) }

  return {
    status,
    setPassphrase: (p: { passphrase: string; current?: string }): OwnerStatus => {
      if (typeof p.passphrase !== 'string') throw refuse('bad_passphrase', 'The passphrase must be text.')
      if (p.passphrase.length < MIN_LEN) throw refuse('bad_passphrase', `The passphrase must be at least ${MIN_LEN} characters.`)
      if (p.passphrase.length > MAX_LEN) throw refuse('bad_passphrase', `The passphrase can be at most ${MAX_LEN} characters.`)
      if (p.passphrase.includes('\0')) throw refuse('bad_passphrase', 'The passphrase can’t contain a null character.')
      if (phrase !== undefined) requireCurrent(p.current)
      phrase = p.passphrase
      unlocked = true
      return status()
    },
    removePassphrase: (p: { current: string }): OwnerStatus => {
      if (phrase === undefined) throw refuse('no_passphrase', 'There is no owner passphrase to remove.')
      requireCurrent(p.current)
      phrase = undefined
      unlocked = false
      return status()
    },
    unlock: (p: { passphrase: string }): OwnerStatus => {
      if (phrase === undefined) throw refuse('no_passphrase', 'No owner passphrase is set yet. Set one in Set up, under Owner.')
      refuseWaiting()
      check(p.passphrase)
      unlocked = true
      return status()
    },
    lock: (): OwnerStatus => { unlocked = false; return status() },
    /** The guard sessions.delete runs first. Fails closed: with no passphrase set, nobody can delete. */
    requireUnlocked: () => {
      if (phrase === undefined) throw refuse('owner_only', 'Only the owner can delete sessions, and no owner passphrase is set yet. Set one in Set up, under Owner.')
      if (!unlocked) throw refuse('owner_only', 'Only the owner can delete sessions. Unlock with the owner passphrase first.')
    }
  }
}
