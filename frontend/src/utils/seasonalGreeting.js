// This is the one-day 2026 Christmas greeting, not a recurring holiday theme.
export function isChristmasGreetingDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() === 25;
}

// End the 2026 Christmas snowfall on December 31, before New Year celebrations.
export function isYearEndSnowDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() >= 25 && date.getDate() <= 30;
}
