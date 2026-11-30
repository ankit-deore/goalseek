/**
 * A small letter tile for a site. We don't load favicons from a third-party
 * service, so the sites you save stay private.
 */
export function SiteMark({ site }: { site: string }) {
  const name = site.replace(/^https?:\/\//, "").replace(/^www\./, "");
  const letter = name.charAt(0).toUpperCase() || "?";
  // A stable hue per site, picked from a small palette in CSS.
  const tone = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 6;
  return (
    <span className={`site-mark site-mark-${tone}`} aria-hidden="true">
      {letter}
    </span>
  );
}
