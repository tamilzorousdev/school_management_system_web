import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, TrashIcon } from '@/components/common/icon'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { ErrorState } from '@/components/common/display'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useRecipe,
  useStockOptions,
  type FoodItem,
  type RecipeLine,
  type StockOption,
} from '../api-menu'
import { RootError } from './menu-fields'

const schema = z.object({
  lines: z
    .array(
      z.object({
        stock_item_id: z.string().min(1, 'Choose a stock item'),
        quantity: z
          .string()
          .trim()
          .refine((value) => {
            const number = Number(value)
            return value !== '' && Number.isFinite(number) && number >= 0.001 && number <= 1000000
          }, 'Enter a quantity of at least 0.001'),
      })
    )
    .max(50, 'A recipe can have at most 50 lines'),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-recipe-form'

export function MenuRecipeModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: FoodItem | null
}) {
  const recipe = useRecipe(open ? item?.id : undefined)
  const stock = useStockOptions()
  const save = useCanteenMenuMutation(
    ({ id, lines }: { id: number; lines: Parameters<typeof canteenMenuApi.saveRecipe>[1] }) =>
      canteenMenuApi.saveRecipe(id, lines)
  )
  const ready = Boolean(recipe.data && stock.data)

  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Recipe${item ? ` · ${item.name}` : ''}`}
      description='Stock used for one serving. Orders deduct this from the canteen stock.'
      formId={ready ? FORM_ID : undefined}
      submitText='Save recipe'
      loading={save.isPending}
      size='lg'
    >
      {recipe.isError || stock.isError ? (
        <ErrorState
          message={(recipe.error ?? stock.error)?.message ?? 'Could not load the recipe'}
          onRetry={() => {
            void recipe.refetch()
            void stock.refetch()
          }}
        />
      ) : !recipe.data || !stock.data || !item ? (
        <div className='grid gap-3'>
          <Skeleton className='h-9' />
          <Skeleton className='h-9' />
        </div>
      ) : (
        <RecipeForm
          key={item.id}
          lines={recipe.data}
          stock={stock.data.items}
          onSubmit={async (lines) => {
            await save.mutateAsync({ id: item.id, lines })
            alerts.success('Recipe saved')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function RecipeForm({
  lines,
  stock,
  onSubmit,
}: {
  lines: RecipeLine[]
  stock: StockOption[]
  onSubmit: (lines: { stock_item_id: number; quantity: number }[]) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      lines: lines.map((line) => ({
        stock_item_id: String(line.stock_item_id),
        quantity: String(line.quantity),
      })),
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' })
  const chosen = useWatch({ control, name: 'lines' })

  const optionsFor = (index: number) => {
    const taken = new Set(
      chosen.filter((_, position) => position !== index).map((line) => line.stock_item_id)
    )
    const known = new Map(lines.map((line) => [String(line.stock_item_id), line]))
    const base = stock
      .filter((row) => row.active || known.has(String(row.id)))
      .map((row) => ({ value: String(row.id), label: row.name, hint: row.unit }))
    known.forEach((line, id) => {
      if (!base.some((option) => option.value === id)) {
        base.push({ value: id, label: line.stock_item_name, hint: line.unit })
      }
    })
    return base.filter((option) => !taken.has(option.value))
  }

  const unitOf = (id: string) => stock.find((row) => String(row.id) === id)?.unit ?? ''

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(
        values.lines.map((line) => ({
          stock_item_id: Number(line.stock_item_id),
          quantity: Number(line.quantity),
        }))
      )
    } catch (error) {
      setError('root', { message: toApiError(error).message })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-3'>
      <RootError message={errors.root?.message ?? errors.lines?.message} />
      {fields.length === 0 && (
        <p className='rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground'>
          No recipe yet. Saving an empty recipe means this item does not use stock.
        </p>
      )}
      {fields.map((field, index) => (
        <div key={field.id} className='grid gap-2 sm:grid-cols-[1fr_9rem_auto] sm:items-start'>
          <FormField
            id={`recipe-stock-${index}`}
            label='Stock item'
            error={errors.lines?.[index]?.stock_item_id?.message}
          >
            <Controller
              control={control}
              name={`lines.${index}.stock_item_id`}
              render={({ field: input }) => (
                <Combobox
                  id={`recipe-stock-${index}`}
                  label='Stock item'
                  value={input.value || undefined}
                  options={optionsFor(index)}
                  placeholder='Choose stock'
                  emptyText='No stock items in the canteen yet'
                  highlightSelected={false}
                  invalid={Boolean(errors.lines?.[index]?.stock_item_id)}
                  className='sm:w-full'
                  onChange={(value) => input.onChange(value ?? '')}
                />
              )}
            />
          </FormField>
          <FormField
            id={`recipe-qty-${index}`}
            label={`Per serving${unitOf(chosen[index]?.stock_item_id ?? '') ? ` (${unitOf(chosen[index]?.stock_item_id ?? '')})` : ''}`}
            error={errors.lines?.[index]?.quantity?.message}
          >
            <Input
              id={`recipe-qty-${index}`}
              inputMode='decimal'
              placeholder='0.15'
              aria-invalid={Boolean(errors.lines?.[index]?.quantity)}
              {...register(`lines.${index}.quantity`)}
            />
          </FormField>
          <Button
            type='button'
            size='icon-sm'
            variant='outline'
            className='text-destructive hover:bg-destructive/10 hover:text-destructive sm:mt-[1.375rem]'
            aria-label='Remove line'
            onClick={() => remove(index)}
          >
            <TrashIcon />
          </Button>
        </div>
      ))}
      <Button
        type='button'
        variant='outline'
        size='sm'
        className='justify-self-start'
        onClick={() => append({ stock_item_id: '', quantity: '' })}
      >
        <PlusIcon />
        Add stock item
      </Button>
    </form>
  )
}
