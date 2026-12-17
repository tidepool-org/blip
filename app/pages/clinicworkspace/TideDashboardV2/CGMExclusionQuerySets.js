import CGMExclusionQuery from './CGMExclusionQuery';
import { CATEGORY } from './tideDashboardSlice';

const { VERY_LOW, ANY_LOW, DROP_IN_TIR, ANY_HIGH, VERY_HIGH, LOW_CGM_WEAR, TARGET } = CATEGORY;

// Each rule matches a category and automatically negates all preceding
// rules, ensuring patients appear in at most one category.

// Base Set
export const defaultQuerySet = new CGMExclusionQuery()
  .addRule(VERY_LOW, 'cgm.timeInVeryLowPercent', '>=', 0.01)         // queries >0.005
  .addRule(ANY_LOW, 'cgm.timeInAnyLowPercent', '>=', 0.04)           // queries >=0.035
  .addRule(DROP_IN_TIR, 'cgm.timeInTargetPercentDelta', '<=', -0.15) // queries <-0.145
  .addRule(ANY_HIGH, 'cgm.timeInAnyHighPercent', '>=', 0.25)         // queries >0.245
  .addRule(VERY_HIGH, 'cgm.timeInVeryHighPercent', '>=', 0.05)       // queries >0.045
  .addRule(LOW_CGM_WEAR, 'cgm.timeCGMUsePercent', '<', 0.70)         // queries <0.695
  .addRule(TARGET, 'cgm.timeCGMUsePercent', '>=', 0.70);             // queries >=0.695 and overwrites previous

// 24h Summary Set: When summaryPeriod is 1d, Low CGM Wear Time has first priority
export const summaryPeriod1DayQuerySet = new CGMExclusionQuery()
  .addRule(LOW_CGM_WEAR, 'cgm.timeCGMUsePercent', '<', 0.70)         // queries <0.695
  .addRule(VERY_LOW, 'cgm.timeInVeryLowPercent', '>=', 0.01)         // queries >0.005
  .addRule(ANY_LOW, 'cgm.timeInAnyLowPercent', '>=', 0.04)           // queries >=0.035
  .addRule(DROP_IN_TIR, 'cgm.timeInTargetPercentDelta', '<=', -0.15) // queries <-0.145
  .addRule(ANY_HIGH, 'cgm.timeInAnyHighPercent', '>=', 0.25)         // queries >0.245
  .addRule(VERY_HIGH, 'cgm.timeInVeryHighPercent', '>=', 0.05)       // queries >0.045
  .addRule(TARGET, 'cgm.timeCGMUsePercent', '>=', 0.70);             // queries >=0.695 and overwrites previous

