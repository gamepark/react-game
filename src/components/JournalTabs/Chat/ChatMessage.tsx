import { css } from '@emotion/react'
import { Message, MessageStatus } from '@gamepark/react-client'
import { useTranslation } from 'react-i18next'
import { linkButtonCss } from '../../../css'
import { ChatMessageAuthor } from './ChatMessageAuthor'

type Props = {
  message: Message
  showAuthor: boolean
  retry?: (message: Message) => void
}

export const ChatMessage = ({ message, showAuthor, retry }: Props) => {
  const { t } = useTranslation('common')
  const failed = message.status === MessageStatus.Failed
  return (
    <div css={chatMessageCss}>
      {showAuthor && <ChatMessageAuthor author={message.userId}/>}
      <p css={[textCss, message.status && notSentCss]} aria-busy={message.status === MessageStatus.Pending || undefined}>{message.text}</p>
      {failed && (
        <p css={[textCss, failedCss]} role="alert">
          {t('chat.not-sent', { defaultValue: 'Not sent' })}
          {retry && <button type="button" css={[linkButtonCss, retryCss]} onClick={() => retry(message)}>{t('chat.retry', { defaultValue: 'Try again' })}</button>}
        </p>
      )}
    </div>
  )
}

const chatMessageCss = css`
`

const textCss = css`
  line-height: 1.5;
  margin: 0;
  word-break: break-word;
  font-size: 0.7em;
`

/** On its way to the server, or refused */
const notSentCss = css`
  opacity: 0.5;
`

const failedCss = css`
  color: var(--gp-danger);
`

const retryCss = css`
  margin-left: 0.5em;
  font: inherit;
  font-weight: bold;
  background: none;
`
