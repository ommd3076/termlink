import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { UploadTool } from './UploadTool';

// Separate Vite entry, loaded only by the landing page. The static HTML
// already contains the #upload-tool fallback text, which this replaces.
const mount = document.getElementById('upload-tool');
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <UploadTool />
    </StrictMode>,
  );
}
