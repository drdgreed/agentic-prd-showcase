// B81 (David Reed, 2026-11-17): the content of Set up's Approvers row: the people authorised to decide, each a name, a role
// and the identifier the AI Governance Board uses for them. Add, change and remove save at once (the sidecar keeps the
// whole list), so this sits outside Set up's own form and its Save settings button.
import { useState } from 'react'
import type { Approver } from '../../../shared/bridge'
import { MAX_APPROVER_FIELD, MAX_APPROVERS, sameApprover } from '../../../shared/approvers'
import { useApp } from '../../app/context'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { onDay } from './ApproverMark'
import { Field, InlineStatus } from './ui'

const BLANK = { name: '', role: '', board_id: '' }
type Errors = Partial<Record<keyof typeof BLANK, string>>
const ASK: Record<keyof typeof BLANK, string> = {
  name: 'Type the approver’s name.',
  role: 'Type their role, for example Business Owner.',
  board_id: 'Type their Board identifier, as the AI Governance Board uses it, such as aigb-dreed.'
}

export function ApproversList() {
  const { bridge, settings, setSettings } = useApp()
  const list = settings.approvers ?? []
  const [form, setForm] = useState(BLANK)
  const [editing, setEditing] = useState<number>()
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState<string>()
  const [done, setDone] = useState<string>()
  const set = (patch: Partial<typeof BLANK>) => { setForm((f) => ({ ...f, ...patch })); setDone(undefined) }
  const full = list.length >= MAX_APPROVERS && editing === undefined

  const save = async (next: Approver[], said: string) => {
    setError(undefined)
    try {
      setSettings(await bridge.invoke('settings.set', { approvers: next }))
      setDone(said)
      return true
    } catch (e) {
      setError((e as { message?: string }).message ?? 'The list was not saved. Try again.')
      return false
    }
  }
  const submit = async () => {
    const entry = { name: form.name.trim(), role: form.role.trim(), board_id: form.board_id.trim() }
    const e: Errors = {}
    for (const k of Object.keys(BLANK) as (keyof typeof BLANK)[]) {
      if (!entry[k]) e[k] = ASK[k]
      else if (entry[k].length > MAX_APPROVER_FIELD) e[k] = `Keep this under ${MAX_APPROVER_FIELD} characters.`
    }
    const twin = Object.keys(e).length ? undefined : list.find((o, i) => i !== editing && sameApprover(o, entry))
    if (twin) e.name = `${twin.name} is on the list already, with that role and Board identifier.`
    setErrors(e)
    const first = (['name', 'role', 'board_id'] as const).find((k) => e[k])
    if (first) return void document.getElementById(`approver-${first}`)?.focus()
    const next = editing === undefined ? [...list, entry] : list.map((o, i) => (i === editing ? entry : o))
    if (await save(next, editing === undefined ? `Added ${entry.name}.` : `Saved the changes to ${entry.name}.`)) {
      setForm(BLANK)
      setEditing(undefined)
      document.getElementById('approver-name')?.focus()
    }
  }
  const edit = (i: number) => { const a = list[i]!; setEditing(i); setForm({ name: a.name, role: a.role, board_id: a.board_id }); setErrors({}); setDone(undefined); document.getElementById('approver-name')?.focus() }
  const cancel = () => { setEditing(undefined); setForm(BLANK); setErrors({}) }
  const remove = async (i: number) => {
    const gone = list[i]!
    if (await save(list.filter((_, j) => j !== i), `Removed ${gone.name}.`) && editing !== undefined) cancel()
  }

  return (
    <>
      <p className="prose-measure text-ui">
        Add each person who is authorised to decide. The Board identifier is the one the AI Governance Board uses for them, such as aigb-dreed. The Decision lets you choose them from here, and says when someone who decided is not on the list.
      </p>
      <p className="prose-measure mt-2 text-caption text-ink-quiet">
        The list is kept on this computer and anyone who can open PRD Builder can change it, so it does not prove who decided. Each change is saved at once.
      </p>
      {list.length === 0 ? (
        <p className="mt-4 text-ui">No one is listed yet.</p>
      ) : (
        <ul className="mt-4 border-t border-rule">
          {list.map((a, i) => (
            <li key={`${a.name}|${a.role}|${a.board_id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-rule py-3">
              <p className="min-w-0 text-ui wrap-anywhere">
                <b className="text-anchor">{a.name}</b>, {a.role}
                <span className="block text-caption text-ink-quiet">Board identifier {a.board_id}{a.set_up ? `. Set up on ${onDay(a.set_up)}.` : ''}</span>
              </p>
              <span className="flex items-center gap-x-4">
                <Button kind="tertiary" aria-label={`Edit ${a.name}`} data-bubble-control="setup.approvers" onClick={() => edit(i)}>Edit</Button>
                <Button kind="tertiary" aria-label={`Remove ${a.name}`} data-bubble-control="setup.approvers" onClick={() => void remove(i)}>Remove</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {full ? (
        <p className="prose-measure mt-4 text-ui">The list holds up to {MAX_APPROVERS} people. Remove one to add another.</p>
      ) : (
        <form noValidate className="mt-6" aria-label={editing === undefined ? 'Add an approver' : 'Change an approver'} onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <div className="grid gap-6 sm:grid-cols-3">
            <Field inputId="approver-name" control="setup.approvers" label="Approver’s name" autoComplete="off" value={form.name} onChange={(v) => set({ name: v })} error={errors.name} />
            <Field inputId="approver-role" control="setup.approvers" label="Approver’s role" value={form.role} onChange={(v) => set({ role: v })} error={errors.role} />
            <Field inputId="approver-board_id" control="setup.approvers" label="Board identifier" value={form.board_id} onChange={(v) => set({ board_id: v })} error={errors.board_id} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button data-bubble-control="setup.approvers" type="submit">{editing === undefined ? 'Add approver' : 'Save changes'}</Button>
            {editing !== undefined && <Button kind="tertiary" data-bubble-control="setup.approvers" onClick={cancel}>Cancel</Button>}
          </div>
        </form>
      )}
      {error && <Band kind="error" className="mt-4">{error}</Band>}
      {done && <InlineStatus className="mt-3">{done}</InlineStatus>}
    </>
  )
}
