(function () {
  "use strict";
  if (window.__noysAdAnalyticsReady) return;
  window.__noysAdAnalyticsReady = true;

  function privacyDisabled() {
    try {
      return navigator.doNotTrack === "1" || window.doNotTrack === "1" ||
        navigator.globalPrivacyControl === true;
    } catch (_) { return false; }
  }
  if (privacyDisabled()) return;

  function bindImpressions(root) {
    var scope = root || document;
    var slots = scope.querySelectorAll
      ? scope.querySelectorAll(".noys-ad-slot[data-campaign-id][data-ad-slot]")
      : [];
    if (!("IntersectionObserver" in window)) return;

    slots.forEach(function (slot) {
      if (slot.dataset.noysImpressionBound === "1") return;
      slot.dataset.noysImpressionBound = "1";
      var timer = null;
      var sent = false;
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (sent) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            if (timer) return;
            timer = window.setTimeout(function () {
              if (sent || !window.NOYS_ANALYTICS) return;
              sent = true;
              slot.dataset.noysImpressionSent = "1";
              window.NOYS_ANALYTICS.track("ad_impression", {
                campaign_id: slot.dataset.campaignId,
                placement: slot.dataset.adSlot
              });
              observer.disconnect();
            }, 1000);
          } else if (timer) {
            window.clearTimeout(timer);
            timer = null;
          }
        });
      }, { threshold: [0, 0.5] });
      observer.observe(slot);
    });
  }

  document.addEventListener("click", function (event) {
    var link = event.target && event.target.closest
      ? event.target.closest(".noys-ad-slot[data-campaign-id] .noys-ad-link")
      : null;
    if (!link || !window.NOYS_ANALYTICS) return;
    var slot = link.closest(".noys-ad-slot");
    if (!slot) return;
    window.NOYS_ANALYTICS.track("ad_click", {
      campaign_id: slot.dataset.campaignId,
      placement: slot.dataset.adSlot
    });
  }, true);

  bindImpressions(document);
  window.addEventListener("noys:pageview", function () { bindImpressions(document); });
})();
