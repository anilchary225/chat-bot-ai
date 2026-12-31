// This is the one-day 2026 Christmas greeting, not a recurring holiday theme.
export function isChristmasGreetingDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() === 25;
}

// End the 2026 Christmas snowfall on December 31, before New Year celebrations.
export function isYearEndSnowDay(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() >= 25 && date.getDate() <= 30;
}

// New Year’s Eve and New Year’s Day only; local visitor time, no recurring theme.
export function isNewYearCelebrationDay(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  return (year === 2026 && month === 11 && day === 31) ||
    (year === 2027 && month === 0 && day === 1);
}
