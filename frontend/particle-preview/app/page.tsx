import { ConnectionBoundary } from '@/components/integration/connection'
import { MosaicDashboard } from '@/components/mosaic-dashboard'

export default function Page() {
  return <ConnectionBoundary><MosaicDashboard /></ConnectionBoundary>
}
