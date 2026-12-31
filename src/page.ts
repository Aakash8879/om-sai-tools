import '@fontsource-variable/anek-latin/wdth.css';
import './styles.css';
import { setUpMenu } from './menu';

const header = document.querySelector<HTMLElement>('header');
const menu = document.querySelector<HTMLButtonElement>('#menu');
if (header && menu) setUpMenu(header, menu);
