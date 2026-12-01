import astaImage from '../assets/images/cards/asta-kid.jpg'
import mimosaImage from '../assets/images/cards/mimosa.jpg'
import noelleImage from '../assets/images/cards/noelle.jpg'
import vangeanceImage from '../assets/images/cards/vangeance.jpg'
import yamiImage from '../assets/images/cards/yami.jpg'
import luckImage from '../assets/images/cards/luck.jpg'
import yunoImage from '../assets/images/cards/yuno-kid.jpg'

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
