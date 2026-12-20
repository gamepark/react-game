import { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useResultText } from '../../hooks'
import { gameContext } from '../GameProvider'
import { useResultReveal } from './resultReveal'

/** The result in the header bar, or in the result dialog: a neutral text while the result is revealed, then who wins */
export const ResultText = ({ dialog = false }: { dialog?: boolean }) => {
  const { t } = useTranslation('common')
  const scoring = useContext(gameContext).scoring
  const resultText = useResultText()
  const { told } = useResultReveal()
  if (!told) {
    const CountingHeader = scoring?.CountingHeader
    return CountingHeader ? <CountingHeader/> : <>{t('result.counting', 'Counting the points…')}</>
  }
  const ResultHeader = dialog ? scoring?.ResultDialogHeader ?? scoring?.ResultHeader : scoring?.ResultHeader
  return ResultHeader ? <ResultHeader/> : <>{resultText}</>
}
