import { css } from '@emotion/react'
import { ReactNode } from 'react'
import { borderRadiusCss, getShineEffect, sizeCss, transparencyShadowEffect } from '../../../css'
import { MaterialContentProps, MaterialDescription } from '../MaterialDescription'

export abstract class WritingDescription<P extends number = number, M extends number = number, L extends number = number, ItemId = any, R extends number = number, V extends number = number>
  extends MaterialDescription<P, M, L, ItemId, R, V> {

  /** What is written on an item belongs to it: show it in the help of that item too */
  displayInParentItemHelp = true

  getFrontContent(_itemId: ItemId): ReactNode | undefined {
    return
  }

  content = ({ itemId, highlight, playDown }: MaterialContentProps<ItemId, M>) => {
    const size = this.getSize(itemId)
    const borderRadius = this.getBorderRadius(itemId)
    return <div css={[
      faceCss,
      sizeCss(size.width, size.height),
      borderRadius && borderRadiusCss(borderRadius),
      highlight ? getShineEffect(size) : playDown && transparencyShadowEffect
    ]}>
      {this.getFrontContent(itemId)}
    </div>
  }
}

export const isWritingDescription = <P extends number = number, M extends number = number, L extends number = number, ItemId = any, R extends number = number, V extends number = number>(description: MaterialDescription<P, M, L, ItemId, R, V>): description is WritingDescription<P, M, L, ItemId, R, V> => {
  return typeof (description as WritingDescription<P, M, L, ItemId, R, V>).getFrontContent === 'function'
}

const faceCss = css`
  position: absolute;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
`
