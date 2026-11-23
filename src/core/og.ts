// The site's preview image (app/opengraph-image.tsx) for pages that set their own openGraph: Next replaces a parent's openGraph whole, so a
// page's title and description dropped the root image and its shared link previewed with none (audit 2026-11-10, bug 7).
export const OG_IMAGES = [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Pantara: work confirmed by both sides" }];
