import { MAX_RESEARCH_BUDGET_USD, MAX_RESEARCH_TURNS } from "@shared/researcherContract";
// One predicate per launch-limit rule: the render-time hints and the click-time validate() share them.
export const budgetInRange = (n: number) => Number.isFinite(n) && n >= 0.01 && n <= MAX_RESEARCH_BUDGET_USD && Number(n.toFixed(2)) === n;
export const turnsInRange = (n: number) => Number.isInteger(n) && n > 0 && n <= MAX_RESEARCH_TURNS;
export const minutesInRange = (n: number) => Number.isInteger(n) && n >= 1 && n <= 240;
export const targetInRange = (n: number) => Number.isInteger(n) && n > 0 && n <= 1000;
