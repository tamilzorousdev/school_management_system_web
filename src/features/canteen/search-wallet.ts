import { z } from 'zod'
import { WALLET_KINDS } from './api-sales'

export const WALLET_TABS = ['low', 'transactions'] as const
export type WalletTab = (typeof WALLET_TABS)[number]

export const canteenWalletSearchSchema = z.object({
  tab: z.enum(WALLET_TABS).catch('low'),
  page: z.coerce.number().int().min(1).catch(1),
  diner_id: z.coerce.number().int().min(1).optional().catch(undefined),
  kind: z.enum(WALLET_KINDS).optional().catch(undefined),
  sort: z.enum(['created_at', 'amount']).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export type CanteenWalletSearch = z.infer<typeof canteenWalletSearchSchema>
