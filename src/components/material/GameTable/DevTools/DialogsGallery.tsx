/** @jsxImportSource @emotion/react */
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC } from 'react'
import { useKeyDown } from '../../../../hooks/useKeyDown'
import { InlineDialogContext } from '../../../dialogs/Dialog'
import { DialogPreview } from './DialogPreview'
import { galleryCss, galleryDialogCss, galleryHeaderCss, galleryItemCss, galleryLabelCss, galleryListCss, iconBtnCss } from './devtools.css'
import { usePreviewedDialogs } from './previewedDialogs'

/** All the dialogs of the interface together on one screen, to check them with the theme of the game */
export const DialogsGallery: FC<{ close: () => void }> = ({ close }) => {
  useKeyDown('Escape', close)
  return (
    <div css={galleryCss} role="dialog" aria-label="Dialogs">
      <div css={galleryHeaderCss}>
        <span>Dialogs</span>
        <button css={iconBtnCss} aria-label="Close" onClick={close}><FontAwesomeIcon icon={faXmark}/></button>
      </div>
      <div css={galleryListCss}>
        <InlineDialogContext.Provider value={true}>
          {usePreviewedDialogs().map(({ id, label }) =>
            <section key={id} css={galleryItemCss} aria-label={label}>
              <div css={galleryLabelCss}>{label}</div>
              <div css={galleryDialogCss}><DialogPreview id={id}/></div>
            </section>
          )}
        </InlineDialogContext.Provider>
      </div>
    </div>
  )
}
