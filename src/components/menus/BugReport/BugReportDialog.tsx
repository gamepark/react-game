import { css, useTheme } from '@emotion/react'
import { trpcClient } from '@gamepark/react-client'
import { TRPCClientError } from '@trpc/client'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useKeyDown } from '../../../hooks'
import { DialogProps, MessageDialog } from '../../dialogs'

const query = new URLSearchParams(window.location.search)
const gameId = query.get('game')
const locale = query.get('locale') || 'en'

const categories = [
  { key: 'GAME_LOGIC', label: 'Game logic' },
  { key: 'UI', label: 'Display / UI' },
  { key: 'PERFORMANCE', label: 'Performance' },
  { key: 'CRASH', label: 'Crash / freeze' },
  { key: 'OTHER', label: 'Other' }
] as const

type State = 'FORM' | 'SUBMITTING' | 'SUCCESS' | 'ERROR'

type BugReport = Parameters<typeof trpcClient.bugReport.submit.mutate>[0]

type Props = Pick<DialogProps, 'open'> & {
  onClose: () => void
  /** Sends the report: to the platform by default. The dev tools replace it, to show the dialog without reporting anything */
  submit?: (report: BugReport) => Promise<unknown>
}

const submitToPlatform = (report: BugReport) => trpcClient.bugReport.submit.mutate(report)

export const BugReportDialog = ({ open, onClose, submit }: Props) => {
  const { t } = useTranslation('common')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<string>('')
  const [state, setState] = useState<State>('FORM')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async () => {
    // Outside the platform, there is no game to report a bug on
    if ((!gameId && !submit) || description.trim().length < 10) return
    setState('SUBMITTING')
    try {
      await (submit ?? submitToPlatform)({
        gameId: gameId ?? '',
        description: description.trim(),
        category: category ? (category as any) : undefined,
        browserInfo: {
          userAgent: navigator.userAgent,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          locale
        }
      })
      setDescription('')
      setCategory('')
      setState('SUCCESS')
    } catch (e) {
      setState('ERROR')
      if (e instanceof TRPCClientError && e.data?.code === 'TOO_MANY_REQUESTS') {
        setErrorMessage(t('bug.dialog.cooldown', 'Please wait before submitting another report.'))
      } else {
        setErrorMessage(t('bug.dialog.error', 'Failed to submit. Please try again.'))
      }
    }
  }

  /** Only closes the dialog: what the player wrote stays there, they may want to look at the game and come back */
  const handleClose = () => {
    if (state !== 'SUBMITTING') {
      setState('FORM')
      setErrorMessage('')
      onClose()
    }
  }

  /** Gives up the report */
  const handleCancel = () => {
    if (state === 'SUBMITTING') return
    setDescription('')
    setCategory('')
    handleClose()
  }

  useKeyDown('Escape', () => open && handleClose())

  const theme = useTheme()
  const cancel = { label: t('Cancel', 'Cancel'), kind: 'secondary', onClick: handleCancel } as const
  const dialogProps = { open, onBackdropClick: handleClose, close: handleClose }

  if (state === 'SUCCESS') {
    return (
      <MessageDialog {...dialogProps} css={dialogWidthCss} title={t('bug.dialog.success.title', 'Thank you!')} buttons={[{ label: 'OK', onClick: handleClose }]}>
        <p css={theme.dialog.text}>{t('bug.dialog.success.message', "Your report has been submitted. We'll investigate.")}</p>
      </MessageDialog>
    )
  }

  if (state === 'ERROR') {
    return (
      <MessageDialog {...dialogProps} css={dialogWidthCss} title="Error" buttons={[cancel, { label: t('bug.dialog.retry', 'Retry'), onClick: () => setState('FORM') }]}>
        <p css={theme.dialog.text}>{errorMessage}</p>
      </MessageDialog>
    )
  }

  return (
    <MessageDialog {...dialogProps} css={dialogWidthCss} title={t('bug.dialog.title', 'Report a Bug')} buttons={[cancel, {
      label: state === 'SUBMITTING' ? t('bug.dialog.submitting', 'Submitting...') : t('bug.dialog.submit', 'Submit report'),
      onClick: handleSubmit,
      disabled: description.trim().length < 10 || state === 'SUBMITTING'
    }]}>
      <p css={[hintCss, theme.dialog.text]}>{t('bug.dialog.description.hint', 'What happened? What did you expect? (min. 10 characters)')}</p>
      <textarea
        css={[textareaCss, theme.dialog.fields]}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t('bug.dialog.description.label', 'Describe the issue') ?? ''}
        rows={4}
        maxLength={2000}
      />
      <select css={[selectCss, theme.dialog.fields]} value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="">{t('bug.dialog.category.label', 'Category (optional)')}</option>
        {categories.map((c) => (
          <option key={c.key} value={c.key}>
            {t(`bug.dialog.category.${c.key}`, c.label)}
          </option>
        ))}
      </select>
    </MessageDialog>
  )
}

const dialogWidthCss = css`
  min-width: min(25em, 90dvw);
`

const textareaCss = css`
  width: 100%;
  min-height: 5em;
  padding: 0.5em;
  font-family: inherit;
  font-size: 0.85em;
  border-radius: 0.3em;
  border: 0.05em solid currentColor;
  background: transparent;
  color: inherit;
  resize: vertical;
  box-sizing: border-box;

  &::placeholder {
    opacity: 0.6;
  }
`

const selectCss = css`
  width: 100%;
  padding: 0.4em 0.5em;
  font-family: inherit;
  font-size: 0.85em;
  border-radius: 0.3em;
  border: 0.05em solid currentColor;
  background-color: var(--gp-dialog-bg);
  color: inherit;
  margin: 0.5em 0;

  option {
    background-color: var(--gp-dialog-bg);
    color: inherit;
  }
`

const hintCss = css`
  font-size: 0.8em;
  opacity: 0.7;
`
