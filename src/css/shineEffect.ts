import { css, keyframes } from '@emotion/react'

const slideKeyframes = keyframes`
  0% {
    transform: translate(-33%, -33%);
  }
  50%, 100% {
    transform: translate(33%, 33%);
  }
`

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
 */
export const maskedShineEffect = (image: string) => css`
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
    ${shineEffect};
  }
`
