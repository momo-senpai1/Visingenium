// fonts are bundled with the site (no request to Google Fonts)
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@xyflow/react/dist/base.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { upgradeLegacyHash } from './lib/route';
import { installSvgMath } from './lib/svgMathObserver';

// links from before the switch to clean URLs (/#/flowsheet) still work
upgradeLegacyHash();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// symbols in third-party SVG text (chart labels) are set after rendering
installSvgMath();
