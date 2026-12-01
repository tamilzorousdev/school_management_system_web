import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenMenuApi, useCanteenMenuMutation, type FoodCategory } from '../api-menu'
import { optionalNumber, textOrNull } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError, SwitchRow } from './menu-fields'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(80, 'Keep it under 80'),
  description: z.string().trim().max(300, 'Keep it under 300 characters'),
  sort_order: z.string().refine((value) => optionalNumber(value, 0, 9999, true), 'Enter 0 to 9999'),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-category-form'

export function MenuCategoryModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: FoodCategory | null
}) {
  const save = useCanteenMenuMutation(
    ({ id, input }: { id?: number; input: Parameters<typeof canteenMenuApi.createCategory>[0] }) =>
      id ? canteenMenuApi.updateCategory(id, input) : canteenMenuApi.createCategory(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? 'Edit category' : 'Add category'}
      description='Categories group food items on the menu, in the order you set.'
      formId={FORM_ID}
      submitText={item ? 'Save category' : 'Add category'}
      loading={save.isPending}
    >
      {open && (
        <CategoryForm
          item={item}
          onSubmit={async (input) => {
            await save.mutateAsync({ id: item?.id, input })
            alerts.success(item ? 'Category saved' : 'Category added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function CategoryForm({
  item,
  onSubmit,
}: {
  item: FoodCategory | null
  onSubmit: (input: Parameters<typeof canteenMenuApi.createCategory>[0]) => Promise<void>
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
      name: item?.name ?? '',
      description: item?.description ?? '',
      sort_order: item ? String(item.sort_order) : '',
      active: item?.active ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        name: values.name,
        description: textOrNull(values.description),
        sort_order: values.sort_order.trim() ? Number(values.sort_order) : undefined,
        active: values.active,
      })
    } catch (error) {
      applyApiError(error, setError, ['name', 'description', 'sort_order', 'active'], {
        CATEGORY_EXISTS: 'name',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4 sm:grid-cols-2'>
      <RootError message={errors.root?.message} />
      <FormField id='category-name' label='Name' required error={errors.name?.message}>
        <Input
          id='category-name'
          autoFocus
          placeholder='Snacks'
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>
      <FormField
        id='category-order'
        label='Menu order'
        error={errors.sort_order?.message}
        hint='Lower numbers show first'
      >
        <Input
          id='category-order'
          inputMode='numeric'
          placeholder='1'
          aria-invalid={Boolean(errors.sort_order)}
          {...register('sort_order')}
        />
      </FormField>
      <FormField
        id='category-description'
        label='Description'
        error={errors.description?.message}
        className='sm:col-span-2'
      >
        <Textarea id='category-description' maxLength={300} {...register('description')} />
      </FormField>
      <div className='sm:col-span-2'>
        <Controller
          control={control}
          name='active'
          render={({ field }) => (
            <SwitchRow
              id='category-active'
              label='Active'
              checked={field.value}
              onChange={field.onChange}
              hint='Inactive categories are hidden when adding items.'
            />
          )}
        />
      </div>
    </form>
  )
}
