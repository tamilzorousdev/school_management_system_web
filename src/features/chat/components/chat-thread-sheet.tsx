import { useState, type ReactNode } from 'react'
import { CheckCheck } from 'lucide-react'
import { ChatBubbleDotsIcon, ClockIcon, CloseXIcon, EyeIcon, EyeOffIcon, FlagIcon, PaperclipIcon, PlusIcon, ShieldCheckIcon, TrashIcon, UsersIcon } from '@/components/common/icon'
import { AppModal } from '@/components/common/app-modal'
import { ErrorState } from '@/components/common/display'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDateTime, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import {
  chatApi,
  useChatAction,
  useChatThread,
  useDeleteGroup,
  useRemoveGroupMember,
  type AuditMessage,
  type ChatMember,
} from '../api'
import { AddGroupMembersModal } from './chat-group-modal'

const AUDIT_ACTION: Record<string, string> = {
  viewed_thread: 'opened the conversation',
  hid_message: 'hid a message',
  unhid_message: 'showed a message again',
  dismissed_flag: 'closed a report',
  deleted_for_everyone: 'deleted a message for everyone',
  undid_delete: 'undid a delete',
  deleted_for_me: 'deleted a message for themselves',
  cleared_chat: 'cleared the chat for themselves',
  edited_message: 'edited a message',
  deleted_group: 'deleted the group',
}

const length = (seconds: number | null) =>
  seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : ''

