import { ExperienceBoundary } from '@/components/experience'
import { ChatBoundary } from '@/components/chat/state'
import { ConnectionBoundary } from '@/components/integration/connection'
import { MosaicDashboard } from '@/components/mosaic-dashboard'

export default function Page({ liveVoice = false, developer = false }: { liveVoice?: boolean; developer?:boolean }) {
  return <ExperienceBoundary developer={developer}><ConnectionBoundary><ChatBoundary><MosaicDashboard liveVoice={liveVoice} /></ChatBoundary></ConnectionBoundary></ExperienceBoundary>
}
