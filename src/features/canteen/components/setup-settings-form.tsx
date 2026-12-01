import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormField } from '@/components/common/form-field'
import { TimePicker } from '@/components/common/time-picker'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenMenuApi, useCanteenMenuMutation, type CanteenSettings } from '../api-menu'
import { optionalNumber, textOrNull } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError, SwitchRow } from './menu-fields'

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

const schema = z
  .object({
    opens_at: z.string().regex(CLOCK, 'Choose a time'),
    closes_at: z.string().regex(CLOCK, 'Choose a time'),
    accepts_orders: z.boolean(),
    wallet_enabled: z.boolean(),
    allow_negative_balance: z.boolean(),
    allow_walk_in: z.boolean(),
    low_balance_limit: z
      .string()
      .trim()
      .min(1, 'Enter an amount')
      .refine((value) => optionalNumber(value, 0, 100000), 'Enter 0 to 100000'),
    default_daily_limit: z
      .string()
      .refine((value) => optionalNumber(value, 0, 100000), 'Enter 0 to 100000'),
    order_cutoff_minutes: z
      .string()
      .trim()
      .min(1, 'Enter minutes')
      .refine((value) => optionalNumber(value, 0, 240, true), 'Enter whole minutes from 0 to 240'),
    tax_percent: z
      .string()
      .trim()
      .min(1, 'Enter a percentage')
      .refine((value) => optionalNumber(value, 0, 50), 'Enter 0 to 50'),
    token_prefix: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{1,4}$/, 'Use 1 to 4 letters'),
    receipt_footer: z.string().trim().max(200, 'Keep it under 200 characters'),
  })
  .refine((values) => values.opens_at < values.closes_at, {
    path: ['closes_at'],
    message: 'Closing time must be after opening time',
  })
type Values = z.infer<typeof schema>

const FIELDS: (keyof Values)[] = [
  'opens_at',
  'closes_at',
  'accepts_orders',
  'wallet_enabled',
  'allow_negative_balance',
  'allow_walk_in',
  'low_balance_limit',
  'default_daily_limit',
  'order_cutoff_minutes',
  'tax_percent',
  'token_prefix',
  'receipt_footer',
]

