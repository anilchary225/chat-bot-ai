// This is the one-day 2026 Christmas greeting, not a recurring holiday theme.
export function isChristmasGreetingDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() === 25;
}

// Keep the snow through New Year's Eve, then turn it off automatically.
export function isYearEndSnowDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() >= 25;
}
