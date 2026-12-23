export const resumeTemplates = [
  ["classic", "Classic Monochrome"],
  ["faang", "FAANG / MAANG"],
  ["witch", "WITCH / MNC"],
  ["professional", "Professional"],
  ["modern", "Modern Teal"],
  ["compact", "Compact Tech"],
  ["executive", "Executive"],
  ["minimal", "Minimal Green"],
  ["classic-clean", "Classic"],
  ["modern-blue", "Modern"],
  ["minimal-slate", "Minimal"],
];

export function preferredTemplate() {
  const selection = new URLSearchParams(window.location.search).get("template");
  return resumeTemplates.find(([id]) => id === selection)?.[0] || "classic";
}
