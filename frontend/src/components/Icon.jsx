// Lucide line icons at the brand spec: 18px, 2px stroke, round caps, currentColor.
export default function Icon({ as: Glyph, size = 18, className = 'fd-icon', ...rest }) {
  return <Glyph className={className} size={size} strokeWidth={2} aria-hidden="true" focusable="false" {...rest} />;
}
