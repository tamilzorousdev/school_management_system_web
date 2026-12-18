import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ExternalLink, Undo2 } from 'lucide-react'
import { CalendarIcon, CheckCircleIcon, EditIcon, ImageIcon, PauseIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState, ErrorState } from '@/components/common/display'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { SegmentedControl } from '@/components/common/segmented-control'
import type { BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { can, useMe } from '@/features/auth/api'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'
import {
  appBannersApi,
  useAppBannerInsights,
  useAppBanners,
  useBannerMutation,
  type AppBanner,
  type BannerAudience,
  type BannerState,
} from '../api'
import { BannerFormModal } from '../components/banner-form-modal'
import { AUDIENCE_LABELS, STATE_LABELS, STATE_TONE } from '../labels'
import type { AppBannersSearch } from '../search'

const route = getRouteApi('/_app/app-banners')
const LIMIT = 10

const CARD_TONE: Record<BannerState, Insight['tone']> = {
  live: 'success',
  scheduled: 'info',
  ended: 'neutral',
  paused: 'warning',
}

const safeBannerLink = (url: string | null) => {
  const trimmed = url?.trim()
  return trimmed && /^https?:\/\//i.test(trimmed) ? trimmed : null
}

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

export function AppBannersPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/app-banners' })
  const setSearch = (patch: Partial<AppBannersSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const canManage = can(useMe().data, 'notifications.send')
  const list = useAppBanners({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    state: search.state,
    audience: search.audience,
  })
  const insights = useAppBannerInsights()
  const [editing, setEditing] = useState<AppBanner | 'new' | null>(null)
  const [removing, setRemoving] = useState<AppBanner | null>(null)
  const remove = useBannerMutation((id: number) => appBannersApi.remove(id))
  const toggle = useBannerMutation((banner: AppBanner) =>
    appBannersApi.update(banner.id, { is_active: !banner.is_active })
  )

  useShortcut('banners.create', () => setEditing('new'), { enabled: canManage })

  const counts = insights.data
  const card = (state: BannerState, icon: Insight['icon'], hint: string): Insight => ({
    key: state,
    label: STATE_LABELS[state],
    value: counts?.[state] ?? 0,
    hint,
    icon,
    tone: CARD_TONE[state],
    active: search.state === state,
    onClick: () => setSearch({ state: search.state === state ? undefined : state }),
  })
  const cards: Insight[] = [
    card('live', CheckCircleIcon, 'Showing in the apps today'),
    card('scheduled', CalendarIcon, 'Start on a later date'),
    card('ended', ImageIcon, 'Past their last day'),
    card('paused', PauseIcon, 'Hidden by the office'),
  ]
  const filtered = Boolean(search.state || search.audience || search.search)
  const rows = list.data?.items ?? []

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='App banners'
        description='Banners for the home screen of the Staff app and the Parent app: events, holidays and notices, with or without an image, shown between two dates.'
        actions={
          canManage && (
            <Button size='sm' onClick={() => setEditing('new')}>
              <PlusIcon />
              Add banner
            </Button>
          )
        }
      />
      <InsightCards items={cards} loading={!counts} />
      <ListToolbar
        summary={
          list.data ? `${list.data.total} ${list.data.total === 1 ? 'banner' : 'banners'}` : ''
        }
        onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Title or message'
          label='Search banners'
        />
        <FilterSelect
          id='banner-audience-filter'
          label='Filter by app'
          allLabel='Every app'
          value={search.audience}
          options={(Object.keys(AUDIENCE_LABELS) as BannerAudience[]).map((value) => ({
            value,
            label: AUDIENCE_LABELS[value],
          }))}
          onChange={(value) => setSearch({ audience: value as BannerAudience | undefined })}
        />
      </ListToolbar>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Banners</h2>
            <SegmentedControl
              label='Filter banners'
              value={search.state ?? 'all'}
              onChange={(value) =>
                setSearch({ state: value === 'all' ? undefined : (value as BannerState) })
              }
              options={[
                { value: 'all', label: 'All' },
                { value: 'live', label: 'Live' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'paused', label: 'Paused' },
                { value: 'ended', label: 'Ended' },
              ]}
            />
          </div>
          <span className='text-xs text-muted-foreground'>
            {list.data
              ? `${list.data.total} ${list.data.total === 1 ? 'banner' : 'banners'}`
              : 'Showing on the app home screen'}
          </span>
        </div>
        {list.isError ? (
          <ErrorState message={list.error.message} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <div className='grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3'>
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className='h-64' />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title={filtered ? 'No banners match' : 'No banners yet'}
            description={
              filtered
                ? 'Change or clear the filters.'
                : 'Add a banner for an event, a holiday or a notice, with or without an image. It shows on the app home screen between the dates you choose.'
            }
          />
        ) : (
          <ul className='grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3' aria-label='App banners'>
            {rows.map((banner) => {
              const linkHref = safeBannerLink(banner.link_url)
              const preview = banner.image ? (
                <img
                  src={banner.image.url}
                  alt={banner.title}
                  className='size-full object-cover'
                />
              ) : (
                <div className='grid size-full place-items-center'>
                  <ImageIcon className='size-6 text-muted-foreground' />
                </div>
              )
              return (
                <li
                  key={banner.id}
                  className='grid content-start overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-xs'
                >
                  {linkHref ? (
                    <a
                      href={linkHref}
                      target='_blank'
                      rel='noopener noreferrer'
                      aria-label={`Open link for ${banner.title}`}
                      className='block aspect-[3/1] w-full overflow-hidden bg-muted transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                    >
                      {preview}
                    </a>
                  ) : (
                    <div className='aspect-[3/1] w-full overflow-hidden bg-muted'>{preview}</div>
                  )}
                  <div className='grid gap-2.5 p-3.5'>
                    <div className='flex items-start justify-between gap-2'>
                      {linkHref ? (
                        <a
                          href={linkHref}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='min-w-0 text-[13px] leading-[18px] font-semibold text-slate-900 hover:text-primary hover:underline dark:text-slate-100'
                        >
                          {banner.title}
                        </a>
                      ) : (
                        <span className='min-w-0 text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                          {banner.title}
                        </span>
                      )}
                      <StatusPill
                        tone={toPillTone(STATE_TONE[banner.state])}
                        label={STATE_LABELS[banner.state]}
                      />
                    </div>
                    {banner.message && (
                      <p className='text-[12.5px] leading-[18px] text-slate-500 dark:text-slate-400'>
                        {banner.message}
                      </p>
                    )}
                    <div className='flex flex-wrap gap-1.5 text-xs'>
                      <StatusPill tone='neutral' label={AUDIENCE_LABELS[banner.audience]} />
                      <StatusPill
                        tone='neutral'
                        label={`${formatDate(banner.starts_on)} – ${formatDate(banner.ends_on)}`}
                      />
                      {linkHref && (
                        <a
                          href={linkHref}
                          target='_blank'
                          rel='noopener noreferrer'
                          title={linkHref}
                          className='inline-flex items-center gap-1 rounded-full bg-info/10 px-2.5 py-0.5 text-[11px] font-semibold text-info hover:bg-info/20 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                        >
                          <ExternalLink className='size-3' />
                          Opens a link
                        </a>
                      )}
                    </div>
                    {canManage && (
                      <div className='flex justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800'>
                        <Button
                          size='sm'
                          variant='ghost'
                          aria-label={`${banner.is_active ? 'Pause' : 'Resume'} ${banner.title}`}
                          loading={toggle.isPending && toggle.variables?.id === banner.id}
                          className='text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                          onClick={async () => {
                            try {
                              await toggle.mutateAsync(banner)
                              alerts.success(banner.is_active ? 'Banner paused' : 'Banner resumed')
                            } catch (error) {
                              alerts.error(toApiError(error).message)
                            }
                          }}
                        >
                          {banner.is_active ? <PauseIcon /> : <Undo2 />}
                          {banner.is_active ? 'Pause' : 'Resume'}
                        </Button>
                        <Button
                          size='icon-sm'
                          variant='ghost'
                          title='Edit banner'
                          aria-label={`Edit ${banner.title}`}
                          className='text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                          onClick={() => setEditing(banner)}
                        >
                          <EditIcon className='size-4' />
                        </Button>
                        <Button
                          size='icon-sm'
                          variant='ghost'
                          title='Delete banner'
                          aria-label={`Delete ${banner.title}`}
                          className='text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400'
                          onClick={() => setRemoving(banner)}
                        >
                          <TrashIcon className='size-4' />
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      {editing && (
        <BannerFormModal
          banner={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title='Delete this banner?'
        description='It disappears from the apps straight away.'
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!removing) return
          try {
            await remove.mutateAsync(removing.id)
            alerts.success('Banner deleted')
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
          setRemoving(null)
        }}
      />
    </Page>
  )
}
