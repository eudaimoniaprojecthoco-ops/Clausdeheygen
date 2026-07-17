"use client";

import Script from "next/script";
import { useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: { sitekey: string; callback: (token: string) => void; "error-callback"?: () => void }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

// Cloudflare Turnstile widget — free CAPTCHA used to gate vote submissions.
// Requires NEXT_PUBLIC_TURNSTILE_SITE_KEY (client) and TURNSTILE_SECRET_KEY
// (server, verified in /api/votes/cast). Get both from the Cloudflare
// dashboard under Turnstile.
export default function Turnstile({ onVerify }: { onVerify: (token: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) {
    return (
      <p className="text-xs text-neutral-500">
        Turnstile not configured — set NEXT_PUBLIC_TURNSTILE_SITE_KEY to enable CAPTCHA in production.
      </p>
    );
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        async
        defer
        onLoad={() => {
          if (containerRef.current && window.turnstile) {
            widgetId.current = window.turnstile.render(containerRef.current, {
              sitekey: siteKey,
              callback: onVerify,
            });
          }
        }}
      />
      <div ref={containerRef} />
    </>
  );
}
