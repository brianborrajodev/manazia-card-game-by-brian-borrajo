import astaImage from './assets/asta-kid.jpg'
import mimosaImage from './assets/mimosa.jpg'
import noelleImage from './assets/noelle.jpg'
import vangeanceImage from './assets/vangeance.jpg'
import yamiImage from './assets/yami.jpg'
import luckImage from './assets/luck.jpg'
import yunoImage from './assets/yuno-kid.jpg'

const cardArtwork: Record<string, string> = {
  asta: astaImage,
  mimosa: mimosaImage,
  yuno: yunoImage,
  noelle: noelleImage,
  vangeance: vangeanceImage,
  yami: yamiImage,
  luck: luckImage,
}

export function getCardArtwork(kind: string): string {
  return cardArtwork[kind] ?? astaImage
}
