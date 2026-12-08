import usimLogo from '../assets/usim-logo.png';
import arialFont from '../assets/arial.ttf';
import arialBoldFont from '../assets/arialbd.ttf';
import { buildPaperWorkDocument, registerPaperWorkFonts } from '../pdf/buildPaperWorkDocument';

registerPaperWorkFonts({
  arialFontSrc: arialFont,
  arialBoldFontSrc: arialBoldFont
});

const PaperWorkDocument = ({ data }) => buildPaperWorkDocument({
  data,
  usimLogoSrc: usimLogo
});

export default PaperWorkDocument;
