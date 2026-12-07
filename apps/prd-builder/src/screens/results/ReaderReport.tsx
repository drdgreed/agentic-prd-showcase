// The reader test's results (reader_test.json) as a person reads them: what the fresh reader did not answer first,
// each with its question, the section it draws on and the reader's own words (why), then the questions it did answer,
// each folded to its answer. The file's own JSON is what Save writes; this only changes how it is read.
import { ChevronDown, CircleCheck, CircleStop, CircleX } from 'lucide-react'
import { Markdown } from '../../components/Markdown'

export interface ReaderQuestion { id: number | string; question: string; section: string; answer: string; verdict: string }
export interface ReaderReportData { questions: ReaderQuestion[]; usage?: { cost_usd?: number }; model_id?: string; mode?: string }

/** The file's shape, or undefined when it is not a reader test (or not whole), so the Viewer shows it as written. */
export function parseReader(text: string): ReaderReportData | undefined {
  try {
    const d = JSON.parse(text) as { questions?: unknown; usage?: { cost_usd?: number }; model_id?: unknown; mode?: unknown }
    if (!Array.isArray(d.questions) || d.questions.length === 0) return undefined
    const questions: ReaderQuestion[] = []
    for (const q of d.questions as Record<string, unknown>[]) {
      if (!q || typeof q !== 'object' || typeof q['question'] !== 'string' || typeof q['verdict'] !== 'string') return undefined
      questions.push({
        id: typeof q['id'] === 'number' || typeof q['id'] === 'string' ? q['id'] : questions.length + 1,
        question: q['question'], section: typeof q['section'] === 'string' ? q['section'] : '', answer: typeof q['answer'] === 'string' ? q['answer'] : '', verdict: q['verdict']
      })
    }
    return { questions, ...(d.usage ? { usage: d.usage } : {}), ...(typeof d.model_id === 'string' ? { model_id: d.model_id } : {}), ...(typeof d.mode === 'string' ? { mode: d.mode } : {}) }
  } catch { return undefined }
}

/** "H3/H9" as "H3 and H9": the section codes are the set's own. */
export function sectionsOf(section: string): string {
  const parts = section.split('/').map((s) => s.trim()).filter(Boolean)
  return parts.length === 0 ? '' : parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** The file the Viewer reads as questions. Found by its name: the sidecar's file ids are hashes (service/files.py), so only
 *  the mock has a fixed id. */
export const isReaderTest = (f: { name: string }): boolean => f.name === 'Reader test results'

export function ReaderReport({ data, details }: { data: ReaderReportData; details: boolean }) {
  const qs = data.questions
  const answered = qs.filter((q) => q.verdict === 'answered')
  const missing = qs.filter((q) => q.verdict === 'missing')
  // A verdict the Assembler does not know blocks like a missing one (reader_test.py KNOWN_VERDICTS), so it is not 'unsure'.
  const unread = qs.filter((q) => q.verdict !== 'answered' && q.verdict !== 'missing' && q.verdict !== 'uncertain')
  const unsure = qs.filter((q) => q.verdict === 'uncertain')
  const found = [...missing, ...unread, ...unsure]
  const stops = missing.length + unread.length
  const tally = [missing.length ? `${missing.length} could not be answered` : '', unread.length ? `${unread.length} could not be read` : '', unsure.length ? `${unsure.length} it was not sure of` : ''].filter(Boolean).join(', and ')
  return (
    <div className="max-w-[56rem]">
      <section aria-labelledby="reader-summary">
        <h2 id="reader-summary" className="text-h2 font-bold text-anchor">{answered.length} of {qs.length} questions answered</h2>
        <p className="prose-measure mt-2">
          {data.mode === 'manual' ? `A person, working from the finished set alone, answered ${qs.length} fixed questions from it.` : `A separate AI model read only the finished set and answered ${qs.length} fixed questions from it.`}
          {found.length === 0 ? ' It answered every one.' : ` ${tally}.`}
        </p>
      </section>

      {found.length > 0 && (
        <section aria-labelledby="reader-found-q" className="mt-8">
          <h2 id="reader-found-q" className="text-h2 font-bold text-anchor">What needs a person: {plural(found.length, 'question')}</h2>
          <p className="prose-measure mt-2">
            {unread.length ? 'A question the documents do not answer, or an answer that could not be read, stops the draft.' : missing.length ? 'A question the documents do not answer stops the draft.' : 'The reader was unsure of these, so they are owed items and do not stop a draft.'}
          </p>
          <ul className="mt-4 border-t-2 border-anchor">
            {found.map((q) => (
              <li key={q.id} className="border-b border-rule py-5">
                <p className="flex gap-3 font-bold text-ink">
                  {q.verdict !== 'uncertain' ? <CircleX aria-hidden size={22} className="mt-0.5 shrink-0 text-alert" /> : <CircleStop aria-hidden size={22} className="mt-0.5 shrink-0 text-ink" />}
                  <span className="min-w-0 break-words">Question {q.id}: {q.question}</span>
                </p>
                <p className="mt-1 pl-[34px] text-ui font-bold text-ink">{q.verdict === 'missing' ? 'Not answered' : q.verdict === 'uncertain' ? 'Unsure, owed' : 'Answer could not be read'}</p>
                {q.section && <p className="pl-[34px] text-ui text-ink-quiet">It draws on {sectionsOf(q.section)}.</p>}
                {!q.answer && q.verdict === 'missing' && <p className="mt-3 pl-[34px] text-ui">The reader found no answer to this in the set, so none is recorded.</p>}
                {q.answer && (
                  <div className="mt-3 ml-[34px] border-l-4 border-rule-strong bg-surface-quiet px-4 pb-4 pt-1">
                    <p className="mt-3 text-caption font-bold text-ink">What the reader said</p>
                    <Markdown text={q.answer} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="reader-ok" className="mt-10">
        <h2 id="reader-ok" className="text-h2 font-bold text-anchor">Answered: {answered.length}</h2>
        <ul className="mt-3 border-t border-rule">
          {answered.map((q) => (
            <li key={q.id} className="border-b border-rule">
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 py-2 text-ui">
                  <CircleCheck aria-hidden size={20} className="mt-0.5 shrink-0 text-success" />
                  <span className="min-w-0 grow break-words">
                    <span className="font-bold text-ink">Question {q.id}: {q.question}</span>
                    <span className="block text-caption text-ink-quiet">Answered.{q.section ? ` It draws on ${sectionsOf(q.section)}.` : ''}</span>
                  </span>
                  <ChevronDown aria-hidden size={18} className="mt-1 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="mb-4 ml-8"><Markdown text={q.answer || 'No answer text was recorded.'} /></div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      {details && (
        <p className="prose-measure mt-8 text-caption text-ink-quiet">
          Read by {data.model_id ?? 'a model not named in the file'}{typeof data.usage?.cost_usd === 'number' ? `, at a cost of $${data.usage.cost_usd.toFixed(2)}` : ''}.
        </p>
      )}
    </div>
  )
}
