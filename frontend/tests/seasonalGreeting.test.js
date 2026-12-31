import test from "node:test";
import assert from "node:assert/strict";
import { isChristmasGreetingDay, isYearEndSnowDay, isNewYearCelebrationDay } from "../src/utils/seasonalGreeting.js";

test("Christmas greeting is visible only on local December 25, 2026", () => {
  assert.equal(isChristmasGreetingDay(new Date(2026, 11, 24, 23, 59)), false);
  assert.equal(isChristmasGreetingDay(new Date(2026, 11, 25, 0)), true);
  assert.equal(isChristmasGreetingDay(new Date(2026, 11, 25, 23, 59)), true);
  assert.equal(isChristmasGreetingDay(new Date(2026, 11, 26, 0)), false);
  assert.equal(isChristmasGreetingDay(new Date(2027, 11, 25)), false);
});

test("snow ends before December 31 and remains off in January", () => {
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 24, 23, 59)), false);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 25)), true);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 26)), true);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 30, 23, 59)), true);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 31, 0)), false);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 31, 23, 59)), false);
  assert.equal(isYearEndSnowDay(new Date(2027, 0, 1)), false);
});

test("New Year celebration is exclusively December 31 and January 1 in local time", () => {
  assert.equal(isNewYearCelebrationDay(new Date(2026, 11, 30, 23, 59)), false);
  assert.equal(isNewYearCelebrationDay(new Date(2026, 11, 31, 0)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2026, 11, 31, 23, 59)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2027, 0, 1, 0)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2027, 0, 1, 23, 59)), true);
  assert.equal(isNewYearCelebrationDay(new Date(2027, 0, 2, 0)), false);
  assert.equal(isNewYearCelebrationDay(new Date(2028, 0, 1)), false);
  assert.equal(isYearEndSnowDay(new Date(2026, 11, 31)), false);
});
