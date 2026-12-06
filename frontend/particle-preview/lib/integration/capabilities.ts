/** User-facing alpha status. Classification never changes transport or grants access. */
export type CapabilityKind = 'verified-live' | 'acceptance-open' | 'demonstration' | 'disabled' | 'resource-deferred';
export type Capability = { kind: CapabilityKind; label: string; detail: string };
export type CapabilityContext = { demo?: boolean; privateUnlocked?: boolean; deferred?: boolean; connected?: boolean; liveVoice?: boolean };

export function capabilityFor(section: string, context: CapabilityContext = {}): Capability {
  if (section === 'chat') {
    if (context.demo) return { kind:'demonstration', label:'Explicit demo', detail:'Synthetic responses stay separate from private chat.' };
    if (context.deferred) return { kind:'resource-deferred', label:'Resource deferred', detail:'Admission paused this request; no automatic model retry.' };
    return { kind:'acceptance-open', label:'Live transport · owner acceptance open', detail:'Real streaming requires separate owner verification.' };
  }
  if (['notes','tasks','memory','knowledge'].includes(section)) {
    if (context.demo !== false) return { kind:'demonstration', label:'Disposable fixture', detail:'Records exist only in this page session.' };
    if (!context.privateUnlocked) return { kind:'disabled', label:'Private data locked', detail:'A separate productivity unlock is required.' };
    return { kind:'acceptance-open', label:'Private local · owner acceptance open', detail:'Manual operations use reviewed local routes without loading a model.' };
  }
  if (section === 'voice') return context.liveVoice ? { kind:'acceptance-open', label:'Owner controlled live voice', detail:'Native debug mode only · English physical acceptance open.' } : { kind:'demonstration', label:'Fixture only', detail:'No microphone, synthesis or physical playback is connected.' };
  if (section === 'capture') return { kind:'demonstration', label:'Fixture only', detail:'No microphone, recording or owner transcript is accessed.' };
  if (['models','resources'].includes(section)) {
    if (context.demo) return { kind:'demonstration', label:'Explicit demo', detail:'Synthetic readings are separate from local backend telemetry.' };
    if (context.connected) return { kind:'verified-live', label:'Live read-only diagnostics', detail:'Local backend data; model inference remains separately admitted.' };
    return { kind:'disabled', label:'Local diagnostics unavailable', detail:'Reconnect the local backend to inspect live readings.' };
  }
  return { kind:'disabled', label:'Preview only', detail:'This workspace has no reviewed live operation in the alpha.' };
}
