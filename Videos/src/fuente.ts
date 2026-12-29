import {loadFont} from '@remotion/fonts';
import montserrat800 from '@fontsource/montserrat/files/montserrat-latin-800-normal.woff2';
import {FUENTE} from './diseno.ts';

// Se empaqueta desde node_modules: el render no depende de internet.
export const fuenteLista = loadFont({family: FUENTE, url: montserrat800, weight: '800'});
