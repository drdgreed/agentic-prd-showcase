// The client for the Python sidecar (D10): NDJSON over the child's stdin/stdout, no port.
// Each call gets an id and a time limit; replies are matched by id; events are passed on.
// If the sidecar exits, every waiting call fails with a plain message, `onDown` says what
// happened, and the sidecar is started once more. No Electron import here, so the tests
// can drive it with a stand-in child process. Its log lines name the method, the code and
// the time taken, never what a reply or an error said (governance M7).
import type { ChildProcess } from 'node:child_process'
import { LineDecoder, leadingId, MAX_LINE } from './framing'
import { errorCode } from './log'

export class SidecarError extends Error {
  constructor(readonly code: string, message: string, readonly detail?: unknown) {
    super(message)
  }
}

export const MESSAGES = {
  timeout: (seconds: number) => `PRD Builder’s helper did not answer within ${seconds} seconds, so PRD Builder stopped waiting. Try again; if it keeps happening, quit PRD Builder and open it again.`,
  crashed: 'PRD Builder’s helper stopped unexpectedly, so the last action did not finish. PRD Builder has started it again: try the action once more.',
  gone: 'PRD Builder’s helper stopped and could not be started again. Quit PRD Builder and open it again. The details are in the log.',
  stopped: 'PRD Builder is closing, so the action did not finish.',
  tooLarge: 'PRD Builder’s helper sent an answer larger than 1 MB, so it was set aside. The details are in the log.'
}

export interface SidecarOptions {
  /** Start the child process (the command comes from locate.ts). */
  spawn: () => ChildProcess
  onEvent: (name: string, data: unknown) => void
  onDown: (message: string) => void
  log: (line: string) => void
  onStderr?: (chunk: Buffer) => void
  timeoutFor?: (method: string) => number
  /** How many times to start the sidecar again after it exits on its own. */
  restarts?: number
}

interface Pending { method: string; started: number; resolve: (v: unknown) => void; reject: (e: SidecarError) => void; timer: NodeJS.Timeout }

export class Sidecar {
  private child?: ChildProcess
  private pending = new Map<number, Pending>()
  private next = 0
  private restartsLeft: number
  private stopping = false
  private gone = false
  private failedMessage?: string
  private exitWaiters: (() => void)[] = []
  ready = false
  /** The methods the sidecar announced in sidecar.ready. */
  methods: string[] = []

  constructor(private readonly o: SidecarOptions) {
    this.restartsLeft = o.restarts ?? 1
  }

  start(): void {
    this.ready = false
    this.failedMessage = undefined
    let child: ChildProcess
    try {
      child = this.o.spawn()
    } catch (e) {
      this.o.log(`sidecar did not start (${errorCode(e)})`)
      this.gone = true
      this.o.onDown(MESSAGES.gone)
      return
    }
    this.child = child
    const decoder = new LineDecoder((line) => this.onLine(line), (head, bytes) => this.onOversize(head, bytes))
    child.stdout?.on('data', (chunk: Buffer) => decoder.push(chunk))
    child.stderr?.on('data', (chunk: Buffer) => this.o.onStderr?.(chunk))
    child.stdin?.on('error', (e) => this.o.log(`sidecar stdin error (${errorCode(e)})`))
    child.on('error', (e) => { this.o.log(`sidecar process error (${errorCode(e)})`); this.onExit(child, null, null) })
    child.on('exit', (code, signal) => this.onExit(child, code, signal))
  }

