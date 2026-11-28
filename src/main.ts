import { t } from './i18n/pl';

const app = document.querySelector<HTMLDivElement>('#app');
if (app) app.textContent = t.appName;
