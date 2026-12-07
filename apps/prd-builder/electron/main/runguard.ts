// While a full draft runs: keep the Mac from suspending the app, and ask before quitting.
// A run is active from runs.start or its first run.progress until run.ended or runs.stop.
import { app, BrowserWindow, dialog, powerSaveBlocker } from 'electron'
import { errorCode } from './log'

export const QUIT_BUTTONS = ['Stop the draft and quit', 'Keep it running and quit', 'Cancel'] as const

export class RunGuard {
  private active = new Set<string>()
  private blocker?: number
  private quitting = false

  constructor(private readonly stopRun: (sessionId: string) => Promise<unknown>, private readonly log: (line: string) => void) {}

  started(sessionId: string): void {
    this.active.add(sessionId)
    this.sync()
  }

  ended(sessionId: string): void {
    this.active.delete(sessionId)
    this.sync()
  }

  get running(): string[] {
    return [...this.active]
  }

  private sync(): void {
    if (this.active.size && this.blocker === undefined) {
      this.blocker = powerSaveBlocker.start('prevent-app-suspension')
      this.log('run active: sleep blocked')
    } else if (!this.active.size && this.blocker !== undefined) {
      powerSaveBlocker.stop(this.blocker)
      this.blocker = undefined
      this.log('no run active: sleep allowed')
    }
  }

  install(): void {
    app.on('before-quit', (e) => {
      if (this.quitting || !this.active.size) return
      e.preventDefault()
      void this.ask()
    })
  }

  private async ask(): Promise<void> {
    const win = BrowserWindow.getAllWindows().find((w) => w.isVisible())
    const o = {
      type: 'warning' as const, buttons: [...QUIT_BUTTONS], defaultId: 2, cancelId: 2, noLink: true,
      message: 'A full draft is still running.',
      // D43: a stopped draft keeps what it wrote; the Draft stop lists it, each file with what happened to it.
      detail: 'Stop the draft and quit: the draft stops where it is. The files it has written so far are kept, and the Draft ' +
        'stop shows what each one is. You can start the draft again later.\n\n' +
        'Keep it running and quit: the draft carries on after PRD Builder closes, and this Mac stays awake until it ends. ' +
        'PRD Builder picks it up again the next time it opens.'
    }
    const { response } = win ? await dialog.showMessageBox(win, o) : await dialog.showMessageBox(o)
    if (response === 2) return
    if (response === 0) {
      for (const sid of this.running) {
        await this.stopRun(sid).catch((e: unknown) => this.log(`stopping the run for quit failed (${errorCode(e)})`))
      }
    } else this.log('quit with a run still going; it continues under caffeinate')
    this.quitting = true
    app.quit()
  }
}
