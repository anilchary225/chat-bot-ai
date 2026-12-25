// This is the one-day 2026 Christmas greeting, not a recurring holiday theme.
export function isChristmasGreetingDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() === 25;
}

// Keep the snow through New Year's Eve, then turn it off automatically.
export function isYearEndSnowDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() >= 25;
}

export const CHRISTMAS_GREETING_TEXT = "Merry Christmas from Zenoxi! Wishing you joy and a bright future.";

export function playChristmasGreeting(browser = window) {
  if (!isChristmasGreetingDay() || !browser.speechSynthesis || typeof browser.SpeechSynthesisUtterance !== "function") return false;
  if (browser.speechSynthesis.speaking) return true;
  try {
    const utterance = new browser.SpeechSynthesisUtterance(CHRISTMAS_GREETING_TEXT);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    browser.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
