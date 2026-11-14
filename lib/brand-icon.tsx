import { ImageResponse } from "next/og";

/**
 * Kantong app icon: a white envelope on banknote red. Rendered with next/og so
 * every size (favicon, Apple touch icon, PWA icons) comes from one drawing.
 * `maskable` adds safe-zone padding for Android adaptive icons.
 */
export function brandIcon(size: number, opts: { maskable?: boolean; rounded?: boolean } = {}) {
  const pad = opts.maskable ? size * 0.2 : size * 0.18;
  const glyph = size - pad * 2;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#B3282F",
          borderRadius: opts.rounded ? size * 0.22 : 0,
        }}
      >
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5.5" width="18" height="13" rx="2.6" />
          <path d="M3.6 7 12 12.8 20.4 7" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
