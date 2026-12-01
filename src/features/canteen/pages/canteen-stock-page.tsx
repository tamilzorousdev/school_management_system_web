import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Package, Salad, ShoppingCart, Truck } from 'lucide-react'
import { EmptyState } from '@/components/common/display'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs, type PageTab } from '@/components/common/page-tabs'
import { useSupplyAccess } from '../api-supply'
import { StockItemsTab } from '../components/stock-items-tab'
import { SuppliersTab } from '../components/supply-suppliers-tab'
import { PurchasesTab } from '../components/supply-purchases-tab'
import { WasteTab } from '../components/waste-tab'
import type { CanteenStockSearchPatch, CanteenStockTab } from '../search-stock'

const route = getRouteApi('/_app/canteen/stock')

const TABS: PageTab<CanteenStockTab>[] = [
  { value: 'stock', label: 'Food inventory', icon: Package },
  { value: 'suppliers', label: 'Suppliers', icon: Truck },
  { value: 'purchases', label: 'Purchases', icon: ShoppingCart },
  { value: 'waste', label: 'Food waste', icon: Salad },
]

export function CanteenStockPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/stock' })
  const access = useSupplyAccess()

  const onChange = (patch: CanteenStockSearchPatch) =>
    navigate({
      search: (prev) => ({ ...prev, ...('page' in patch ? {} : { page: undefined }), ...patch }),
      replace: true,
    })

  const go = (tab: CanteenStockTab) => navigate({ search: { tab } })
  const props = { search, onChange, access }

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Stock & purchases'
        description='Raw materials in the store, suppliers, purchase orders and food waste.'
      />
      {access.ready && !access.view ? (
        <EmptyState
          icon={Package}
          title='No access to the canteen'
          description='Ask the school admin for the canteen permission.'
        />
      ) : (
        <>
          <PageTabs label='Stock sections' value={search.tab} onChange={go} tabs={TABS} />
          {search.tab === 'stock' && <StockItemsTab {...props} />}
          {search.tab === 'suppliers' && <SuppliersTab {...props} />}
          {search.tab === 'purchases' && <PurchasesTab {...props} />}
          {search.tab === 'waste' && <WasteTab {...props} />}
        </>
      )}
    </Page>
  )
}
