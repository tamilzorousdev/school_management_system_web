import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ChefHat, Soup, Table2 } from 'lucide-react'
import { DatePicker } from '@/components/common/date-picker'
import { EmptyState } from '@/components/common/display'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs, type PageTab } from '@/components/common/page-tabs'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Button } from '@/components/ui/button'
import { useSupplyAccess, type MealSlot } from '../api-supply'
import { KitchenBatchesTab } from '../components/kitchen-batches-tab'
import { KitchenQueueTab } from '../components/kitchen-queue-tab'
import { TablesTab } from '../components/tables-tab'
import { currentSlot, MEAL_SLOT, pick, todayIso } from '../labels-supply'
import { MEAL_SLOTS } from '../api-supply'
import type { CanteenKitchenSearchPatch, CanteenKitchenTab } from '../search-kitchen'

const route = getRouteApi('/_app/canteen/kitchen')

const TABS: PageTab<CanteenKitchenTab>[] = [
  { value: 'queue', label: 'Preparation queue', icon: ChefHat },
  { value: 'batches', label: 'Batches', icon: Soup },
  { value: 'tables', label: 'Tables & seating', icon: Table2 },
]

const ALL = 'all'

const slotOptions = (withAll: boolean) => [
  ...(withAll ? [{ value: ALL, label: 'All meals' }] : []),
  ...MEAL_SLOTS.map((value) => ({ value: value as string, label: MEAL_SLOT[value] })),
]

export function CanteenKitchenPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/kitchen' })
  const access = useSupplyAccess()
  const today = todayIso()
  const date = search.date ?? today
  const slot = pick(MEAL_SLOTS, search.slot)
  const tableSlot: MealSlot = slot ?? currentSlot()
  const withAll = search.tab !== 'tables'

  const onChange = (patch: CanteenKitchenSearchPatch) =>
    navigate({
      search: (prev) => ({ ...prev, ...('page' in patch ? {} : { page: undefined }), ...patch }),
      replace: true,
    })

  const go = (tab: CanteenKitchenTab) =>
    navigate({ search: (prev) => ({ tab, date: prev.date, slot: prev.slot }) })

  const props = { search, date, onChange, access }

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Kitchen & tables'
        description='What the kitchen has to cook, batches of food, and the dining hall tables.'
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <DatePicker
              id='kitchen-date'
              value={date}
              className='w-40'
              onChange={(value: string) => onChange({ date: value || undefined })}
            />
            {date !== today && (
              <Button variant='outline' onClick={() => onChange({ date: undefined })}>
                Today
              </Button>
            )}
          </div>
        }
      />
      {access.ready && !access.view ? (
        <EmptyState
          icon={ChefHat}
          title='No access to the canteen'
          description='Ask the school admin for the canteen permission.'
        />
      ) : (
        <>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <PageTabs label='Kitchen sections' value={search.tab} onChange={go} tabs={TABS} />
          </div>
          <div className='overflow-x-auto'>
            <SegmentedControl
              label='Meal'
              value={withAll ? (slot ?? ALL) : tableSlot}
              options={slotOptions(withAll)}
              onChange={(value) =>
                onChange({ slot: value === ALL ? undefined : pick(MEAL_SLOTS, value) })
              }
            />
          </div>
          {search.tab === 'queue' && <KitchenQueueTab date={date} slot={slot} access={access} />}
          {search.tab === 'batches' && <KitchenBatchesTab {...props} slot={slot} />}
          {search.tab === 'tables' && <TablesTab date={date} slot={tableSlot} access={access} />}
        </>
      )}
    </Page>
  )
}
