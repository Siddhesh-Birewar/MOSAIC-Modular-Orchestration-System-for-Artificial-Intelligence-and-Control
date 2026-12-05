import { ChatBoundary } from '@/components/chat/state'
import { ConnectionBoundary } from '@/components/integration/connection'
import { MosaicDashboard } from '@/components/mosaic-dashboard'

export default function Page() {
  return <ConnectionBoundary><ChatBoundary><MosaicDashboard /></ChatBoundary></ConnectionBoundary>
}
