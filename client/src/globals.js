// React is bundled into the page (no CDN). The components use these as globals.
import * as R from 'react';
import { createRoot } from 'react-dom/client';
globalThis.React = R;
globalThis.ReactDOM = { createRoot };
