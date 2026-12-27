import { css, keyframes } from '@emotion/react'

const slideKeyframes = keyframes`
  0% {
    transform: translate(-33%, -33%);
  }
  50%, 100% {
    transform: translate(33%, 33%);
  }
`

/**
 * A shine that sweeps an element of any size. The browser holds in memory an image 9 times larger than the element:
 * when the size is known, prefer {@link getShineEffect}, that looks the same.
 */
export const shineEffect = css`
  overflow: hidden;

  &:after {
    content: '';
    position: absolute;
    pointer-events: none;
    left: -100%;
    right: -100%;
    top: -100%;
    bottom: -100%;
    animation: ${slideKeyframes} 2s linear infinite;
    z-index: 1;
    transform-style: preserve-3d;
    background: linear-gradient(to bottom right,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0) 34%,
    rgba(255, 255, 255, 0.7) 50%,
    rgba(255, 255, 255, 0) 66%,
    rgba(255, 255, 255, 0) 100%);
  }
`

/** From beyond the top left corner of the element to beyond the bottom right one */
const getBandKeyframes = (angle: number) => keyframes`
  0% {
    transform: translateX(-127.083%) skewX(${angle}deg);
  }
  50%, 100% {
    transform: translateX(79.167%) skewX(${angle}deg);
  }
`

/**
 * The same shine as {@link shineEffect}, for an element whose size is known: only the band moves, leaning along the diagonal of the element.
 * It takes 4 times less memory, which matters on a phone when many items can be moved.
 *
 * @param size Size of the element, in any unit: only its proportions count
 */
export const getShineEffect = ({ width, height }: { width: number, height: number }) => css`
  overflow: hidden;

  &:after {
    content: '';
    position: absolute;
    pointer-events: none;
    left: 0;
    /* A little higher than the element: its slanted ends would be seen on the edges */
    top: -2%;
    width: 192%;
    height: 104%;
    animation: ${getBandKeyframes(-Math.atan(width / height) * 180 / Math.PI)} 2s linear infinite;
    z-index: 1;
    background: linear-gradient(to right, rgba(255, 255, 255, 0), rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0));
  }
`

/**
 * The same shine as {@link shineEffect}, for an image with transparency: the image itself masks the shine, so that the
 * band only sweeps the opaque part of the item instead of the rectangle around it.
 *
 * The mask must stay still while the band moves, so they are on 2 boxes: the mask on a {@link ShineMask} the element has
 * to contain, and the band on its pseudo-element. Only the transform of the band is animated: moving a background under
 * the mask, on a single box, has the browser paint the item again at each frame.
 * Nothing is clipped on the item itself, so its children and a filter on it (see glowEffect) are left alone.
 *
 * @param image The image displayed by the element, sized like its background (cover)
 * @param size Size of the element, when it is known: the shine then takes less memory, see {@link getShineEffect}
 */
export const maskedShineEffect = (image: string, size?: { width: number, height: number }) => css`
  > [data-shine-mask] {
    display: block;
    position: absolute;
    pointer-events: none;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    mask-image: url(${image});
    mask-size: cover;
    mask-repeat: no-repeat;
    -webkit-mask-image: url(${image});
    -webkit-mask-size: cover;
    -webkit-mask-repeat: no-repeat;
    ${size ? getShineEffect(size) : shineEffect};
  }
`
