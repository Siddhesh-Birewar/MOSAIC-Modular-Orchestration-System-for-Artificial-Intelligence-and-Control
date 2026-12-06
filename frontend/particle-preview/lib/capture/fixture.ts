/** In-memory Capture fixture. It never opens a microphone, file or backend connection. */
import { type CaptureEvent, type CaptureSessionPort, type CaptureSnapshot,
  type CaptureState, type RawCheckpoint } from './integration.ts';

const RATE = 16000;
const ID = '00000000-0000-4000-8000-000000000004';
export class CaptureFixture implements CaptureSessionPort {
  private state: CaptureState = 'idle';
  private elapsed = 0;
  private frames = 0;
  private covered = 0;
  private sequence = 0;
  private events: CaptureEvent[] = [];
  private raw = new Map<string,RawCheckpoint>();

  private emit(kind: CaptureEvent['kind'], data: Record<string,unknown>): void {
    this.events.push({version:1,session_id:ID,sequence:++this.sequence,kind,
      elapsed_seconds:this.elapsed,data});
  }
  private change(next: CaptureState): CaptureSnapshot {
    this.state=next;this.emit('state',{state:next});return this.value();
  }
  private require(allowed: CaptureState[]): void {
    if (!allowed.includes(this.state)) throw new Error('capture_invalid_transition');
  }
  async start(): Promise<CaptureSnapshot> { this.require(['idle']);return this.change('starting'); }
  async pause(): Promise<CaptureSnapshot> { this.require(['recording']);return this.change('pausing'); }
  async resume(): Promise<CaptureSnapshot> { this.require(['paused']);return this.change('resuming'); }
  async stop(): Promise<CaptureSnapshot> {
    this.require(['starting','recording','pausing','paused','resuming']);return this.change('stopping');
  }
  async cancel(): Promise<CaptureSnapshot> {
    this.require(['idle','starting','recording','pausing','paused','resuming','stopping','draining','cancelling']);
    if (this.state==='idle') { this.state='cancelled';return this.value(); }
    return this.change('cancelling');
  }
  /** A worker acknowledgment, distinct from the pending control response. */
  acknowledge(): CaptureSnapshot {
    const next: Partial<Record<CaptureState,CaptureState>> = {
      starting:'recording',pausing:'paused',resuming:'recording',stopping:'draining',
      draining:'completed',cancelling:'cancelled',
    };
    const target=next[this.state];
    if (!target) throw new Error('capture_invalid_acknowledgment');
    if (target==='completed' && this.frames>0) this.covered=this.frames;
    const sample=this.change(target);
    if (['completed','cancelled'].includes(target)) this.emit('finished',{state:target});
    return sample;
  }
  advance(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds<0 || this.elapsed+seconds>1800) throw new Error('invalid_fixture_duration');
    this.elapsed+=seconds;
    if (this.state==='recording') {
      this.frames+=Math.round(seconds*RATE);
      this.emit('audio_progress',{captured_frames:this.frames,epoch:0});
    }
  }
  addSyntheticCheckpoint(): RawCheckpoint {
    this.require(['recording','paused','draining']);
    const chunk=this.raw.size+1;
    const id=`C${String(chunk).padStart(4,'0')}`;
    const row: RawCheckpoint = {source_id:id,record_sequence:chunk,start_frame:this.covered,
      end_frame:Math.max(this.covered+1,this.frames),text:'Synthetic raw transcript for review.',
      display_text:'Synthetic raw transcript for review.',
      warnings:['stt_accuracy_unverified'],review_required:true};
    this.covered=row.end_frame;this.raw.set(id,row);
    this.emit('transcript_checkpoint',{chunk,covered_frames:this.covered,review_required:true});
    return row;
  }
  private value(): CaptureSnapshot {
    return {version:1,session_id:ID,state:this.state,category:null,captured_frames:this.frames,
      transcribed_through_frame:this.covered,chunks:this.raw.size,pending_chunks:0,
      last_event_sequence:this.sequence,audio_coverage_complete:this.state==='completed' && this.frames>0 && this.frames===this.covered,
      linguistic_completeness:'unverified',worker_reaped:['completed','cancelled'].includes(this.state)};
  }
  async snapshot(): Promise<CaptureSnapshot> { return this.value(); }
  async eventsAfter(sequence: number): Promise<{version:1;events:CaptureEvent[];history_truncated:boolean}> {
    return {version:1,events:this.events.filter(event=>event.sequence>sequence),history_truncated:false};
  }
  async readRawCheckpoint(sourceId: string): Promise<RawCheckpoint> {
    const row=this.raw.get(sourceId);
    if (!row) throw new Error('capture_checkpoint_missing');
    return row;
  }
}