export function SetupSettingsForm({
  initial,
  canEdit,
}: {
  initial: CanteenSettings
  canEdit: boolean
}) {
  const save = useCanteenMenuMutation(canteenMenuApi.saveSettings)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      opens_at: initial.opens_at,
      closes_at: initial.closes_at,
      accepts_orders: initial.accepts_orders,
      wallet_enabled: initial.wallet_enabled,
      allow_negative_balance: initial.allow_negative_balance,
      allow_walk_in: initial.allow_walk_in,
      low_balance_limit: String(initial.low_balance_limit),
      default_daily_limit:
        initial.default_daily_limit === null ? '' : String(initial.default_daily_limit),
      order_cutoff_minutes: String(initial.order_cutoff_minutes),
      tax_percent: String(initial.tax_percent),
      token_prefix: initial.token_prefix,
      receipt_footer: initial.receipt_footer ?? '',
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        opens_at: values.opens_at,
        closes_at: values.closes_at,
        accepts_orders: values.accepts_orders,
        wallet_enabled: values.wallet_enabled,
        allow_negative_balance: values.allow_negative_balance,
        allow_walk_in: values.allow_walk_in,
        low_balance_limit: Number(values.low_balance_limit),
        default_daily_limit: values.default_daily_limit.trim()
          ? Number(values.default_daily_limit)
          : null,
        order_cutoff_minutes: Number(values.order_cutoff_minutes),
        tax_percent: Number(values.tax_percent),
        token_prefix: values.token_prefix,
        receipt_footer: textOrNull(values.receipt_footer),
      })
      alerts.success('Canteen settings saved')
    } catch (error) {
      applyApiError(error, setError, FIELDS)
    }
  })

  const toggle = (
    name: 'accepts_orders' | 'wallet_enabled' | 'allow_negative_balance' | 'allow_walk_in',
    label: string,
    hint: string
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <SwitchRow
          id={`setup-${name}`}
          label={label}
          hint={hint}
          checked={field.value}
          disabled={!canEdit}
          onChange={field.onChange}
        />
      )}
    />
  )

  const clock = (name: 'opens_at' | 'closes_at', label: string) => (
    <FormField id={`setup-${name}`} label={label} required error={errors[name]?.message}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <TimePicker
            id={`setup-${name}`}
            value={field.value}
            disabled={!canEdit}
            clearable={false}
            invalid={Boolean(errors[name])}
            onChange={field.onChange}
          />
        )}
      />
    </FormField>
  )

  return (
    <Card className='overflow-hidden'>
      <form onSubmit={submit} noValidate className='grid gap-6 p-4 sm:p-5'>
        <RootError message={errors.root?.message} />
        <section className='grid gap-4'>
          <h2 className='font-bold'>Hours</h2>
          <div className='grid gap-4 sm:grid-cols-3'>
            {clock('opens_at', 'Opens at')}
            {clock('closes_at', 'Closes at')}
            <FormField
              id='setup-order_cutoff_minutes'
              label='Order cut-off (minutes)'
              required
              hint='New orders stop this long before closing'
              error={errors.order_cutoff_minutes?.message}
            >
              <Input
                id='setup-order_cutoff_minutes'
                inputMode='numeric'
                disabled={!canEdit}
                aria-invalid={Boolean(errors.order_cutoff_minutes)}
                {...register('order_cutoff_minutes')}
              />
            </FormField>
          </div>
        </section>

        <section className='grid gap-3'>
          <h2 className='font-bold'>Ordering and wallet</h2>
          <div className='grid gap-3 lg:grid-cols-2'>
            {toggle('accepts_orders', 'Accept orders', 'Switch off to pause all new orders.')}
            {toggle(
              'allow_walk_in',
              'Allow walk-in sales',
              'Counter billing for people without a wallet.'
            )}
            {toggle(
              'wallet_enabled',
              'Wallet payments',
              'Students and staff can pay from a prepaid wallet.'
            )}
            {toggle(
              'allow_negative_balance',
              'Allow negative balance',
              'Let wallets go below zero when buying.'
            )}
          </div>
        </section>

        <section className='grid gap-4'>
          <h2 className='font-bold'>Limits, tax and tokens</h2>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <FormField
              id='setup-low_balance_limit'
              label='Low balance alert (₹)'
              required
              hint='Wallets below this are flagged'
              error={errors.low_balance_limit?.message}
            >
              <Input
                id='setup-low_balance_limit'
                inputMode='decimal'
                disabled={!canEdit}
                aria-invalid={Boolean(errors.low_balance_limit)}
                {...register('low_balance_limit')}
              />
            </FormField>
            <FormField
              id='setup-default_daily_limit'
              label='Default daily limit (₹)'
              hint='Per student; empty means no limit'
              error={errors.default_daily_limit?.message}
            >
              <Input
                id='setup-default_daily_limit'
                inputMode='decimal'
                placeholder='No limit'
                disabled={!canEdit}
                aria-invalid={Boolean(errors.default_daily_limit)}
                {...register('default_daily_limit')}
              />
            </FormField>
            <FormField
              id='setup-tax_percent'
              label='Tax (%)'
              required
              error={errors.tax_percent?.message}
            >
              <Input
                id='setup-tax_percent'
                inputMode='decimal'
                disabled={!canEdit}
                aria-invalid={Boolean(errors.tax_percent)}
                {...register('tax_percent')}
              />
            </FormField>
            <FormField
              id='setup-token_prefix'
              label='Token prefix'
              required
              hint='1 to 4 letters'
              error={errors.token_prefix?.message}
            >
              <Input
                id='setup-token_prefix'
                maxLength={4}
                className='font-mono uppercase'
                disabled={!canEdit}
                aria-invalid={Boolean(errors.token_prefix)}
                {...register('token_prefix')}
              />
            </FormField>
          </div>
          <FormField
            id='setup-receipt_footer'
            label='Receipt footer'
            hint='Printed at the bottom of every receipt'
            error={errors.receipt_footer?.message}
          >
            <Input
              id='setup-receipt_footer'
              maxLength={200}
              placeholder='Thank you'
              disabled={!canEdit}
              {...register('receipt_footer')}
            />
          </FormField>
        </section>

        {canEdit ? (
          <div className='flex justify-end'>
            <Button type='submit' variant='primary' loading={save.isPending} disabled={!isDirty}>
              Save settings
            </Button>
          </div>
        ) : (
          <p className='text-xs text-muted-foreground'>
            Only users who manage the canteen can change these settings.
          </p>
        )}
      </form>
    </Card>
  )
}
