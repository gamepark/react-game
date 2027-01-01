import { css, useTheme } from '@emotion/react'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons/faArrowLeft'
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { createContext, FC, HTMLAttributes, PropsWithChildren, Ref, useContext } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useIsPortrait } from '../../hooks/useScreen'

/** Where the title of the dialog goes: null until the header is drawn, undefined when the dialog has no header */
export const DialogTitleSlotContext = createContext<HTMLElement | null | undefined>(undefined)

type DialogHeaderProps = PropsWithChildren<{
  close?: () => void
  back?: () => void
  titleRef?: Ref<HTMLDivElement>
}>

/** The header of a dialog, from one side to the other (with a small space around it in a panel): the title, and room for the icons on both sides so that it stays centered */
export const DialogHeader: FC<DialogHeaderProps> = ({ close, back, titleRef, children }) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const CloseButton = theme.dialog.closeButton
  const BackButton = theme.dialog.backButton
  return (
    <header css={[headerCss, theme.dialog.header, (close || back) && iconsRoomCss, isPortrait && inPanelCss]}>
      {back && (BackButton ? <BackButton onClick={back}/> :
        <FontAwesomeIcon icon={faArrowLeft} title={t('Back')} css={[iconCss, backIconCss, theme.dialog.backIcon]} onClick={back}/>)}
      <div ref={titleRef} css={titleCss}>{children}</div>
      {close && (CloseButton ? <CloseButton onClick={close}/> :
        <FontAwesomeIcon icon={faXmark} css={[iconCss, closeIconCss, theme.dialog.closeIcon]} onClick={close}/>)}
    </header>
  )
}

/**
 * The title of a help or of any other content of a {@link RulesDialog}. With {@link DialogTheme.header}, it is drawn in the header of the
 * dialog, which has the height of the title and does not scroll. Otherwise, it is a simple h2 where it is written.
 */
export const DialogTitle: FC<HTMLAttributes<HTMLHeadingElement>> = (props) => {
  const slot = useContext(DialogTitleSlotContext)
  if (slot === undefined) return <h2 {...props}/>
  return slot && createPortal(<h2 {...props}/>, slot)
}

const headerCss = css`
  position: relative;
  flex: none;
  box-sizing: border-box;
  padding: 0.5em 0.8em;

  /* Over the margin that the dialog gives to its titles */
  && h2 {
    margin: 0;
  }
`

/** Its corners follow the ones of the panel */
const inPanelCss = css`
  && {
    margin: min(1.6vw, 8px) min(1.6vw, 8px) 0;
    border-radius: min(2.9vw, 16px);
  }
`

const iconsRoomCss = css`
  padding-inline: 2.2em;
`

const titleCss = css`
  text-align: center;
`

const iconCss = css`
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  font-size: 1.3em;
  cursor: pointer;
`

const closeIconCss = css`
  right: 0.4em;
`

const backIconCss = css`
  left: 0.4em;
`
