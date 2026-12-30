(function () {
  "use strict";

  var calc = window.ClearMoneyCalculators;
  var config = window.CLEAR_MONEY_CONFIG || {
    affiliate: { enabled: false, slots: {} },
    analytics: { provider: "none", siteId: "" }
  };

  var VALID_TOOLS = ["hysa", "delay", "save", "raise"];
  var activeTool = "hysa";

  var currencyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });

  function formatUsd(amount) {
    var safe = Number.isFinite(amount) ? amount : 0;
    return currencyFormatter.format(safe);
  }

  function formatSignedUsd(amount) {
    var safe = Number.isFinite(amount) ? amount : 0;
    if (safe < 0) {
      return "-" + formatUsd(Math.abs(safe));
    }
    return formatUsd(safe);
  }

  function clampPct(value) {
    if (!Number.isFinite(value) || value <= 0) {
      return 0;
    }
    if (value > 100) {
      return 100;
    }
    return value;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function readInput(id) {
    var el = byId(id);
    if (!el || el.value === "") {
      return 0;
    }
    var val = parseFloat(el.value);
    return Number.isFinite(val) ? Math.max(0, val) : 0;
  }

  function trackToolEvent(eventName, payload) {
    var analytics = config.analytics || { provider: "none", siteId: "" };
    if (!analytics.provider || analytics.provider === "none") {
      return;
    }
    if (typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
      window.dispatchEvent(
        new CustomEvent("clearmoney:event", {
          detail: {
            provider: analytics.provider,
            siteId: analytics.siteId,
            eventName: eventName,
            payload: payload || {}
          }
        })
      );
    }
  }

  function renderHysa() {
    var yearsEl = byId("hysa-years");
    var yearsVal = yearsEl ? parseInt(yearsEl.value, 10) : 5;
    var res = calc.calculateHysaGap({
      balance: readInput("hysa-balance"),
      regularApy: readInput("hysa-regular-apy"),
      highApy: readInput("hysa-high-apy"),
      years: Number.isFinite(yearsVal) ? yearsVal : 5
    });

    var yearUnit = res.years === 1 ? "year" : "years";
    byId("hysa-years-out").textContent = res.years + " " + yearUnit;
    byId("hysa-gap-1y").textContent = formatSignedUsd(res.gap1y);
    byId("hysa-sub-1y").textContent = "Regular " + formatUsd(res.regular1y) + " vs HYSA " + formatUsd(res.high1y);

    byId("hysa-gap-ny-label").textContent = res.years + "-Year Interest Gap";
    byId("hysa-gap-ny").textContent = formatSignedUsd(res.gapNy);
    byId("hysa-sub-ny").textContent = "Regular " + formatUsd(res.regularNy) + " vs HYSA " + formatUsd(res.highNy);

    byId("hysa-chart-title").textContent = res.years + "-Year Interest Earned Comparison";
    byId("hysa-bar-reg-val").textContent = formatUsd(res.regularNy);
    byId("hysa-bar-high-val").textContent = formatUsd(res.highNy);

    var maxVal = Math.max(res.regularNy, res.highNy, 1);
    var regPct = res.regularNy > 0 ? Math.max(2, (res.regularNy / maxVal) * 100) : 0;
    var highPct = res.highNy > 0 ? Math.max(2, (res.highNy / maxVal) * 100) : 0;
    byId("hysa-bar-reg").style.width = clampPct(regPct) + "%";
    byId("hysa-bar-high").style.width = clampPct(highPct) + "%";

    if (res.gapNy >= 0) {
      byId("hysa-insight").textContent =
        "Switching " + formatUsd(res.balance) + " from " + res.regularApy.toFixed(1) + "% to " +
        res.highApy.toFixed(1) + "% APY earns " + formatUsd(res.gapNy) + " more in interest over " +
        res.years + " " + yearUnit + ".";
    } else {
      byId("hysa-insight").textContent =
        "Your regular bank APY (" + res.regularApy.toFixed(1) + "%) currently beats the compared HYSA rate (" +
        res.highApy.toFixed(1) + "%).";
    }
  }

  function renderDelay() {
    var res = calc.calculateCostOfWaiting({
      monthly: readInput("delay-monthly"),
      startAge: readInput("delay-start-age"),
      delayYears: readInput("delay-years"),
      targetAge: readInput("delay-target-age"),
      annualReturn: readInput("delay-return")
    });

    byId("delay-start-label").textContent = "Start at Age " + res.startAge;
    byId("delay-start-balance").textContent = formatUsd(res.startBalance);
    byId("delay-start-sub").textContent = res.startYears + (res.startYears === 1 ? " year invested" : " years invested");

    byId("delay-wait-label").textContent = "Wait Until Age " + res.compareAge;
    byId("delay-wait-balance").textContent = formatUsd(res.waitBalance);
    byId("delay-wait-sub").textContent = res.waitYears + (res.waitYears === 1 ? " year invested" : " years invested");

    byId("delay-cost").textContent = formatUsd(res.costOfWaiting);
    byId("delay-cost-sub").textContent = res.delayYears + "-year delay penalty";

    byId("delay-bar-start-label").textContent = "Start Now (Age " + res.startAge + ")";
    byId("delay-bar-start-val").textContent = formatUsd(res.startBalance);
    byId("delay-cap-start").textContent =
      "Principal " + formatUsd(res.startPrincipal) + " + Growth " + formatUsd(res.startGrowth);

    byId("delay-bar-wait-label").textContent = "Wait " + res.delayYears + " Years (Age " + res.compareAge + ")";
    byId("delay-bar-wait-val").textContent = formatUsd(res.waitBalance);
    byId("delay-cap-wait").textContent =
      "Principal " + formatUsd(res.waitPrincipal) + " + Growth " + formatUsd(res.waitGrowth);

    var maxBal = Math.max(res.startBalance, res.waitBalance, 1);
    byId("delay-seg-start-principal").style.width = clampPct((res.startPrincipal / maxBal) * 100) + "%";
    byId("delay-seg-start-growth").style.width = clampPct((res.startGrowth / maxBal) * 100) + "%";
    byId("delay-seg-wait-principal").style.width = clampPct((res.waitPrincipal / maxBal) * 100) + "%";
    byId("delay-seg-wait-growth").style.width = clampPct((res.waitGrowth / maxBal) * 100) + "%";

    if (res.startYears === 0) {
      byId("delay-insight").textContent = "Set a Target Age higher than your Start Age to measure compound growth.";
    } else if (res.waitYears === 0) {
      byId("delay-insight").textContent = "Waiting " + res.delayYears + " years leaves 0 years before age " + res.targetAge + ".";
    } else if (res.extraMonthlyNeeded > 0) {
      byId("delay-insight").textContent =
        "Extra Cash Needed Later: waiting " + res.delayYears + " years means investing " +
        formatUsd(res.requiredMonthlyIfDelayed) + "/mo (+" + formatUsd(res.extraMonthlyNeeded) + "/mo extra) just to catch up.";
    } else {
      byId("delay-insight").textContent = "Starting immediately captures every year of compounding with no catch-up needed.";
    }
  }

  function renderSave() {
    var res = calc.calculatePayYourselfFirst({
      takeHome: readInput("save-income"),
      saveRate: readInput("save-rate"),
      hysaApy: readInput("save-apy")
    });

    byId("save-rate-out").textContent = res.saveRate + "%";
    byId("save-monthly").textContent = formatUsd(res.monthlySave) + "/mo";
    byId("save-rate-sub").textContent = res.saveRate + "% of take-home pay";
    byId("save-1y").textContent = formatUsd(res.oneYearPrincipal);
    byId("save-remaining").textContent = formatUsd(res.remainingBudget) + "/mo";

    byId("save-bar-prin-val").textContent = formatUsd(res.fiveYearPrincipal);
    byId("save-bar-hysa-label").textContent = "5-Year in HYSA (" + res.hysaApy.toFixed(1) + "% APY)";
    byId("save-bar-hysa-val").textContent = formatUsd(res.fiveYearHysa);

    var maxVal = Math.max(res.fiveYearPrincipal, res.fiveYearHysa, 1);
    byId("save-bar-prin").style.width = clampPct((res.fiveYearPrincipal / maxVal) * 100) + "%";
    byId("save-bar-hysa").style.width = clampPct((res.fiveYearHysa / maxVal) * 100) + "%";

    byId("save-insight").textContent =
      "Automating " + formatUsd(res.monthlySave) + "/mo builds " + formatUsd(res.fiveYearPrincipal) +
      " in 5 years — or " + formatUsd(res.fiveYearHysa) + " (+" + formatUsd(res.fiveYearInterest) +
      " extra interest) in a " + res.hysaApy.toFixed(1) + "% HYSA.";
  }

  function renderRaise() {
    var res = calc.calculateRaiseRule({
      monthlyRaise: readInput("raise-amount"),
      investShare: readInput("raise-share"),
      annualReturn: readInput("raise-return"),
      years: readInput("raise-years") || 1
    });

    var yearUnit = res.years === 1 ? "year" : "years";
    byId("raise-share-out").textContent = res.investShare + "%";
    byId("raise-enjoy").textContent = formatUsd(res.monthlyEnjoy) + "/mo";
    byId("raise-enjoy-sub").textContent = res.enjoyShare + "% guilt-free upgrade";
    byId("raise-invest").textContent = formatUsd(res.monthlyInvest) + "/mo";
    byId("raise-invest-sub").textContent = res.investShare + "% invested automatically";

    byId("raise-wealth-label").textContent = res.years + "-Year Projected Wealth";
    byId("raise-wealth").textContent = formatUsd(res.projectedWealth);
    byId("raise-wealth-sub").textContent = "At " + res.annualReturn.toFixed(1) + "% annual return";

    byId("raise-chart-title").textContent = res.years + "-Year Wealth Breakdown";
    byId("raise-bar-total").textContent = formatUsd(res.projectedWealth);
    byId("raise-cap-breakdown").textContent =
      "Principal " + formatUsd(res.totalPrincipal) + " + Investment Growth " + formatUsd(res.totalGrowth);
    byId("raise-leg-prin").textContent = formatUsd(res.totalPrincipal);
    byId("raise-leg-growth").textContent = formatUsd(res.totalGrowth);

    var total = Math.max(res.projectedWealth, 1);
    var prinPct = res.projectedWealth > 0 ? clampPct((res.totalPrincipal / total) * 100) : 0;
    var growthPct = res.projectedWealth > 0 ? clampPct((res.totalGrowth / total) * 100) : 0;
    byId("raise-seg-principal").style.width = prinPct + "%";
    byId("raise-seg-growth").style.width = growthPct + "%";

    byId("raise-insight").textContent =
      "Investing " + formatUsd(res.monthlyInvest) + "/mo from your raise adds " + formatUsd(res.totalPrincipal) +
      " in contributions plus " + formatUsd(res.totalGrowth) + " in growth over " + res.years + " " + yearUnit + ".";
  }

  function renderAffiliateSlots() {
    var affiliate = config.affiliate || { enabled: false, slots: {} };
    VALID_TOOLS.forEach(function (toolId) {
      var container = byId("affiliate-slot-" + toolId);
      if (!container) {
        return;
      }
      container.innerHTML = "";

      if (!affiliate.enabled) {
        container.hidden = true;
        return;
      }

      var slot = affiliate.slots && affiliate.slots[toolId];
      if (!slot || !slot.title || !slot.url) {
        container.hidden = true;
        return;
      }

      var header = document.createElement("div");
      header.className = "affiliate-header";

      var textWrap = document.createElement("div");
      var titleEl = document.createElement("h3");
      titleEl.className = "affiliate-title";
      titleEl.textContent = slot.title;
      textWrap.appendChild(titleEl);

      if (slot.description) {
        var descEl = document.createElement("p");
        descEl.className = "affiliate-desc";
        descEl.textContent = slot.description;
        textWrap.appendChild(descEl);
      }

      var linkEl = document.createElement("a");
      linkEl.className = "affiliate-cta";
      linkEl.href = slot.url;
      linkEl.target = "_blank";
      linkEl.rel = "sponsored noopener noreferrer";
      linkEl.textContent = slot.ctaLabel || "Learn More";
      linkEl.addEventListener("click", function () {
        trackToolEvent("affiliate_click", { tool: toolId });
      });

      header.appendChild(textWrap);
      header.appendChild(linkEl);
      container.appendChild(header);

      if (slot.disclosureText) {
        var discEl = document.createElement("p");
        discEl.className = "affiliate-disclosure";
        discEl.textContent = slot.disclosureText;
        container.appendChild(discEl);
      }

      container.hidden = false;
    });
  }

  function setActiveTool(toolId, updateHistory) {
    var target = VALID_TOOLS.indexOf(toolId) !== -1 ? toolId : "hysa";
    activeTool = target;

    VALID_TOOLS.forEach(function (id) {
      var btn = byId("tab-btn-" + id);
      var panel = byId("panel-" + id);
      var isSelected = id === target;

      if (btn) {
        btn.classList.toggle("is-active", isSelected);
        btn.setAttribute("aria-selected", isSelected ? "true" : "false");
      }
      if (panel) {
        panel.hidden = !isSelected;
        panel.classList.toggle("is-active", isSelected);
      }
    });

    if (updateHistory && window.history && typeof window.history.replaceState === "function") {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("tool", target);
        window.history.replaceState(null, "", url.toString());
      } catch (err) {
        // Ignore URL update errors on restricted protocols.
      }
    }

    trackToolEvent("tab_view", { tool: target });
  }

  function getInitialToolFromQuery() {
    try {
      var params = new URLSearchParams(window.location.search);
      var tool = (params.get("tool") || "").toLowerCase();
      return VALID_TOOLS.indexOf(tool) !== -1 ? tool : "hysa";
    } catch (err) {
      return "hysa";
    }
  }

  function setupCopyLink() {
    var btn = byId("copy-link-btn");
    if (!btn) {
      return;
    }
    var resetTimer = null;

    function showCopied() {
      btn.textContent = "Link Copied!";
      btn.classList.add("is-copied");
      if (resetTimer) {
        clearTimeout(resetTimer);
      }
      resetTimer = setTimeout(function () {
        btn.textContent = "Copy Link";
        btn.classList.remove("is-copied");
      }, 2000);
    }

    btn.addEventListener("click", function () {
      var shareUrl = window.location.href;
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("tool", activeTool);
        shareUrl = url.toString();
      } catch (err) {
        // Keep current href as fallback.
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(shareUrl).then(showCopied).catch(function () {
          fallbackCopy(shareUrl);
          showCopied();
        });
      } else {
        fallbackCopy(shareUrl);
        showCopied();
      }

      trackToolEvent("copy_link", { tool: activeTool });
    });
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (err) {
      // Ignore copy failure in restricted environments.
    }
    document.body.removeChild(area);
  }

  function bindInputs() {
    ["hysa-balance", "hysa-regular-apy", "hysa-high-apy", "hysa-years"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.addEventListener("input", renderHysa);
      }
    });

    ["delay-monthly", "delay-start-age", "delay-years", "delay-target-age", "delay-return"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.addEventListener("input", renderDelay);
      }
    });

    ["save-income", "save-rate", "save-apy"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.addEventListener("input", renderSave);
      }
    });

    ["raise-amount", "raise-share", "raise-return", "raise-years"].forEach(function (id) {
      var el = byId(id);
      if (el) {
        el.addEventListener("input", renderRaise);
      }
    });

    VALID_TOOLS.forEach(function (toolId) {
      var btn = byId("tab-btn-" + toolId);
      if (btn) {
        btn.addEventListener("click", function () {
          setActiveTool(toolId, true);
        });
      }
    });
  }

  function init() {
    if (!calc) {
      return;
    }
    bindInputs();
    setupCopyLink();
    renderHysa();
    renderDelay();
    renderSave();
    renderRaise();
    renderAffiliateSlots();
    setActiveTool(getInitialToolFromQuery(), false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
