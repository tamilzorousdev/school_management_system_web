import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { CalendarDays, Layers, Soup, UtensilsCrossed } from 'lucide-react'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs, type PageTab } from '@/components/common/page-tabs'
import { useCanteenMenuAccess } from '../api-menu'
import { MenuCategoriesTab } from '../components/menu-categories-tab'
import { MenuDailyTab } from '../components/menu-daily-tab'
import { MenuItemsTab } from '../components/menu-items-tab'
import { MenuMealsTab } from '../components/menu-meals-tab'
import type { CanteenMenuSearchPatch, CanteenMenuTab } from '../search-menu'

const route = getRouteApi('/_app/canteen/menu')

const TABS: PageTab<CanteenMenuTab>[] = [
  { value: 'items', label: 'Food items', icon: Soup },
  { value: 'categories', label: 'Categories', icon: Layers },
  { value: 'meals', label: 'Meals & combos', icon: UtensilsCrossed },
  { value: 'daily', label: 'Daily menu', icon: CalendarDays },
]

export function CanteenMenuPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/menu' })
  const access = useCanteenMenuAccess()

  const onChange = (patch: CanteenMenuSearchPatch) =>
    navigate({
      search: (prev) => ({ ...prev, ...('page' in patch ? {} : { page: 1 }), ...patch }),
      replace: true,
    })

  const go = (tab: CanteenMenuTab) => navigate({ search: { tab, page: 1 } })
  const props = { search, onChange, canManage: access.manage }

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Menu management'
        description='Food categories and items, meals and combos, and what is on sale each day.'
      />
      <PageTabs label='Menu sections' value={search.tab} onChange={go} tabs={TABS} />
      {search.tab === 'items' && <MenuItemsTab {...props} />}
      {search.tab === 'categories' && <MenuCategoriesTab {...props} />}
      {search.tab === 'meals' && <MenuMealsTab {...props} />}
      {search.tab === 'daily' && <MenuDailyTab {...props} />}
    </Page>
  )
}
