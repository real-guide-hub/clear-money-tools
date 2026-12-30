(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ClearMoneyCalculators = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function sanitizeNumber(value, fallback, min, max) {
    var num = typeof value === "number" ? value : parseFloat(value);
    if (!Number.isFinite(num)) {
      num = fallback;
    }
    if (typeof min === "number" && num < min) {
      num = min;
    }
    if (typeof max === "number" && num > max) {
      num = max;
    }
    return num;
  }

  function futureValueMonthly(monthlyContribution, annualReturnPct, years) {
    var pmt = sanitizeNumber(monthlyContribution, 0, 0, 1e9);
    var rate = sanitizeNumber(annualReturnPct, 0, 0, 100);
    var yrs = sanitizeNumber(years, 0, 0, 100);
    var months = Math.round(yrs * 12);

    if (months <= 0 || pmt <= 0) {
      return 0;
    }

    var monthlyRate = rate / 100 / 12;
    if (monthlyRate === 0) {
      return pmt * months;
    }

    var fv = pmt * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
    return Number.isFinite(fv) ? fv : 0;
  }

  function calculateHysaGap(input) {
    var data = input || {};
    var balance = sanitizeNumber(data.balance, 0, 0, 1e9);
    var regularApy = sanitizeNumber(data.regularApy, 0, 0, 100);
    var highApy = sanitizeNumber(data.highApy, 0, 0, 100);
    var years = Math.round(sanitizeNumber(data.years, 1, 1, 50));

    var regular1yRaw = balance * (Math.pow(1 + regularApy / 100, 1) - 1);
    var high1yRaw = balance * (Math.pow(1 + highApy / 100, 1) - 1);

    var regularNyRaw = balance * (Math.pow(1 + regularApy / 100, years) - 1);
    var highNyRaw = balance * (Math.pow(1 + highApy / 100, years) - 1);

    var regular1y = Math.round(regular1yRaw);
    var high1y = Math.round(high1yRaw);
    var gap1y = Math.round(high1yRaw - regular1yRaw);

    var regularNy = Math.round(regularNyRaw);
    var highNy = Math.round(highNyRaw);
    var gapNy = Math.round(highNyRaw - regularNyRaw);

    return {
      balance: balance,
      regularApy: regularApy,
      highApy: highApy,
      years: years,
      regular1y: regular1y,
      high1y: high1y,
      gap1y: gap1y,
      regularNy: regularNy,
      highNy: highNy,
      gapNy: gapNy
    };
  }

  function calculateCostOfWaiting(input) {
    var data = input || {};
    var monthly = sanitizeNumber(data.monthly, 0, 0, 1e8);
    var startAge = Math.round(sanitizeNumber(data.startAge, 25, 0, 100));
    var delayYears = Math.round(sanitizeNumber(data.delayYears, 0, 0, 80));
    var targetAge = Math.round(sanitizeNumber(data.targetAge, 65, 0, 120));
    var annualReturn = sanitizeNumber(data.annualReturn, 0, 0, 100);

    var compareAge = startAge + delayYears;
    var startYears = Math.max(0, targetAge - startAge);
    var waitYears = Math.max(0, targetAge - compareAge);

    var startBalanceRaw = futureValueMonthly(monthly, annualReturn, startYears);
    var waitBalanceRaw = futureValueMonthly(monthly, annualReturn, waitYears);
    var costRaw = Math.max(0, startBalanceRaw - waitBalanceRaw);

    var startPrincipal = Math.round(monthly * startYears * 12);
    var waitPrincipal = Math.round(monthly * waitYears * 12);

    var startBalance = Math.round(startBalanceRaw);
    var waitBalance = Math.round(waitBalanceRaw);
    var costOfWaiting = Math.round(costRaw);

    var startGrowth = Math.max(0, startBalance - startPrincipal);
    var waitGrowth = Math.max(0, waitBalance - waitPrincipal);

    var requiredMonthlyIfDelayed = 0;
    if (waitYears > 0 && startBalanceRaw > 0) {
      var waitMonths = waitYears * 12;
      var m = annualReturn / 100 / 12;
      if (m > 0) {
        var factor = (Math.pow(1 + m, waitMonths) - 1) / m;
        requiredMonthlyIfDelayed = factor > 0 ? startBalanceRaw / factor : 0;
      } else {
        requiredMonthlyIfDelayed = startBalanceRaw / waitMonths;
      }
    }

    var extraMonthlyNeeded = Math.max(0, Math.round(requiredMonthlyIfDelayed - monthly));

    return {
      monthly: monthly,
      startAge: startAge,
      delayYears: delayYears,
      compareAge: compareAge,
      targetAge: targetAge,
      annualReturn: annualReturn,
      startYears: startYears,
      waitYears: waitYears,
      startBalance: startBalance,
      waitBalance: waitBalance,
      costOfWaiting: costOfWaiting,
      startPrincipal: startPrincipal,
      startGrowth: startGrowth,
      waitPrincipal: waitPrincipal,
      waitGrowth: waitGrowth,
      requiredMonthlyIfDelayed: Math.round(requiredMonthlyIfDelayed),
      extraMonthlyNeeded: extraMonthlyNeeded
    };
  }

  function calculatePayYourselfFirst(input) {
    var data = input || {};
    var takeHome = sanitizeNumber(data.takeHome, 0, 0, 1e9);
    var saveRate = sanitizeNumber(data.saveRate, 0, 0, 100);
    var hysaApy = sanitizeNumber(data.hysaApy, 0, 0, 100);

    var monthlySaveRaw = takeHome * (saveRate / 100);
    var remainingRaw = Math.max(0, takeHome - monthlySaveRaw);
    var oneYearPrincipalRaw = monthlySaveRaw * 12;
    var fiveYearPrincipalRaw = monthlySaveRaw * 60;
    var fiveYearHysaRaw = futureValueMonthly(monthlySaveRaw, hysaApy, 5);

    var monthlySave = Math.round(monthlySaveRaw);
    var remainingBudget = Math.round(remainingRaw);
    var oneYearPrincipal = Math.round(oneYearPrincipalRaw);
    var fiveYearPrincipal = Math.round(fiveYearPrincipalRaw);
    var fiveYearHysa = Math.round(fiveYearHysaRaw);
    var fiveYearInterest = Math.max(0, fiveYearHysa - fiveYearPrincipal);

    return {
      takeHome: takeHome,
      saveRate: saveRate,
      hysaApy: hysaApy,
      monthlySave: monthlySave,
      remainingBudget: remainingBudget,
      oneYearPrincipal: oneYearPrincipal,
      fiveYearPrincipal: fiveYearPrincipal,
      fiveYearHysa: fiveYearHysa,
      fiveYearInterest: fiveYearInterest
    };
  }

  function calculateRaiseRule(input) {
    var data = input || {};
    var monthlyRaise = sanitizeNumber(data.monthlyRaise, 0, 0, 1e8);
    var investShare = sanitizeNumber(data.investShare, 50, 0, 100);
    var annualReturn = sanitizeNumber(data.annualReturn, 0, 0, 100);
    var years = Math.round(sanitizeNumber(data.years, 10, 1, 80));

    var monthlyInvestRaw = monthlyRaise * (investShare / 100);
    var monthlyEnjoyRaw = Math.max(0, monthlyRaise - monthlyInvestRaw);
    var projectedWealthRaw = futureValueMonthly(monthlyInvestRaw, annualReturn, years);
    var totalPrincipalRaw = monthlyInvestRaw * years * 12;

    var monthlyInvest = Math.round(monthlyInvestRaw);
    var monthlyEnjoy = Math.round(monthlyEnjoyRaw);
    var projectedWealth = Math.round(projectedWealthRaw);
    var totalPrincipal = Math.round(totalPrincipalRaw);
    var totalGrowth = Math.max(0, projectedWealth - totalPrincipal);

    return {
      monthlyRaise: monthlyRaise,
      investShare: investShare,
      enjoyShare: Math.max(0, 100 - investShare),
      annualReturn: annualReturn,
      years: years,
      monthlyEnjoy: monthlyEnjoy,
      monthlyInvest: monthlyInvest,
      projectedWealth: projectedWealth,
      totalPrincipal: totalPrincipal,
      totalGrowth: totalGrowth
    };
  }

  return {
    sanitizeNumber: sanitizeNumber,
    futureValueMonthly: futureValueMonthly,
    calculateHysaGap: calculateHysaGap,
    calculateCostOfWaiting: calculateCostOfWaiting,
    calculatePayYourselfFirst: calculatePayYourselfFirst,
    calculateRaiseRule: calculateRaiseRule
  };
});
