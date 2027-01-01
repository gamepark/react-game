import { css, useTheme } from '@emotion/react'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons/faArrowLeft'
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPortrait } from '../../../hooks/useScreen'
import { DialogHeader, DialogTitleSlotContext } from '../DialogHeader'
import { Dialog, DialogProps } from '../index'

export type RulesDialogProps = {
  close?: () => void
  /** Goes back to the previous content of the dialog: a back button is displayed when it is defined */
  back?: () => void
} & DialogProps

/** The big dialogs: helps, result... On a vertical screen, it is a panel at the bottom of the window, like the {@link MessageDialog} */
export const RulesDialog: FC<RulesDialogProps> = ({ close, back, children, ...props }: RulesDialogProps) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const CloseButton = theme.dialog.closeButton
  const BackButton = theme.dialog.backButton
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null)
  if (theme.dialog.header) {
    return (
      <Dialog isPanel={isPortrait} onBackdropClick={close} css={[dialogCss, isPortrait && panelHeightCss]} {...props}>
        <div css={columnCss}>
          <div css={[headerCss, isPortrait && portraitHeaderCss]}>
            <DialogHeader close={close} back={back} titleRef={setTitleSlot}/>
          </div>
          <DialogTitleSlotContext.Provider value={titleSlot}>{children}</DialogTitleSlotContext.Provider>
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog isPanel={isPortrait} onBackdropClick={close} css={[dialogCss, isPortrait && panelHeightCss]} {...props}>
      {close && (CloseButton ? <CloseButton onClick={close}/> : <FontAwesomeIcon icon={faXmark} css={[dialogCloseIcon, theme.dialog.closeIcon]} onClick={close}/>)}
      {back && (BackButton ? <BackButton onClick={back}/> : <FontAwesomeIcon icon={faArrowLeft} title={t('Back')} css={[dialogBackIcon, theme.dialog.backIcon]} onClick={back}/>)}
      {children}
    </Dialog>
  )
}

const dialogCss = css`
  max-width: 90vw;
  max-width: 90dvw;
  max-height: 90vh;
  max-height: 90dvh;
  padding: 0;
`

/** The gesture bar of the phone is under the content */
const panelHeightCss = css`
  max-height: calc(90vh - env(safe-area-inset-bottom));
  max-height: calc(90dvh - env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
`

/** The content scrolls under the header */
const columnCss = css`
  display: flex;
  flex-direction: column;
  max-height: inherit;

  > * {
    min-height: 0;
  }
`

/** The size of the texts of the messages: the header is the same everywhere */
const headerCss = css`
  flex: none;
  font-size: calc(3.2em * var(--gp-scale));
`

const portraitHeaderCss = css`
  font-size: calc(2.5em * var(--gp-scale));
`

const dialogCloseIcon = css`
  position: absolute;
  right: 0.5em;
  top: 0.3em;
  font-size: calc(4em * var(--gp-scale));
  cursor: pointer;
  z-index: 100;
`

const dialogBackIcon = css`
  position: absolute;
  left: 0.5em;
  top: 0.3em;
  font-size: calc(3.4em * var(--gp-scale));
  cursor: pointer;
  z-index: 100;
`
