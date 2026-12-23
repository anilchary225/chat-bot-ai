/**
 * Diffused, face-free AuraOrb with continuously mixing warm pastel-to-brand colors.
 * When `thinking` is true, an animated multi-color rim illuminates its border.
 */
export default function AuraOrb({ size = 24, thinking = false, className = "" }) {
  return (
    <span
      className={`aura-orb${thinking ? " is-thinking" : ""} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="aura-orb-core" />
      {thinking && <span className="aura-orb-ring" />}
    </span>
  );
}
