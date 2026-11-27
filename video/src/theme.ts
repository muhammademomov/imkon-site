import { loadFont as loadGeologica } from '@remotion/google-fonts/Geologica';
import { loadFont as loadOnest } from '@remotion/google-fonts/Onest';

// Same palette and fonts as the website.
export const C = {
  paper: '#F3F5F2',
  ink: '#0B100F',
  ink2: '#131A18',
  ink3: '#1B2421',
  line: '#222D29',
  mute: '#8E9B95',
  jade: '#0B7553',
  jade2: '#0E8D63',
  mint: '#86DDB9',
  gold: '#D2A85C',
  white: '#FFFFFF',
};

export const DISPLAY = loadGeologica('normal', { weights: ['300', '500', '600', '700'], subsets: ['cyrillic', 'latin'] }).fontFamily;
export const BODY = loadOnest('normal', { weights: ['400', '500', '600'], subsets: ['cyrillic', 'latin'] }).fontFamily;
