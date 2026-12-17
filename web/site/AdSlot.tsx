import React from 'react';
/**
 * Advertising slot. Renders nothing unless VITE_ADSENSE_CLIENT was set at
 * build time. Used on public landing content only, never in the tool or app.
 */
export function AdSlot({ client }: { client?: string }) {
  if (!client) return null;
  return (
    <aside className="ad-slot" aria-label="Advertisement">
      <p className="ad-slot__label">Advertisement</p>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
      <script dangerouslySetInnerHTML={{ __html: '(adsbygoogle = window.adsbygoogle || []).push({});' }} />
    </aside>
  );
}
