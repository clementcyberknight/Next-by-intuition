import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Web-only document wrapper: keeps the prototype on a true black canvas. */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0052FF" />
        <meta
          name="description"
          content="Next — copy the best traders and trade what happens next."
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root { background: #1A1A1A; margin: 0; min-height: 100%; }
              body { overscroll-behavior: none; }
              * { box-sizing: border-box; }
              input:focus, textarea:focus, *:focus-visible {
                outline: none !important;
              }
              ::selection { background: #0052FF; color: #FFFFFF; }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
