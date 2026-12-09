import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  ArrowDownToLine,
  Banknote,
  ShoppingBag,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react'
import { PlusIcon } from '@/components/common/icon'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs, type PageTab } from '@/components/common/page-tabs'
import { Button } from '@/components/ui/button'
import { useWalletSummary } from '../api-sales'
import { WalletActionModal, type WalletActionTarget } from '../components/wallet-action-modal'
import { WalletLowTab } from '../components/wallet-low-tab'
import { WalletTransactionsTab } from '../components/wallet-transactions-tab'
import { money } from '../labels-sales'
import type { CanteenWalletSearch, WalletTab } from '../search-wallet'

const route = getRouteApi('/_app/canteen/wallet')

const TABS: PageTab<WalletTab>[] = [
  { value: 'low', label: 'Low balance', icon: TriangleAlert },
  { value: 'transactions', label: 'Transactions', icon: ArrowDownToLine },
]

export function CanteenWalletPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/wallet' })
  const [action, setAction] = useState<WalletActionTarget | null>(null)
  const summary = useWalletSummary()
  const data = summary.data

  const setSearch = (patch: Partial<CanteenWalletSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  const setPage = (page: number) => navigate({ search: (prev) => ({ ...prev, page }) })

  const setTab = (tab: WalletTab) =>
    navigate({ search: (prev) => ({ tab, diner_id: prev.diner_id, page: 1 }), replace: true })

  const cards: Insight[] = [
    {
      key: 'liability',
      label: 'Held in wallets',
      value: money(data?.total_liability ?? 0),
      hint: `${data?.diners ?? 0} diners`,
      icon: Wallet,
      tone: 'primary',
    },
    {
      key: 'topups',
      label: 'Top-ups today',
      value: money(data?.topups_today ?? 0),
      icon: Banknote,
      tone: 'success',
    },
    {
      key: 'spend',
      label: 'Spent today',
      value: money(data?.spend_today ?? 0),
      icon: ShoppingBag,
      tone: 'info',
    },
    {
      key: 'low',
      label: 'Low balances',
      value: data?.low_balance ?? 0,
      hint: 'Show the list',
      icon: Users,
      tone: 'warning',
      active: search.tab === 'low',
      onClick: () => setTab('low'),
    },
  ]

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Wallet and advance payments'
        description='Top up diner wallets, refund, correct balances and follow every wallet entry.'
        actions={
          <Button variant='primary' size='md' onClick={() => setAction({ kind: 'topup' })}>
            <PlusIcon className='size-4' />
            Top up wallet
          </Button>
        }
      />

      <InsightCards items={cards} loading={summary.isPending} />

      <PageTabs tabs={TABS} value={search.tab} onChange={setTab} label='Wallet sections' />

      {search.tab === 'low' ? (
        <WalletLowTab page={search.page} onPage={setPage} onAction={setAction} />
      ) : (
        <WalletTransactionsTab
          search={search}
          setSearch={setSearch}
          setPage={setPage}
          onAction={setAction}
        />
      )}

      <WalletActionModal target={action} onClose={() => setAction(null)} />
    </Page>
  )
}
