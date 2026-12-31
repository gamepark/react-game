import { css, useTheme } from '@emotion/react'
import { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC, ReactNode } from 'react'
import { useIsPortrait } from '../../hooks/useScreen'
import { menuButtonCss, menuDialogCss, paletteDangerButtonCss, paletteMenuButtonCss } from '../menus/menuCss'
import { Dialog, DialogProps } from './Dialog'
import { DialogHeader } from './DialogHeader'

export type MessageDialogButton = {
  label: ReactNode
  icon?: IconDefinition
  onClick: () => void
  disabled?: boolean
  /** What the dialog is for (the default), what only leaves it, or what calls for care */
  kind?: 'primary' | 'secondary' | 'danger'
}

export type MessageDialogProps = Omit<DialogProps, 'title'> & {
  title?: ReactNode
  /** Displays a cross */
  close?: () => void
  buttons?: MessageDialogButton[]
}

/**
 * The small dialogs of the framework: a title, a few sentences and buttons. On a vertical screen, it is a panel at the bottom of the
 * window, with the buttons under the thumb.
 */
export const MessageDialog: FC<MessageDialogProps> = ({ title, close, buttons = [], children, ...props }) => {
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const hasHeader = !!theme.dialog.header
  const CloseButton = theme.dialog.closeButton
  return (
    <Dialog isPanel={isPortrait} css={[menuDialogCss, messageCss, hasHeader && noPadding, theme.dialog.message, isPortrait && panelCss]} {...props}>
      {hasHeader ?
        <DialogHeader close={close}>{title && <h2 css={theme.dialog.title}>{title}</h2>}</DialogHeader>
        : <>
          {close && (CloseButton ? <CloseButton onClick={close}/> : <FontAwesomeIcon icon={faXmark} css={[closeIcon, theme.dialog.closeIcon]} onClick={close}/>)}
          {title && <h2 css={[!!close && besideCloseIcon, theme.dialog.title]}>{title}</h2>}
        </>
      }
      <div css={[bodyCss, hasHeader && bodyPadding]}>{children}</div>
      {buttons.length > 0 &&
        <footer css={[footerCss, hasHeader && footerPadding, theme.dialog.footer, isPortrait && [panelLinesCss, hasHeader ? panelFooterCss : safeAreaCss]]}>
          {buttons.map(({ label, icon, onClick, disabled, kind = 'primary' }, index) =>
            <button key={index} onClick={onClick} disabled={disabled} css={[
              menuButtonCss, paletteMenuButtonCss,
              theme.menu?.button,
              kind === 'danger' && paletteDangerButtonCss,
              theme.dialog.buttons,
              kind === 'danger' && theme.dialog.dangerButtons,
              kind === 'secondary' && theme.dialog.secondaryButtons,
              inFooter,
              kind !== 'secondary' && buttons.length === 1 && alone,
              isPortrait && inPanelFooter,
              isPortrait && kind === 'danger' && last,
              isPortrait && kind === 'primary' && buttons.length > 2 && ownLine
            ]}>
              {icon && <FontAwesomeIcon icon={icon}/>}
              {label}
            </button>
          )}
        </footer>
      }
    </Dialog>
  )
}

const messageCss = css`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  max-width: 90vw;
  max-width: 90dvw;
  max-height: 94vh;
  max-height: 94dvh;
`

const noPadding = css`
  padding: 0;
`

/** After the theme: whatever the game draws around its messages, the panel touches the sides and the bottom of the window */
const panelCss = css`
  width: 100%;
  max-width: none;
  max-height: 90vh;
  max-height: 90dvh;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  font-size: calc(2.5em * var(--gp-scale));
`

const bodyCss = css`
  min-height: 0;
  overflow-y: auto;
`

const bodyPadding = css`
  padding: 0.5em 1em;
`

const footerCss = css`
  flex: none;
  margin-top: 0.6em;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.6em;
`

const footerPadding = css`
  margin: 0;
  padding: 0.4em 1em 1em;
`

/** The gesture bar of the phone is under the buttons */
const panelFooterCss = css`
  padding-bottom: calc(1em + env(safe-area-inset-bottom));
`

/** From the bottom up: when the buttons do not fit on one line, the one that only leaves the dialog is the lowest */
const panelLinesCss = css`
  flex-wrap: wrap-reverse;
`

const safeAreaCss = css`
  padding-bottom: env(safe-area-inset-bottom);
`

const last = css`
  order: 1;
`

const inFooter = css`
  margin: 0;
`

const alone = css`
  margin-left: auto;
`

/** Equal parts of the line. A long text takes more of it, or its own line when it does not fit */
const inPanelFooter = css`
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 0;
  min-width: fit-content;
  min-height: 2.6em;
  margin: 0;
  font-size: 1.05em;
`

const ownLine = css`
  order: 2;
  flex-basis: 100%;
`

const closeIcon = css`
  position: absolute;
  right: 0.8em;
  top: 0.6em;
  font-size: 1.3em;
  cursor: pointer;
`

const besideCloseIcon = css`
  padding-right: 1.5em;
`
