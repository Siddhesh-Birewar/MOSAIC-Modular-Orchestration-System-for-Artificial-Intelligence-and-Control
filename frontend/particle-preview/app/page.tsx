import { ChatBoundary } from '@/components/chat/state'
import { ConnectionBoundary } from '@/components/integration/connection'
import { MosaicDashboard } from '@/components/mosaic-dashboard'

export default function Page({ liveVoice = false }: { liveVoice?: boolean }) {
  return <ConnectionBoundary><ChatBoundary><MosaicDashboard liveVoice={liveVoice} /></ChatBoundary></ConnectionBoundary>
}
