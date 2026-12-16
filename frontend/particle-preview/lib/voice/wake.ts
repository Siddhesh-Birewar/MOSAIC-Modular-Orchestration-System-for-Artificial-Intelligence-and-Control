/** Session-only, local wake phrase gate. No transcript is retained or logged. */
export type WakeStatus = 'off' | 'requesting' | 'armed' | 'sampling' | 'speech' | 'checking' | 'detected' | 'error';
export interface WakeCapture {
  open(signal: AbortSignal): Promise<void>;
  listen(signal: AbortSignal, bounded?:boolean): Promise<Uint8Array | null>;
  close(): void;
}

export function wakeCommand(transcript: string): string | null {
  const match = /^\s*hey[\s,]+mosaic\b[\s,.:!?-]*(.*)$/i.exec(transcript.replace(/\s+/g, ' '));
  if (!match) return null;
  const command = match[1].trim();
  return command.length <= 1000 ? command : null;
}

export class WakeSession {
  private controller: AbortController | null = null;
  private readonly capture: WakeCapture;
  private readonly transcribe: (wav: Uint8Array, signal: AbortSignal, followUp?: boolean) => Promise<string>;
  private readonly detected: (command: string) => void;
  private readonly update: (status: WakeStatus, reason?: string) => void;

  private readonly candidate:(wav:Uint8Array)=>boolean;
  constructor(capture: WakeCapture, transcribe: (wav: Uint8Array, signal: AbortSignal, followUp?: boolean) => Promise<string>,
    detected: (command: string) => void, update: (status: WakeStatus, reason?: string) => void, candidate:(wav:Uint8Array)=>boolean=()=>true) {
    this.candidate=candidate;
    this.capture = capture; this.transcribe = transcribe; this.detected = detected; this.update = update;
  }

  async arm(): Promise<void> {
    if (this.controller) return;
    const controller = new AbortController(); this.controller = controller;
    try {
      this.update('requesting');
      await this.capture.open(controller.signal);
      while (!controller.signal.aborted) {
        this.update('armed');
        const wav = await this.capture.listen(controller.signal);
        if (controller.signal.aborted) {wav?.fill(0);break;}
        if (!wav) continue;
        try {
          if(!this.candidate(wav))continue;
          this.update('checking');
          let command = wakeCommand(await this.transcribe(wav, controller.signal));
          if (controller.signal.aborted) break;
          if (command !== null) {
            this.update('detected');
            if (!command) {
              // Keep the same owner-armed microphone stream for the next utterance.
              const follow = await this.capture.listen(controller.signal,true);
              if (controller.signal.aborted) {follow?.fill(0);break;}
              if (!follow) continue;
              try {
                this.update('checking');
                command = (await this.transcribe(follow, controller.signal, true)).trim();
              } finally { follow.fill(0); }
              if (controller.signal.aborted) break;
              if (!command || command.length > 1000) continue;
            }
            this.capture.close();
            this.detected(command);
            return;
          }
        } finally { wav.fill(0); }
      }
    } catch (error) {
      if (!controller.signal.aborted)
        this.update('error', error instanceof Error ? error.message : 'wake_unavailable');
    } finally {
      if (this.controller === controller) {
        this.capture.close();
        this.controller = null;
      }
    }
  }

  stop(): void {
    this.controller?.abort();
    this.capture.close();
    this.controller = null;
    this.update('off');
  }
}
