/**
 * @property count How many items there are in the row
 * @property visible How many are seen at once
 * @property gap From one item to the next one, in em. Negative when the row goes to the left
 */
export type CarouselRow = { count: number, visible: number, gap: number }

export const countPages = ({ count, visible }: CarouselRow) => Math.max(1, Math.ceil(count / visible))

export const limitPage = (row: CarouselRow, page: number) => Math.min(countPages(row) - 1, Math.max(0, page))

/** The index of the first item seen. The last page ends with the last item: there is no hole after it */
const getFirstSeen = (row: CarouselRow, page: number) =>
  Math.min(limitPage(row, page) * row.visible, Math.max(0, row.count - row.visible))

/** How far the row is moved to show a page, in em */
export const getPageOffset = (row: CarouselRow, page: number) => {
  const first = getFirstSeen(row, page)
  return first ? -first * row.gap : 0
}

/** The page on each side of the one that is shown, if any */
export const getSidePages = (row: CarouselRow, page: number) => {
  const [left, right] = row.gap < 0 ? [page + 1, page - 1] : [page - 1, page + 1]
  const getPage = (page: number) => page === limitPage(row, page) ? page : undefined
  return { left: getPage(left), right: getPage(right) }
}

/** How many items are hidden on each side of the page that is shown */
export const getHiddenCounts = (row: CarouselRow, page: number) => {
  const before = getFirstSeen(row, page)
  const after = Math.max(0, row.count - row.visible - before)
  return row.gap < 0 ? { left: after, right: before } : { left: before, right: after }
}

/** In milliseconds: how long a row that is released would go on */
const swipeInertia = 150
/** In parts of the width of what is seen */
const swipeRatio = 0.2
const endResistance = 0.25

/** The page to show after a swipe. The speed counts: a short and quick swipe is enough. Distance in em, speed in em by millisecond */
export const getSwipedPage = (row: CarouselRow, page: number, distance: number, speed: number) => {
  const reach = distance + speed * swipeInertia
  if (Math.abs(reach) < Math.abs(row.gap) * row.visible * swipeRatio) return page
  const { left, right } = getSidePages(row, page)
  return (reach > 0 ? left : right) ?? page
}

/** Under the finger, the row resists when there is nothing more on that side */
export const getSwipeShift = (row: CarouselRow, page: number, distance: number) => {
  const { left, right } = getSidePages(row, page)
  return (distance > 0 ? left : right) === undefined ? distance * endResistance : distance
}
