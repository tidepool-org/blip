// Builds mutually exclusive query params for CGM categories.

// Rules are registered in priority order. Each rule's query params include negations
// of all higher-priority rules, so patients match at most one category.

export default class CGMExclusionQuery {
  constructor() {
    this.rules = {};
    this.queryParams = {};
  }

  getComplementaryOperator(operator) {
    switch (true) {
      case operator === '>=': return  '<';
      case operator === '<=': return  '>';
      case operator === '>':  return '<=';
      case operator === '<':  return '>=';
    }
  }

  // Each rule is adjusted for the half-percent rounding cutoff e.g. if querying
  // for X >= 4%, we need to include patients that have X >= 3.5%, since anything
  // above 3.5% gets rounded to 4% in the view
  getAdjustedThreshold(value, operator) {
    const rounded = Math.round(value * 100) / 100; // round to 2 decimal places

    if (operator === '>=' || operator === '<') {
      return Math.round((rounded - 0.005) * 1000) / 1000;
    } else if (operator === '<=' || operator === '>') {
      return Math.round((rounded + 0.005) * 1000) / 1000;
    }
  }

  // The query compares raw values, but the view rounds them half to even, i.e. .5 rounds
  // to the nearest even number (4.5% -> 4%, 3.5% -> 4%). So a value exactly on the cutoff
  // only matches if it rounds into the category: X >= 4% queries X >= 3.5%, X >= 5% queries X > 4.5%
  getHalfEvenOperator(value, operator) {
    const percent = Math.round(value * 100);
    const isEven = percent % 2 === 0;
    if (isEven) return operator;

    switch (true) {
      case operator === '>=': return '>';
      case operator === '<=': return '<';
      case operator === '>':  return '>=';
      case operator === '<':  return '<=';
    }
  }

  isDeltaParam(param) {
    return param.endsWith('Delta');
  }

  // Pass `adjustForRounding: false` when the view doesn't round values across the cutoff,
  // so the query compares the raw value as given, e.g. X >= 1% queries X >= 1%
  addRule(name, param, operator, value, opts = {}) {
    const { adjustForRounding = true } = opts;

    const threshold = adjustForRounding ? this.getAdjustedThreshold(value, operator) : value;
    const adjustedOperator = adjustForRounding ? this.getHalfEvenOperator(value, operator) : operator;

    const queryParamsForRule = {};

    // For every existing rule, we need to negate the corresponding query
    for (const rule of Object.values(this.rules)) {
      const compOperator = this.getComplementaryOperator(rule.operator);
      queryParamsForRule[rule.param] = `${compOperator}${String(rule.threshold)}`;
    }

    // Negated delta filters must also match patients whose delta is null (e.g. newer
    // patients with no previous period), or they'd be dropped from every later category.
    // We leave out THIS rule's own param, since its query replaces any negation of it.
    const negatedDeltaParams = Object
      .keys(queryParamsForRule)
      .filter(negatedParam => negatedParam !== param && this.isDeltaParam(negatedParam));

    // Add the new query after existing queries have been negated
    queryParamsForRule[param] = `${adjustedOperator}${String(threshold)}`;

    if (negatedDeltaParams.length > 0) queryParamsForRule.includeNullDeltas = negatedDeltaParams.join(',');

    // Store the new query params for retrieval by getQueryParams()
    this.rules[name] = { param, operator: adjustedOperator, threshold };
    this.queryParams[name] = queryParamsForRule;

    return this;
  }

  getQueryParams(name) {
    return this.queryParams[name] || {};
  }

  getRule(name) {
    return this.rules[name] || {};
  }
};
