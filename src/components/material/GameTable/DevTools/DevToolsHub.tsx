/** @jsxImportSource @emotion/react */
import { faChevronRight } from '@fortawesome/free-solid-svg-icons/faChevronRight'
import { faDice } from '@fortawesome/free-solid-svg-icons/faDice'
import { faFileExport } from '@fortawesome/free-solid-svg-icons/faFileExport'
import { faFloppyDisk } from '@fortawesome/free-solid-svg-icons/faFloppyDisk'
import { faMoon } from '@fortawesome/free-solid-svg-icons/faMoon'
import { faStar } from '@fortawesome/free-solid-svg-icons/faStar'
import { faSun } from '@fortawesome/free-solid-svg-icons/faSun'
import { faWindowMaximize } from '@fortawesome/free-solid-svg-icons/faWindowMaximize'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC, PropsWithChildren, useCallback, useContext, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { gameContext } from '../../../GameProvider/GameContext'
import {
  anchorCss, backdropCss, dayThemeCss, fabCss, fabDraggingCss, flashCss, headerLogoCss, hubCss, logoCss, mainMenuCss, menuChevronCss,
  menuItemActiveCss, menuItemCss, menuItemLabelCss, menuListCss, nightThemeCss, panelHeaderCss, panelTitleCss, subPanelCss, themeBtnCss
} from './devtools.css'
import { DialogPreview } from './DialogPreview'
import { DialogsGallery } from './DialogsGallery'
import { DialogsPanel } from './DialogsPanel'
import { ExportPanel } from './ExportPanel'
import { GamePanel } from './GamePanel'
import { DialogPreviewId } from './previewState'
import { useReloadOnReplay } from './replayGame'
import { SaveLoadPanel } from './SaveLoadPanel'
import { useDevToolsTheme } from './useDevToolsTheme'
import { useHubPosition } from './useHubPosition'

export type GameOption = {
  key: string
  label: string
  type: 'boolean'
}

type MenuId = 'game' | 'save' | 'export' | 'dialogs' | 'custom'

type DevToolsHubProps = PropsWithChildren<{
  fabBottom?: string
  gameOptions?: GameOption[]
}>

const Logo: FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="11" cy="11" r="7"/>
    <circle cx="35" cy="11" r="7"/>
    <circle cx="11" cy="35" r="7"/>
    <circle cx="35" cy="35" r="7"/>
  </svg>
)

export const DevToolsHub: FC<DevToolsHubProps> = ({ children, fabBottom = '1em', gameOptions }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [activeMenu, setActiveMenu] = useState<MenuId | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const flashTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { theme, toggleTheme } = useDevToolsTheme()
  const { anchorStyle, hubStyle, dragging, dragProps } = useHubPosition(fabBottom)
  // The key makes a new preview each time, even of the same dialog
  const [preview, setPreview] = useState<{ id: DialogPreviewId, key: number } | null>(null)
  const [showGallery, setShowGallery] = useState(false)

  const gameName = useContext(gameContext)?.game ?? 'unknown'
  useReloadOnReplay(gameName)

  const doFlash = useCallback((msg: string) => {
    if (flashTimeout.current) clearTimeout(flashTimeout.current)
    setFlash(msg)
    flashTimeout.current = setTimeout(() => setFlash(null), 1500)
  }, [])

  const g = typeof window !== 'undefined' ? (window as any).game : undefined

  const exec = useCallback((action: () => void, successMsg: string) => {
    if (!g) { doFlash('game helper not available'); return }
    action()
    doFlash(successMsg)
  }, [g, doFlash])

  const menuItems = [
    { id: 'game' as const, icon: faDice, label: 'Game' },
    { id: 'save' as const, icon: faFloppyDisk, label: 'Save / Load' },
    { id: 'export' as const, icon: faFileExport, label: 'Export' },
    { id: 'dialogs' as const, icon: faWindowMaximize, label: 'Dialogs' },
    ...(children ? [{ id: 'custom' as const, icon: faStar, label: 'Custom' }] : [])
  ]
  const activeItem = menuItems.find(item => item.id === activeMenu)

  const close = () => {
    setIsOpen(false)
    setActiveMenu(null)
  }

  // The hub is above the dialogs of the game: it leaves the screen to what there is to look at
  const showDialog = (id: DialogPreviewId) => {
    setPreview(previous => ({ id, key: (previous?.key ?? 0) + 1 }))
    close()
  }

  const showAllDialogs = () => {
    setPreview(null)
    setShowGallery(true)
    close()
  }

  const onPreviewError = (error: Error) => {
    setPreview(null)
    setIsOpen(true)
    setActiveMenu('dialogs')
    doFlash(`Cannot be displayed now: ${error.message}`)
  }

  const root = document.getElementById('root')
  if (!root) return null

  return createPortal(
    <>
      {preview && <DialogPreview key={preview.key} id={preview.id} onError={onPreviewError}/>}
      {isOpen && <div css={backdropCss} onClick={close}/>}
      <div css={[anchorCss, theme === 'day' ? dayThemeCss : nightThemeCss]} style={anchorStyle}>
        {isOpen && (
          <div css={hubCss} style={hubStyle}>
            {/* Main menu */}
            <div css={mainMenuCss}>
              {flash && <div css={flashCss} key={flash} role="status">{flash}</div>}
              <div css={panelHeaderCss}>
                <Logo css={headerLogoCss}/>
                <span css={panelTitleCss}>Dev Tools</span>
                <button css={themeBtnCss} onClick={toggleTheme}
                  title={theme === 'day' ? 'Switch to night' : 'Switch to day'} aria-label={theme === 'day' ? 'Switch to night' : 'Switch to day'}>
                  <FontAwesomeIcon icon={theme === 'day' ? faMoon : faSun}/>
                </button>
              </div>
              <div css={menuListCss}>
                {menuItems.map(item => (
                  <button
                    key={item.id}
                    css={[menuItemCss, activeMenu === item.id && menuItemActiveCss]}
                    aria-expanded={activeMenu === item.id}
                    onClick={() => setActiveMenu(prev => prev === item.id ? null : item.id)}
                    onPointerEnter={event => event.pointerType === 'mouse' && setActiveMenu(item.id)}
                  >
                    <FontAwesomeIcon icon={item.icon} fixedWidth/>
                    <span css={menuItemLabelCss}>{item.label}</span>
                    <FontAwesomeIcon icon={faChevronRight} css={menuChevronCss}/>
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-panel */}
            {activeMenu && (
              <section css={subPanelCss} aria-label={activeItem?.label}>
                {activeMenu === 'game' && <GamePanel exec={exec} g={g} gameOptions={gameOptions}/>}
                {activeMenu === 'save' && <SaveLoadPanel gameName={gameName} doFlash={doFlash}/>}
                {activeMenu === 'export' && <ExportPanel gameName={gameName} doFlash={doFlash}/>}
                {activeMenu === 'dialogs' && <DialogsPanel onSelect={showDialog} onSelectAll={showAllDialogs}/>}
                {activeMenu === 'custom' && children}
              </section>
            )}
          </div>
        )}
        <button css={[fabCss, dragging && fabDraggingCss]} {...dragProps} title="Drag to move" aria-label={isOpen ? 'Close dev tools' : 'Open dev tools'} aria-expanded={isOpen}
          onClick={() => isOpen ? close() : setIsOpen(true)}>
          <Logo css={logoCss}/>
        </button>
        {showGallery && <DialogsGallery close={() => setShowGallery(false)}/>}
      </div>
    </>,
    root
  )
}
