import { ConsoleApiName, datadogLogs, StatusType } from '@datadog/browser-logs'
import { css, Global, Theme, ThemeProvider } from '@emotion/react'
import { LocalGameProvider, LocalGameProviderProps, RemoteGameProvider, TRPCProvider } from '@gamepark/react-client'
import { merge } from 'es-toolkit'
import { PropsWithChildren, useEffect } from 'react'
import { BackgroundTheme, defaultTheme } from '../../css'
import { normalize } from '../../css/normalize'
import { DeepPartial } from '../../utilities'
import { redirectToPlatformGamePage } from '../../utilities/platform.util'
import { setupTranslation } from '../../utilities/translation.util'
import { DefaultMaterialGameSounds } from '../material'
import { getImagesOutsideMaterial } from '../material/ImageLoader/getImagesOutsideMaterial'
import { isMaterialTutorial } from '../tutorial'
import { wrapRulesWithTutorial } from '../tutorial/TutorialRulesWrapper'
import { wrapRulesWithViews } from '../view'
import { ConnectionStatusReporter } from './ConnectionStatusReporter'
import { GameContext } from './GameContext'
import { GameErrorBoundary } from './GameErrorBoundary'
import { getGameOrientation, setGameOrientation } from './screen/screen'
import { ScreenProvider } from './screen/ScreenProvider'
import { SoundsMutedSync } from './SoundsMutedSync'
import { translateMaterial } from './translateMaterial'
import { TutorialProgressReporter } from './TutorialProgressReporter'

const query = new URLSearchParams(window.location.search)
const gameId = query.get('game')
const locale = query.get('locale') || 'en'
// Before anything loads: a game opened directly on its subdomain is played in its platform page
const leavingForPlatform = redirectToPlatformGamePage()

export type GameProviderProps<Game = any, GameView = Game, Move = string, MoveView = Move, PlayerId extends number = number>
  = LocalGameProviderProps<Game, GameView, Move, MoveView, PlayerId> & GameContext<Game, Move, PlayerId> & {
  theme?: DeepPartial<Theme>
}

export const GameProvider = <Game, GameView = Game, Move = string, MoveView = Move, PlayerId extends number = number>(
  { materialI18n, theme = {}, children, ...props }: PropsWithChildren<GameProviderProps<Game, GameView, Move, MoveView, PlayerId>>
) => {
  setupTranslation(props.game)
  initDatadog(props.game)

  useEffect(() => {
    if (isMaterialTutorial(props.tutorial)) {
      wrapRulesWithTutorial(props.tutorial, props.Rules)
    }
  }, [props.tutorial, props.Rules])

  // Before anything reads the state: the first view must be there when the table is drawn
  if (props.views) wrapRulesWithViews(props.views, props.Rules)

  setGameOrientation(getGameOrientation(props))

  // Before the translation: it replaces the images of the original language
  const imagesOutsideMaterial = getImagesOutsideMaterial({ ...props, materialI18n } as Partial<GameContext>)

  if (leavingForPlatform) return null

  translateMaterial(props.material, materialI18n?.[locale], props.portrait?.material, props.portrait?.materialI18n?.[locale])
  // Mounted inside the game provider, never above it: both providers are what supply the redux store, and the
  // sounds read the game state through it. Built once here rather than written into each branch, so the two
  // cannot drift apart.
  const content = <>{children}<DefaultMaterialGameSounds/><SoundsMutedSync/></>
  return (
    <GameErrorBoundary>
      <ScreenProvider context={{ ...props, imagesOutsideMaterial } as GameContext}>
        <ThemeProvider theme={merge(defaultTheme, theme) as Theme}>
          <Global styles={[normalize, globalCss]}/>
          <TRPCProvider>
            {gameId ?
              <RemoteGameProvider gameId={gameId} {...props}>{content}<ConnectionStatusReporter/></RemoteGameProvider> :
              <LocalGameProvider {...props}>{content}<TutorialProgressReporter/></LocalGameProvider>
            }
          </TRPCProvider>
        </ThemeProvider>
      </ScreenProvider>
    </GameErrorBoundary>
  )
}

// Init Datadog logs
const consoleLevelsByLogLevel: Record<string, ConsoleApiName[]> = {
  [StatusType.debug]: ['debug', 'info', 'warn', 'error', 'log'],
  [StatusType.info]: ['info', 'warn', 'error', 'log'],
  [StatusType.warn]: ['warn', 'error'],
  [StatusType.error]: ['error']
}

function getForwardConsoleLogs(): ConsoleApiName[] {
  return consoleLevelsByLogLevel[process.env.LOGGER_LEVEL as StatusType] ?? consoleLevelsByLogLevel[StatusType.error]
}

