import { css, Interpolation, Theme } from '@emotion/react'
import { HiddenMaterialRules, HidingSecretsStrategy, MaterialItem } from '@gamepark/rules-api'
import { backgroundCss, borderRadiusCss, getShineEffect, maskedShineEffect, playDownCss, shadowCss, ShineMask, sizeCss, transformCss } from '../../../css'
import { getItemLocator, ItemContext, MaterialContext } from '../../../locators'
import { mirrorTransforms } from '../animations'
import { MaterialContentProps } from '../MaterialDescription'
import { MobileMaterialDescription } from '../MobileMaterialDescription'

export abstract class FlatMaterialDescription<P extends number = number, M extends number = number, L extends number = number, ItemId = any, R extends number = number, V extends number = number>
  extends MobileMaterialDescription<P, M, L, ItemId, R, V> {

  /**
   * Front image(s) to display. Accepts a single image or an array of alternatives
   * from which one is randomly picked per displayed instance (see {@link getImage}).
   */
  image?: string | string[]

  /**
   * Front images indexed by item id. Each entry accepts a single image or an array
   * of alternatives from which one is randomly picked per displayed instance.
   */
  images?: Record<ItemId extends keyof any ? ItemId : never, string | string[]>

  /**
   * Returns the front image to display for a given item.
   * When several alternatives are configured (array of strings), a random one is
   * picked for each visual instance and memorized, so subsequent renders of the
   * same instance keep showing the same image.
   *
   * @param itemId Id of the item
   * @param itemIndex Index of the item in the game state (undefined for components rendered outside of the game table)
   * @param displayIndex Index of the visual copy when an item has `quantity > 1` (undefined when not applicable)
   */
  getImage(itemId: ItemId, itemIndex?: number, displayIndex?: number): string | undefined {
    const frontId = this.getFrontId(itemId)
    const candidates = this.images?.[frontId as keyof typeof this.images] ?? this.image
    return this.pickImage('front', frontId, candidates, itemIndex, displayIndex)
  }

  backImage?: string | string[]
  backImages?: Record<ItemId extends keyof any ? ItemId : never, string | string[]>

  getBackImage(itemId: ItemId, itemIndex?: number, displayIndex?: number): string | undefined {
    const backId = this.getBackId(itemId)
    const candidates = this.backImages?.[backId as keyof typeof this.backImages] ?? this.backImage
    return this.pickImage('back', backId, candidates, itemIndex, displayIndex)
  }

  private pickedImages: Record<string, string> = {}

  private pickImage(face: 'front' | 'back', id: unknown, candidates: string | string[] | undefined,
                    itemIndex: number | undefined, displayIndex: number | undefined): string | undefined {
    if (!candidates) return
    if (typeof candidates === 'string') return candidates
    if (candidates.length <= 1) return candidates[0]
    const key = `${face}|${String(id)}|${itemIndex ?? ''}|${displayIndex ?? ''}`
    if (!this.pickedImages[key]) {
      this.pickedImages[key] = candidates[Math.floor(Math.random() * candidates.length)]
    }
    return this.pickedImages[key]
  }

  getImages(): string[] {
    const images: string[] = []
    if (this.image) images.push(...toArray(this.image))
    if (this.images) images.push(...(Object.values(this.images) as (string | string[])[]).flatMap(toArray))
    if (this.backImage) images.push(...toArray(this.backImage))
    if (this.backImages) images.push(...(Object.values(this.backImages) as (string | string[])[]).flatMap(toArray))
    return images
  }

  protected getFrontId(itemId: ItemId) {
    return typeof itemId === 'object' ? (itemId as any).front : itemId as keyof any
  }

  protected getBackId(itemId: ItemId) {
    return typeof itemId === 'object' ? (itemId as any).back : itemId as keyof any
  }

  protected hasBackFace() {
    return !!this.backImage || !!this.backImages
  }

  /**
   * If the items image has transparency (shadows must be handled inside the image if there is transparency)
   */
  transparency = false

  /**
   * Whether a specific item has transparency. Default to {@link transparency}
   * @param _itemId the item id
   */
  hasTransparency(_itemId: ItemId): boolean {
    return this.transparency
  }

  isFlipped(item: Partial<MaterialItem<P, L, ItemId>>, _context: MaterialContext<P, M, L, R, V>): boolean {
    return this.hasBackFace() && this.getFrontId(item.id as ItemId) === undefined
  }

  /**
   * On the table, an item also shows its back wherever the rules hide its front ({@link HiddenMaterialRules.hidingStrategies}).
   * The id alone is not enough: once the game is over, every id is revealed, which would turn over all the cards in the
   * decks and in the hands of the other players. The help dialog keeps relying on the id ({@link isFlippedInDialog}), so
   * a revealed item can still be looked at by clicking it.
   */
  isFlippedOnTable(item: Partial<MaterialItem<P, L, ItemId>>, context: MaterialContext<P, M, L, R, V>): boolean {
    return this.isFlipped(item, context) || this.isFrontHiddenByRules(item, context)
  }

  /**
   * Whether the {@link HiddenMaterialRules.hidingStrategies} of the game hide the front of the item from the player,
   * where the item stands: the strategy removes either its "id" or its "id.front".
   */
  protected isFrontHiddenByRules(item: Partial<MaterialItem<P, L, ItemId>>, context: MaterialContext<P, M, L, R, V>): boolean {
    if (!this.hasBackFace() || !item.location) return false
    const hidingStrategies = (context.rules as Partial<HiddenMaterialRules<P, M, L, R, V>>).hidingStrategies
    if (!hidingStrategies) return false
    const type = 'type' in context ? (context as ItemContext<P, M, L, R, V>).type : this.getType(context)
    const strategy = type !== undefined ? hidingStrategies[type]?.[item.location.type] as HidingSecretsStrategy<P, L> | undefined : undefined
    return !!strategy?.(item as MaterialItem<P, L>, context.player).some(path => path === 'id' || path === 'id.front')
  }

  private getType(context: MaterialContext<P, M, L, R, V>): M | undefined {
    const type = Object.keys(context.material).find(type => context.material[type as unknown as M] === this)
    return type !== undefined ? Number(type) as M : undefined
  }

  isFlippedInDialog(item: Partial<MaterialItem<P, L, ItemId>>, context: MaterialContext<P, M, L, R, V>): boolean {
    return this.isFlipped(item, context)
  }

  getItemTransform(item: MaterialItem<P, L, ItemId>, context: ItemContext<P, M, L, R, V>): string[] {
    const transform = super.getItemTransform(item, context)
    if (this.isFlippedOnTable(item, context)) transform.push('rotateY(180deg)')
    return transform
  }

  getFaceRotation(item: MaterialItem<P, L, ItemId>, context: ItemContext<P, M, L, R, V>): number {
    return this.isFlippedOnTable(item, context) ? 180 : 0
  }

  content = (props: MaterialContentProps<ItemId, M>) => this.contentWithBackChildren(props)

  /**
   * Each face carries its own children: whoever renders the item decides which face a location belongs to, and
   * gives it as children or as backChildren (see {@link Locator.getParentFace}). A face turned away from the
   * player is hidden by its backface-visibility, which takes it and its children out of the page altogether,
   * pointer events included, which is exactly what a location printed on the other face has to be.
   * Only the face that is up is highlighted, when it is known: the browser animates the other one at the same cost.
   */
  contentWithBackChildren = ({ itemId, itemIndex, displayIndex, highlight, flipped, playDown, preview, children, backChildren }: MaterialContentProps<ItemId, M>) => {
    const image = this.getImage(itemId, itemIndex, displayIndex)
    const backImage = this.getBackImage(itemId, itemIndex, displayIndex)
    const size = this.getSize(itemId)
    const borderRadius = this.getBorderRadius(itemId)
    const transparency = this.hasTransparency(itemId)
    const highlightFront = highlight && flipped !== true
    const highlightBack = highlight && flipped !== false
    return <>
      <div css={[
        faceCss,
        this.getFrontExtraCss(itemId),
        sizeCss(size.width, size.height),
        image && [backgroundCss(image), !transparency && shadowCss],
        borderRadius && borderRadiusCss(borderRadius),
        highlightFront ? this.getHighlightCss(itemId, image) : (playDown && playDownCss(transparency)),
        preview && previewCss,
        // We must add a little of translateZ since Safari/Chrome on iOS consider the two faces at the same level, so the backface-visibility is wrongly applied
        transformCss('translateZ(0.001px)')
      ]}>
        {children}
        {highlightFront && transparency && <ShineMask/>}
      </div>
      {backImage && <div css={[
        faceCss,
        this.getBackExtraCss(itemId),
        sizeCss(size.width, size.height),
        backgroundCss(backImage), !transparency && shadowCss,
        borderRadius && borderRadiusCss(borderRadius),
        transformCss('rotateY(-180deg)'),
        highlightBack ? this.getHighlightCss(itemId, backImage) : (playDown && playDownCss(transparency)),
        preview && previewCss
      ]}>
        {backChildren}
        {highlightBack && transparency && <ShineMask/>}
      </div>}
    </>
  }

  /**
   * Css of a face of a highlighted item, the one that can be moved. By default, a shine sweeps the face: on an image
   * with {@link transparency}, the image masks the shine so that it follows the outline of the item.
   * Override it to draw more attention to the item, for instance by adding a motion from the highlight effects
   * (floatEffect, breatheEffect, glowEffect…) to the shine.
   *
   * @param itemId Id of the item
   * @param image Image of the face: the front image for the front face, the back image for the back face
   */
  getHighlightCss(itemId: ItemId, image?: string): Interpolation<Theme> {
    const size = this.getSize(itemId)
    return image && this.hasTransparency(itemId) ? maskedShineEffect(image, size) : getShineEffect(size)
  }

  getFrontExtraCss(_itemId: ItemId): Interpolation<Theme> {
    return
  }

  getBackExtraCss(_itemId: ItemId): Interpolation<Theme> {
    return
  }

  /**
   * An item turned onto a back that all items of its type share is not hovered: every one of them looks the same,
   * so there is nothing to look closer at.
   * {@link backImage} on purpose here rather than {@link hasBackFace}: when the backs differ from one item to the
   * next ({@link backImages}), the back carries something of its own and hovering it is legitimate.
   *
   * An item that is hovered while turned onto its back has what the locator asks for mirrored.
   * {@link getItemTransform} ends with the rotateY(180deg) that shows the back, so everything the locator returns
   * would otherwise be read in a frame that has been turned over: a translateZ would push the item away from the
   * player instead of lifting it towards them, and a rotateZ would tilt it the wrong way round, doubling the angle
   * of a hand instead of straightening it. Mirroring leaves the locator to describe what it means, in the frame it
   * means it in, whichever face the item shows.
   * Wrapping the list in the 2 rotations computes the same thing, and is what a list that cannot be mirrored falls
   * back on, at the price of a transition that swings the item sideways on its way (see {@link mirrorTransforms}).
   */
  getHoverTransform(item: MaterialItem<P, L, ItemId>, context: ItemContext<P, M, L, R, V>): string[] {
    const locator = getItemLocator(item, context)
    const flipped = this.isFlippedOnTable(item, context)
    if (!locator || (this.backImage && flipped)) return []
    const transform = locator.getHoverTransform(item, context)
    if (!flipped || !transform.length) return transform
    return mirrorTransforms(transform) ?? ['rotateY(-180deg)', ...transform, 'rotateY(180deg)']
  }

  getHelpDisplayExtraCss(item: Partial<MaterialItem<P, L, ItemId>>, context: ItemContext<P, M, L, R, V>): Interpolation<Theme> {
    return this.isFlippedInDialog(item, context) && transformCss('rotateY(180deg)')
  }
}

const faceCss = css`
  position: absolute;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
`

const previewCss = css`
  opacity: 0.7;
`

function toArray(value: string | string[]): string[] {
  return Array.isArray(value) ? value : [value]
}
