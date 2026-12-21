import { PixelSprite } from './PixelSprite'
import { ICON_PALETTE, POTION_ICON, SLASH_ICON, SWAP_ICON } from './sprites'

export function CornerCutterIcon() {
  return <PixelSprite pixels={SLASH_ICON} palette={ICON_PALETTE} scale={3} />
}

export function DoubleDipIcon() {
  return <PixelSprite pixels={POTION_ICON} palette={ICON_PALETTE} scale={3} />
}

export function SwapIcon() {
  return <PixelSprite pixels={SWAP_ICON} palette={ICON_PALETTE} scale={3} />
}