let datadogInitialized = false

function initDatadog(service: string) {
  if (datadogInitialized || process.env.NODE_ENV !== 'production') return
  datadogInitialized = true
  datadogLogs.init({
    clientToken: process.env.DATADOG_CLIENT_TOKEN ?? 'pubdb04a43151132f11ed7347e785e3902a',
    site: 'datadoghq.eu',
    service,
    version: process.env.VERSION,
    beforeSend: (event) => !event.message?.includes('sockjs') && !event.message?.includes('Script error') && !event.message?.includes('Fetch error'),
    forwardConsoleLogs: getForwardConsoleLogs()
  })
  datadogLogs.logger.setLevel(process.env.LOGGER_LEVEL as StatusType || StatusType.error)
  // Lets the logs of one game be found from a player's report (the game id is in the platform's game page URL)
  if (gameId) datadogLogs.setGlobalContextProperty('gameId', gameId)
}

const globalCss = (theme: Theme) => css`
  :root {
    --gp-primary: ${theme.palette.primary};
    --gp-primary-hover: ${theme.palette.primaryHover};
    --gp-primary-active: ${theme.palette.primaryActive};
    --gp-primary-light: ${theme.palette.primaryLight};
    --gp-primary-lighter: ${theme.palette.primaryLighter};
    --gp-surface: ${theme.palette.surface};
    --gp-on-surface: ${theme.palette.onSurface};
    --gp-on-surface-focus: ${theme.palette.onSurfaceFocus};
    --gp-on-surface-active: ${theme.palette.onSurfaceActive};
    --gp-danger: ${theme.palette.danger};
    --gp-danger-hover: ${theme.palette.dangerHover};
    --gp-danger-active: ${theme.palette.dangerActive};
    --gp-disabled: ${theme.palette.disabled};
    --gp-dialog-bg: ${theme.dialog.backgroundColor};
    --gp-dialog-color: ${theme.dialog.color};
    --gp-font-family: "${theme.root.fontFamily}", sans-serif;
    --gp-result-border: ${theme.result?.border ?? theme.palette.primary};
    --gp-result-icon: ${theme.result?.icon ?? theme.palette.onSurface};
    --gp-timestats-think-bg: ${theme.timeStats?.thinkBackground ?? '#fff3e3'};
    --gp-timestats-wait-bg: ${theme.timeStats?.waitBackground ?? '#b3e9f0'};
    --gp-ring-color-1: ${theme.playerPanel?.activeRingColors?.[0] ?? 'gold'};
    --gp-ring-color-2: ${theme.playerPanel?.activeRingColors?.[1] ?? theme.palette.primary};
    --gp-scale: 1;
  }

  /* Scale down the UI chrome on desktop only. A phone is small in at least one dimension whatever
     its orientation, so both dimensions must be tested (testing the height alone matched portrait). */
  @media only screen and (min-width: 600px) and (min-height: 600px) {
    :root {
      --gp-scale: 0.8;
    }
  }

  html, body {
    /* iOS Safari: prevent the bottom-edge swipe from revealing the navigation bar
       and the top-edge swipe from triggering pull-to-refresh. Without this, a drag
       gesture that starts near the bottom collapses the page. */
    overscroll-behavior: none;
    overscroll-behavior-y: none;
  }

  html {
    box-sizing: border-box;
  }

  *, *::before, *::after {
    box-sizing: inherit;
  }

  body {
    margin: 0;
    font-family: var(--gp-font-family);
    font-size: 1vh;
    font-size: 1dvh;
    /* iOS Safari: lock the body in place so the bottom bar doesn't intrude during drags. */
    position: fixed;
    inset: 0;
    overflow: hidden;
  }

  #root {
    position: absolute;
    height: 100vh;
    height: 100dvh;
    width: 100vw;
    width: 100dvw;
    -webkit-touch-callout: none;
    user-select: none;
    overflow: hidden;
    color: #eee;
    // Disable native zoom
    touch-action: none;
    ${backgroundCss(theme.root.background)};
  }

  /* Chrome, Edge, and Safari */

  *::-webkit-scrollbar {
    width: 6px;
  }

  *::-webkit-scrollbar-track {
    background: transparent;
  }

  *::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.2);
    border-radius: 3px;
  }
`

const backgroundCss = ({ image, overlay }: BackgroundTheme) => overlay ?
  css`
    background: linear-gradient(${overlay}, ${overlay}), url(${image}) center / cover, black;
  ` :
  css`
    background: url(${image}) center / cover, black;
  `