  call(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    if (this.gone || !this.child) return Promise.reject(new SidecarError('sidecar_down', this.stopping ? MESSAGES.stopped : MESSAGES.gone))
    const id = ++this.next
    const ms = this.o.timeoutFor?.(method) ?? 30_000
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        this.o.log(`call ${id} ${method} timed out after ${ms} ms`)
        reject(new SidecarError('timeout', MESSAGES.timeout(Math.round(ms / 1000))))
      }, ms)
      this.pending.set(id, { method, started: Date.now(), resolve, reject, timer })
      this.child!.stdin?.write(JSON.stringify({ id, method, params }) + '\n')
    })
  }

  /** Close stdin (the sidecar exits at EOF); kill it if it has not gone within `graceMs`. */
  stop(graceMs = 3000): Promise<void> {
    this.stopping = true
    const child = this.child
    if (!child) return Promise.resolve()
    return new Promise((resolve) => {
      const timer = setTimeout(() => { child.kill('SIGTERM'); resolve() }, graceMs)
      this.exitWaiters.push(() => { clearTimeout(timer); resolve() })
      child.stdin?.end()
    })
  }

  private onLine(line: string): void {
    let msg: { id?: unknown; result?: unknown; error?: { code?: string; message?: string; detail?: unknown }; event?: string; data?: unknown }
    try {
      msg = JSON.parse(line)
    } catch {
      this.o.log(`sidecar wrote a line that is not JSON (${line.length} characters)`)
      return
    }
    if (typeof msg.event === 'string') {
      if (msg.event === 'sidecar.ready') {
        this.ready = true
        this.methods = ((msg.data as { methods?: unknown })?.methods as string[] | undefined) ?? []
      }
      else if (msg.event === 'sidecar.failed') this.failedMessage = (msg.data as { message?: string })?.message
      else this.o.onEvent(msg.event, msg.data)
      return
    }
    const p = typeof msg.id === 'number' ? this.pending.get(msg.id) : undefined
    if (!p) {
      this.o.log(`sidecar reply for no waiting call (id ${typeof msg.id === 'number' ? msg.id : typeof msg.id})`)
      return
    }
    this.pending.delete(msg.id as number)
    clearTimeout(p.timer)
    const ms = Date.now() - p.started
    if (msg.error) {
      this.o.log(`${p.method} ${String(msg.error.code ?? 'error').slice(0, 60)} ${ms} ms`)
      p.reject(new SidecarError(msg.error.code ?? 'error', msg.error.message ?? MESSAGES.gone, msg.error.detail))
    } else {
      this.o.log(`${p.method} ok ${ms} ms`)
      p.resolve(msg.result)
    }
  }

  private onOversize(head: string, bytes: number): void {
    const id = leadingId(head)
    const p = typeof id === 'number' ? this.pending.get(id) : undefined
    this.o.log(`sidecar line over ${MAX_LINE} bytes (${bytes}+) dropped${p ? ` (${p.method})` : ''}`)
    if (p && typeof id === 'number') {
      this.pending.delete(id)
      clearTimeout(p.timer)
      p.reject(new SidecarError('too_large', MESSAGES.tooLarge))
    }
  }

  private failAll(code: string, message: string): void {
    for (const [, p] of this.pending) {
      clearTimeout(p.timer)
      p.reject(new SidecarError(code, message))
    }
    this.pending.clear()
  }

  private onExit(child: ChildProcess, code: number | null, signal: NodeJS.Signals | null): void {
    if (child !== this.child) return // already handled (error and exit both fire)
    this.child = undefined
    this.o.log(`sidecar exited (code ${code}, signal ${signal})`)
    this.exitWaiters.splice(0).forEach((w) => w())
    if (this.stopping) return this.failAll('sidecar_down', MESSAGES.stopped)
    const said = this.failedMessage
    if (this.restartsLeft > 0) {
      this.restartsLeft -= 1
      this.failAll('sidecar_down', MESSAGES.crashed)
      this.o.onDown(said ? `${said} PRD Builder is starting its helper again.` : MESSAGES.crashed)
      this.start()
    } else {
      this.gone = true
      this.failAll('sidecar_down', MESSAGES.gone)
      this.o.onDown(said ? `${said} ${MESSAGES.gone}` : MESSAGES.gone)
    }
  }
}
