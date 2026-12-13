import astaImage from '../assets/images/cards/asta-kid.jpg'
import mimosaImage from '../assets/images/cards/mimosa.jpg'
import noelleImage from '../assets/images/cards/noelle.jpg'
import noelleValkyrieImage from '../assets/images/cards/noelle-valkiria.jpg'
import vangeanceImage from '../assets/images/cards/vangeance.jpg'
import yamiImage from '../assets/images/cards/yami.jpg'
import luckImage from '../assets/images/cards/luck.jpg'
import yunoImage from '../assets/images/cards/yuno-kid.jpg'
import magnaImage from '../assets/images/cards/magna.jpg'
import charmyImage from '../assets/images/cards/charmy.jpg'
import finralImage from '../assets/images/cards/finral.jpg'
import gaucheImage from '../assets/images/cards/gauche.jpg'
import gordonImage from '../assets/images/cards/gordon.jpg'
import greyImage from '../assets/images/cards/grey.jpg'
import henryImage from '../assets/images/cards/henry.jpg'
import nachtImage from '../assets/images/cards/nacht.jpg'
import secreImage from '../assets/images/cards/secre.jpg'
import vanessaImage from '../assets/images/cards/vanessa.jpg'
import zoraImage from '../assets/images/cards/zora.jpg'
import astaAdultImage from '../assets/images/cards/asta.jpg'
import astaDevilUnionImage from '../assets/images/cards/asta-devil-union.jpg'
import yunoAdultImage from '../assets/images/cards/yuno.jpg'
import yunoBoreasImage from '../assets/images/cards/yuno-espiritu-boreas.jpg'
import charlotteImage from '../assets/images/cards/charlotte.jpg'
import danteBaseImage from '../assets/images/cards/dante(base).jpg'
import danteFullImage from '../assets/images/cards/dante-100.jpg'
import dorothyImage from '../assets/images/cards/dorothy.jpg'
import fanaImage from '../assets/images/cards/fana.jpg'
import marsImage from '../assets/images/cards/mars.jpg'
import fuegoleonImage from '../assets/images/cards/fuegoleon.jpg'
import jackImage from '../assets/images/cards/jack.jpg'
import juliusImage from '../assets/images/cards/julius.jpg'
import kaiserImage from '../assets/images/cards/kaiser.jpg'
import klausImage from '../assets/images/cards/klaus.jpg'
import langrisImage from '../assets/images/cards/langris.jpg'
import lichtImage from '../assets/images/cards/licht.jpg'
import lilithNaamahImage from '../assets/images/cards/lilith-y-naamah.jpg'
import megiculaImage from '../assets/images/cards/megicula.jpg'
import nozelImage from '../assets/images/cards/nozel.jpg'
import patryImage from '../assets/images/cards/patry.jpg'
import rhyaImage from '../assets/images/cards/rhya.jpg'
import rillImage from '../assets/images/cards/rill.jpg'
import vanicaBaseImage from '../assets/images/cards/vanica-base.jpg'
import vanicaFullImage from '../assets/images/cards/vanica-100.jpg'
import vettoImage from '../assets/images/cards/vetto.jpg'
import zagredImage from '../assets/images/cards/zagred.jpg'
import zenonBaseImage from '../assets/images/cards/zenon-base.jpg'
import zenonFullImage from '../assets/images/cards/zenon-100.jpg'
import mereoleonaImage from '../assets/images/cards/mereoleona.jpg'
import sekkeImage from '../assets/images/cards/sekke.jpg'
import ursulaImage from '../assets/images/cards/ursula.jpg'
import luciferoImage from '../assets/images/cards/lucifero.jpg'

const cardArtwork: Record<string, string> = {
  asta: astaImage,
  mimosa: mimosaImage,
  yuno: yunoImage,
  noelle: noelleImage, 'noelle-valkyrie': noelleValkyrieImage,
  vangeance: vangeanceImage,
  yami: yamiImage,
  luck: luckImage,
  magna: magnaImage, charmy: charmyImage, finral: finralImage, gauche: gaucheImage,
  gordon: gordonImage, grey: greyImage, henry: henryImage, nacht: nachtImage,
  secre: secreImage, vanessa: vanessaImage, zora: zoraImage,
  'asta-adult': astaAdultImage, 'asta-devil-union': astaDevilUnionImage, 'yuno-adult': yunoAdultImage, 'yuno-boreas': yunoBoreasImage,
  charlotte: charlotteImage, 'dante-base': danteBaseImage, 'dante-100': danteFullImage,
  dorothy: dorothyImage, fana: fanaImage, mars: marsImage,
  fuegoleon: fuegoleonImage, jack: jackImage, julius: juliusImage,
  kaiser: kaiserImage, klaus: klausImage, langris: langrisImage,
  licht: lichtImage, 'lilith-naamah': lilithNaamahImage, megicula: megiculaImage,
  nozel: nozelImage, patry: patryImage, rhya: rhyaImage, rill: rillImage,
  'vanica-base': vanicaBaseImage, 'vanica-100': vanicaFullImage, vetto: vettoImage,
  zagred: zagredImage, 'zenon-base': zenonBaseImage, 'zenon-100': zenonFullImage,
  'rill-decoy': rillImage,
  mereoleona: mereoleonaImage,
  sekke: sekkeImage,
  ursula: ursulaImage,
  lucifero: luciferoImage,
}

export function getCardArtwork(kind: string): string {
  return cardArtwork[kind] ?? astaImage
}