export function ChatThreadSheet({
  threadId,
  onClose,
}: {
  threadId: number | null
  onClose: () => void
}) {
  const [shownId, setShownId] = useState(threadId)
  if (threadId && threadId !== shownId) setShownId(threadId)
  const thread = useChatThread(shownId)
  const data = thread.data
  const [hiding, setHiding] = useState<AuditMessage | null>(null)
  const [addingMembers, setAddingMembers] = useState(false)
  const [deletingGroup, setDeletingGroup] = useState(false)
  const removeGroup = useDeleteGroup()
  const [removingMember, setRemovingMember] = useState<ChatMember | null>(null)
  const removeMember = useRemoveGroupMember()
  const unhide = useChatAction((id: number) => chatApi.unhide(id))
  const dismiss = useChatAction((id: number) => chatApi.dismiss(id))

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      alerts.success(message)
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  return (
    <Sheet open={Boolean(threadId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent aria-describedby={undefined}>
        {thread.isError && !data ? (
          <ErrorState message={thread.error.message} onRetry={() => thread.refetch()} />
        ) : !data ? (
          <div className='grid gap-4 p-6'>
            <Skeleton className='h-16' />
            <Skeleton className='h-64' />
          </div>
        ) : (
          <>
            <SheetHeader>
              <div className='flex items-center gap-3'>
                <span className='grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary'>
                  {data.is_group ? (
                    <UsersIcon className='size-5' />
                  ) : (
                    <ChatBubbleDotsIcon className='size-5' />
                  )}
                </span>
                <div className='grid min-w-0 gap-0.5'>
                  <SheetTitle className='break-words'>
                    {data.is_group
                      ? data.title || 'Group chat'
                      : `${data.teacher?.name ?? '—'} ↔ ${data.parent?.name ?? '—'}`}
                  </SheetTitle>
                  <SheetDescription>
                    {data.is_group
                      ? `${data.member_count ?? data.members?.length ?? 0} members · Group chat`
                      : `About ${data.student?.name ?? '—'}${data.class_section ? ` · ${data.class_section}` : ''} · ${data.parent?.label ?? 'Parent'}`}
                  </SheetDescription>
                  <div className='mt-1 flex flex-wrap gap-1.5'>
                    {data.is_group && <Badge tone='info'>Group</Badge>}
                    <Badge tone='neutral'>{data.message_count} messages</Badge>
                    {data.open_flags > 0 && (
                      <Badge tone='danger' dot>
                        {data.open_flags} reported
                      </Badge>
                    )}
                    {data.office_hours && (
                      <Badge tone='info'>
                        Office hours {data.office_hours.start}–{data.office_hours.end}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </SheetHeader>
            <SheetBody className='grid content-start gap-6'>
              <p className='flex items-center gap-2 rounded-lg border border-info/25 bg-info/10 p-3 text-xs text-info'>
                <ShieldCheckIcon className='size-4 shrink-0' />
                Opening this conversation is recorded. Hidden text is shown here for the office
                only.
              </p>

              {data.is_group && (
                <Block
                  title={`Members (${data.members?.length ?? data.member_count ?? 0})`}
                  actions={
                    <div className='flex flex-wrap gap-2'>
                      <Button variant='outline' size='sm' onClick={() => setAddingMembers(true)}>
                        <PlusIcon className='mr-1 size-3' /> Add member
                      </Button>
                      <Button
                        variant='ghost'
                        size='sm'
                        className='text-destructive hover:bg-destructive/10'
                        onClick={() => setDeletingGroup(true)}
                      >
                        <TrashIcon className='mr-1 size-3' /> Delete group
                      </Button>
                    </div>
                  }
                >
                  <div className='flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-md border bg-muted/20 p-1'>
                    {data.members && data.members.length > 0 ? (
                      data.members.map((m) => (
                        <Badge key={m.id} tone='neutral' className='gap-1 text-xs'>
                          {m.name}
                          {m.is_creator ? ' · group admin' : ''}
                          <button
                            type='button'
                            aria-label={`Remove ${m.name}`}
                            className='-mr-1 rounded p-0.5 hover:bg-destructive/10 hover:text-destructive'
                            onClick={() => setRemovingMember(m)}
                          >
                            <CloseXIcon className='size-3' />
                          </button>
                        </Badge>
                      ))
                    ) : (
                      <span className='p-1 text-xs text-muted-foreground'>No members listed</span>
                    )}
                  </div>
                </Block>
              )}

              <Block title='Conversation'>
                <ol className='grid gap-2'>
                  {data.messages.map((message) => {
                    const fromTeacher = message.sender_party === 'teacher'
                    if (message.kind === 'system') {
                      return (
                        <li
                          key={message.id}
                          className='justify-self-center rounded-full bg-muted px-3 py-1 text-center text-xs text-muted-foreground'
                        >
                          {message.body} · {formatDateTime(message.sent_at)}
                        </li>
                      )
                    }
                    return (
                      <li
                        key={message.id}
                        className={cn(
                          'grid max-w-[85%] gap-1 rounded-lg border p-3 text-sm',
                          fromTeacher
                            ? 'justify-self-start bg-card'
                            : 'justify-self-end bg-primary/5',
                          message.flagged && 'border-destructive/40',
                          message.hidden && 'opacity-70'
                        )}
                      >
                        <span className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
                          <span className='font-semibold text-foreground'>
                            {message.sender.name}
                          </span>
                          <Badge tone='neutral' className='px-1 py-0 text-[10px] capitalize'>
                            {message.sender_party}
                          </Badge>
                          <span className='tabular'>{formatDateTime(message.sent_at)}</span>
                          {message.edited && (
                            <span
                              className='text-muted-foreground italic'
                              title={
                                message.edited_at
                                  ? `Edited ${formatDateTime(message.edited_at)}`
                                  : 'Edited'
                              }
                            >
                              (edited)
                            </span>
                          )}
                          {message.read_at && (
                            <span
                              className='inline-flex items-center gap-0.5 text-success'
                              title={`Read ${formatDateTime(message.read_at)}`}
                            >
                              <CheckCheck className='size-3' />
                              read
                            </span>
                          )}
                          {message.held_for_office_hours && (
                            <span className='inline-flex items-center gap-0.5 text-warning'>
                              <ClockIcon className='size-3' />
                              waiting for office hours
                            </span>
                          )}
                        </span>
                        {message.original_body && (
                          <span
                            className={cn(
                              'break-words whitespace-pre-line',
                              (message.hidden || message.deleted) && 'line-through'
                            )}
                          >
                            {message.original_body}
                          </span>
                        )}
                        {message.earlier_versions?.length ? (
                          <span className='grid gap-1 rounded-md border border-dashed bg-muted/40 p-2 text-xs'>
                            <span className='font-semibold text-muted-foreground'>
                              Before{' '}
                              {message.earlier_versions.length === 1 ? 'the edit' : 'the edits'}
                            </span>
                            {message.earlier_versions.map((version) => (
                              <span
                                key={version.replaced_at}
                                className='grid gap-0.5 break-words whitespace-pre-line'
                              >
                                <span className='text-muted-foreground line-through'>
                                  {version.body ?? 'No text'}
                                </span>
                                <span className='tabular text-[11px] text-muted-foreground'>
                                  Changed {formatDateTime(version.replaced_at)}
                                </span>
                              </span>
                            ))}
                          </span>
                        ) : null}
                        {message.file && message.kind === 'voice' && (
                          <span className='grid gap-0.5'>
                            <audio
                              controls
                              preload='none'
                              src={message.file.url}
                              className='h-9 w-64 max-w-full'
                            />
                            <span className='text-[11px] text-muted-foreground'>
                              Voice message {length(message.duration_seconds)}
                            </span>
                          </span>
                        )}
                        {message.file && message.kind === 'video' && (
                          <video
                            controls
                            preload='none'
                            src={message.file.url}
                            className='max-h-56 w-72 max-w-full rounded-md bg-black'
                          />
                        )}
                        {message.file && message.kind !== 'voice' && message.kind !== 'video' && (
                          <a
                            href={message.file.url}
                            target='_blank'
                            rel='noreferrer'
                            className='inline-flex items-center gap-1.5 text-primary hover:underline'
                          >
                            <PaperclipIcon className='size-3.5' />
                            {message.file.name}
                          </a>
                        )}
                        {message.flagged && (
                          <span className='rounded-md bg-destructive/10 px-2 py-1 text-xs text-destructive'>
                            <FlagIcon className='mr-1 inline size-3' />
                            Reported by {message.flagged_by?.name}: {message.flag_reason}
                          </span>
                        )}
                        {message.deleted && (
                          <span className='rounded-md bg-warning/10 px-2 py-1 text-xs text-warning'>
                            Deleted for everyone by {message.deleted_by?.name ?? 'the sender'}
                            {message.deleted_at ? ` · ${formatDateTime(message.deleted_at)}` : ''}.
                            The other person sees "This message was deleted".
                          </span>
                        )}
                        {message.deleted_for_me_by.length > 0 && (
                          <span className='rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground'>
                            Deleted for themselves by{' '}
                            {message.deleted_for_me_by.map((person) => person.name).join(', ')}
                          </span>
                        )}
                        {message.hidden && (
                          <span className='rounded-md bg-muted px-2 py-1 text-xs'>
                            Hidden by {message.hidden_by?.name}: {message.hidden_reason}
                          </span>
                        )}
                        {!data.archived && (
                          <span className='flex flex-wrap gap-1.5'>
                            {message.hidden ? (
                              <Button
                                size='sm'
                                variant='ghost'
                                loading={unhide.isPending && unhide.variables === message.id}
                                onClick={() =>
                                  run(() => unhide.mutateAsync(message.id), 'Message shown again')
                                }
                              >
                                <EyeIcon />
                                Show again
                              </Button>
                            ) : (
                              <Button size='sm' variant='ghost' onClick={() => setHiding(message)}>
                                <EyeOffIcon />
                                Hide
                              </Button>
                            )}
                            {message.flagged && !message.hidden && (
                              <Button
                                size='sm'
                                variant='ghost'
                                loading={dismiss.isPending && dismiss.variables === message.id}
                                onClick={() =>
                                  run(() => dismiss.mutateAsync(message.id), 'Report closed')
                                }
                              >
                                Close report
                              </Button>
                            )}
                          </span>
                        )}
                      </li>
                    )
                  })}
                  {data.messages.length === 0 && (
                    <li className='rounded-lg border border-dashed p-3 text-sm text-muted-foreground'>
                      No messages yet.
                    </li>
                  )}
                </ol>
              </Block>

              <Block title='Office access'>
                <ul className='grid gap-1.5 text-sm'>
                  {data.audit.map((entry, index) => (
                    <li
                      key={`${entry.at}-${index}`}
                      className='flex flex-wrap justify-between gap-2 rounded-md border px-3 py-2'
                    >
                      <span>
                        <span className='font-semibold'>{entry.actor.name}</span>{' '}
                        {AUDIT_ACTION[entry.action] ?? entry.action}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </span>
                      <span className='tabular text-xs text-muted-foreground'>
                        {formatDateTime(entry.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Block>
            </SheetBody>
            {hiding && (
              <HideModal message={hiding} onOpenChange={(open) => !open && setHiding(null)} />
            )}
            {data && (
              <AddGroupMembersModal
                open={addingMembers}
                threadId={data.id}
                existingMemberUserIds={data.members?.map((m) => m.user_id) ?? []}
                onClose={() => {
                  setAddingMembers(false)
                  void thread.refetch()
                }}
              />
            )}
            {data?.is_group && (
              <ConfirmDialog
                open={Boolean(removingMember)}
                onOpenChange={(open) => !open && setRemovingMember(null)}
                title={`Remove ${removingMember?.name ?? ''} from this group?`}
                description='They keep the messages up to now, can no longer send or receive messages here, and see that the school removed them.'
                confirmText='Remove'
                destructive
                loading={removeMember.isPending}
                onConfirm={async () => {
                  if (!removingMember) return
                  try {
                    await removeMember.mutateAsync({
                      threadId: data.id,
                      userId: removingMember.user_id,
                    })
                    alerts.success(`${removingMember.name} removed`)
                    setRemovingMember(null)
                  } catch (error) {
                    alerts.error(toApiError(error).message)
                  }
                }}
              />
            )}
            {data?.is_group && (
              <ConfirmDialog
                open={deletingGroup}
                onOpenChange={(open) => !open && setDeletingGroup(false)}
                title={`Delete "${data.title || 'this group'}"?`}
                description='The group disappears for every member. Its messages stay in the audit records.'
                confirmText='Delete group'
                destructive
                loading={removeGroup.isPending}
                onConfirm={async () => {
                  try {
                    await removeGroup.mutateAsync(data.id)
                    alerts.success('Group deleted')
                    setDeletingGroup(false)
                    onClose()
                  } catch (error) {
                    alerts.error(toApiError(error).message)
                  }
                }}
              />
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function HideModal({
  message,
  onOpenChange,
}: {
  message: AuditMessage
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const hide = useChatAction((text: string) => chatApi.hide(message.id, text))
  return (
    <AppModal
      open
      onOpenChange={onOpenChange}
      title='Hide this message'
      description={`Sent by ${message.sender.name} at ${formatTime(message.sent_at)}. Both people will see that the school removed it.`}
      formId='chat-hide-form'
      submitText='Hide message'
      loading={hide.isPending}
    >
      <form
        id='chat-hide-form'
        noValidate
        className='grid gap-3'
        onSubmit={async (event) => {
          event.preventDefault()
          if (!reason.trim()) return setError('Give a reason for hiding it')
          try {
            await hide.mutateAsync(reason.trim())
            alerts.success('Message hidden')
            onOpenChange(false)
          } catch (caught) {
            const apiError = toApiError(caught)
            setError(apiError.fieldErrors[0]?.message ?? apiError.message)
          }
        }}
      >
        <FormField id='chat-hide-reason' label='Reason' required error={error}>
          <Textarea
            id='chat-hide-reason'
            value={reason}
            maxLength={255}
            placeholder='For example: not appropriate for school communication'
            onChange={(event) => {
              setReason(event.target.value)
              setError('')
            }}
          />
        </FormField>
      </form>
    </AppModal>
  )
}

function Block({
  title,
  actions,
  children,
}: {
  title: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section className='grid gap-3'>
      <div className='flex items-center justify-between'>
        <h3 className='text-xs font-bold tracking-wider text-muted-foreground uppercase'>
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  )
}
