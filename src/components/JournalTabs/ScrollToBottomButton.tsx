import { css, useTheme } from '@emotion/react'
import { faAnglesDown } from '@fortawesome/free-solid-svg-icons/faAnglesDown'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC, RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buttonResetCss } from '../../css'

type ScrollToBottomButtonProps = {
  /** The list, held by its bottom: its scroll is 0 at the bottom, and negative above */
  scrollRef: RefObject<HTMLDivElement | null>
  /**
   * The newest entry, or anything that changes when one comes: a new value tells that something came below what the player reads.
   * Not the number of entries when older ones are loaded on the way up, like in the chat: they would be taken for new ones
   */
  latest?: string | number
}

/** In pixels. Closer than this, the player is at the bottom: they see the new entries come */
const bottomRoom = 60

/**
 * Back to the last entries of the journal, for a player who went up to read the older ones. From there, the new entries are in sight as they come.
 * To be the first child of the list: it takes no room in it, and stays at the bottom of what is displayed.
 */
export const ScrollToBottomButton: FC<ScrollToBottomButtonProps> = ({ scrollRef, latest }) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const [isAway, setAway] = useState(false)
  const seen = useRef(latest)
  if (!isAway) seen.current = latest

  useEffect(() => {
    const list = scrollRef.current
    if (!list) return
    const onScroll = () => setAway(-list.scrollTop > bottomRoom)
    list.addEventListener('scroll', onScroll, { passive: true })
    return () => list.removeEventListener('scroll', onScroll)
  }, [scrollRef])

  // At the very bottom, the list follows the new entries by itself. A few pixels above, the browser would hold it there
  useLayoutEffect(() => {
    if (!isAway) scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest])

  if (!isAway) return null
  const label = t('journal.bottom', { defaultValue: 'Back to the latest' })
  // At once: an entry that comes on the way would stop a smooth scroll before the bottom
  const scrollToBottom = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  return (
    <div css={stickyCss}>
      <button css={[buttonResetCss, bottomButtonCss, theme.journal?.bottomButton]} aria-label={label} title={label} onClick={scrollToBottom}>
        <FontAwesomeIcon icon={faAnglesDown}/>
        {latest !== seen.current && <span css={newCss}/>}
      </button>
    </div>
  )
}

const stickyCss = css`
  position: sticky;
  bottom: 0;
  z-index: 2;
  flex: none;
  align-self: center;
  height: 0;
`

const bottomButtonCss = css`
  position: absolute;
  bottom: 0.4em;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: max(2em, 40px);
  height: max(2em, 40px);
  border-radius: 50%;
  background: var(--gp-primary);
  color: white;
  font-size: 0.8em;
  box-shadow: 0 0.1em 0.4em #0009;

  &:focus-visible, &:hover {
    background: var(--gp-primary-hover);
  }

  &:active {
    background: var(--gp-primary-active);
  }
`

/** Something new is below */
const newCss = css`
  position: absolute;
  top: -0.1em;
  right: -0.1em;
  width: 0.6em;
  height: 0.6em;
  border-radius: 50%;
  background: var(--gp-danger);
`
