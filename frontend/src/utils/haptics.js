let iosSwitchInput = null;
let iosSwitchLabel = null;

function ensureIosSwitch() {
  if (typeof document === "undefined") return null;
  if (iosSwitchLabel && document.body.contains(iosSwitchLabel)) return iosSwitchLabel;

  const id = "zenoxi-ios-haptic-switch";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.id = id;
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  input.style.cssText =
    "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";

  const label = document.createElement("label");
  label.htmlFor = id;
  label.setAttribute("aria-hidden", "true");
  label.style.cssText =
    "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";

  document.body.appendChild(input);
  document.body.appendChild(label);

  iosSwitchInput = input;
  iosSwitchLabel = label;
  return label;
}

/**
 * Triggers native haptic feedback on both Android (`navigator.vibrate`)
 * and iOS 17.4+/18+ Safari (`<input type="checkbox" switch />` Taptic Engine).
 */
export function triggerHaptic(pattern = 14) {
  if (typeof window === "undefined") return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
      return;
    }
    // iOS 17.4+/18+ Safari Taptic Engine fallback via native switch toggle
    const label = ensureIosSwitch();
    label?.click();
  } catch { /* haptics unsupported */ }
}
