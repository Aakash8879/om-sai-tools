import '@fontsource-variable/anek-latin/wdth.css';
import './styles.css';
import { setUpLanguage } from './language';
import { setUpMenu } from './menu';
import { pageLang, WORDS } from './words';

const header = document.querySelector<HTMLElement>('header');
const menu = document.querySelector<HTMLButtonElement>('#menu');
if (header && menu) setUpMenu(header, menu, WORDS[pageLang()]);
setUpLanguage(pageLang());
