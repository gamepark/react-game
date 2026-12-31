/** @jsxImportSource @emotion/react */
import { faTableCellsLarge } from '@fortawesome/free-solid-svg-icons/faTableCellsLarge'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC } from 'react'
import { DevToolEntry } from './DevToolEntry'
import { toolListCss } from './devtools.css'
import { usePreviewedDialogs } from './previewedDialogs'
import { DialogPreviewId } from './previewState'

type DialogsPanelProps = {
  onSelect: (id: DialogPreviewId) => void
  onSelectAll: () => void
}

/** The dialogs of the interface, to check them with the theme of the game: all together, or one as it shows up in the game */
export const DialogsPanel: FC<DialogsPanelProps> = ({ onSelect, onSelectAll }) => (
  <div css={toolListCss}>
    <DevToolEntry icon={<FontAwesomeIcon icon={faTableCellsLarge}/>} label="All together" desc="Every dialog on one screen" onClick={onSelectAll}/>
    {usePreviewedDialogs().map(({ id, icon, label, desc }) =>
      <DevToolEntry key={id} icon={<FontAwesomeIcon icon={icon}/>} label={label} desc={desc} onClick={() => onSelect(id)}/>
    )}
  </div>
)
