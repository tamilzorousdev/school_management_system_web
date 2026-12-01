import { ErrorState } from '@/components/common/display'
import { Page, PageHeader } from '@/components/common/page'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCanteenMenuAccess, useCanteenSettings } from '../api-menu'
import { SetupCountersCard } from '../components/setup-counters-card'
import { SetupSettingsForm } from '../components/setup-settings-form'

export function CanteenSetupPage() {
  const access = useCanteenMenuAccess()
  const settings = useCanteenSettings()

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Canteen setup'
        description='Opening hours, ordering and wallet rules, tax, token prefix and the serving counters.'
      />
      {settings.isError ? (
        <Card>
          <ErrorState message={settings.error.message} onRetry={() => settings.refetch()} />
        </Card>
      ) : !settings.data ? (
        <Card className='grid gap-3 p-5'>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className='h-14' />
          ))}
        </Card>
      ) : (
        <SetupSettingsForm
          key={JSON.stringify(settings.data)}
          initial={settings.data}
          canEdit={access.manage}
        />
      )}
      <SetupCountersCard canManage={access.manage} />
    </Page>
  )
}
