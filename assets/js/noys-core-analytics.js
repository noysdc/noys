(function () {
  "use strict";

  if (window.__noysCoreAnalyticsReady) return;
  window.__noysCoreAnalyticsReady = true;

  try {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1" ||
        navigator.globalPrivacyControl === true) {
      console.info("[NOYS Core] Analytics disabled by browser privacy preference.");
      return;
    }
  } catch (_) {}

  var endpoint = "https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/analytics/page-view";
  var eventEndpoint = "https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/analytics/event";

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  function storedId(storage, key, ttl) {
    try {
      var now = Date.now();
      var saved = JSON.parse(storage.getItem(key) || "null");
      if (saved && saved.id && saved.expires > now) return saved.id;
      var id = makeId();
      storage.setItem(key, JSON.stringify({ id: id, expires: now + ttl }));
      return id;
    } catch (_) {
      return makeId();
    }
  }

  var visitorId = storedId(window.localStorage, "noys_core_visitor", 365 * 24 * 60 * 60 * 1000);
  var sessionId = storedId(window.sessionStorage, "noys_core_session", 12 * 60 * 60 * 1000);
  var lastPath = "";
  var attributionPending = true;
  var initialAttribution = { referrer_host: "", utm_source: "", utm_medium: "", utm_campaign: "" };
  try {
    if (document.referrer) initialAttribution.referrer_host = new URL(document.referrer).hostname;
    var initialParams = new URLSearchParams(window.location.search);
    initialAttribution.utm_source = initialParams.get("utm_source") || "";
    initialAttribution.utm_medium = initialParams.get("utm_medium") || "";
    initialAttribution.utm_campaign = initialParams.get("utm_campaign") || "";
  } catch (_) {}

  function sendPageView() {
    var path = window.location.pathname || "/";
    if (path === lastPath) return;
    lastPath = path;

    var payload = {
      visitor_id: visitorId,
      session_id: sessionId,
      path: path,
      referrer_host: attributionPending ? initialAttribution.referrer_host : "",
      utm_source: attributionPending ? initialAttribution.utm_source : "",
      utm_medium: attributionPending ? initialAttribution.utm_medium : "",
      utm_campaign: attributionPending ? initialAttribution.utm_campaign : ""
    };
    attributionPending = false;
    var body = JSON.stringify(payload);

    // Use fetch instead of sendBeacon so the server response is observable.
    // This makes rejected events diagnosable in DevTools without weakening privacy.
    try {
      fetch(endpoint, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: body,
        keepalive: true
      }).then(function (response) {
        if (!response.ok) {
          console.warn("[NOYS Core] Analytics request rejected:", response.status);
        }
      }).catch(function (error) {
        console.warn("[NOYS Core] Analytics request failed:", error && error.message ? error.message : "Network error");
      });
    } catch (error) {
      console.warn("[NOYS Core] Analytics request could not start:", error && error.message ? error.message : "Unknown error");
    }
  }

  function sendEvent(eventType, fields) {
    if (!eventType || !fields || typeof fields !== "object") return;
    var payload = {
      event_type: eventType,
      visitor_id: visitorId,
      session_id: sessionId,
      content_id: typeof fields.content_id === "string" ? fields.content_id : "",
      campaign_id: typeof fields.campaign_id === "string" ? fields.campaign_id : "",
      placement: typeof fields.placement === "string" ? fields.placement : "",
      progress_percent: fields.progress_percent,
      result_count: fields.result_count,
      metadata: fields.metadata || {}
    };
    try {
      fetch(eventEndpoint, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(payload),
        keepalive: true
      }).then(function (response) {
        if (!response.ok) {
          console.warn("[NOYS Core] Event request rejected:", eventType, response.status);
        } else {
          console.info("[NOYS Core] Event accepted:", eventType, response.status);
        }
      }).catch(function (error) {
        console.warn("[NOYS Core] Event request failed:", eventType, error && error.message ? error.message : "Network/CORS error");
      });
    } catch (_) {}
  }

  window.NOYS_ANALYTICS = { track: sendEvent };

  var pendingEvents = window.__NOYS_PENDING_ANALYTICS_EVENTS || [];
  window.__NOYS_PENDING_ANALYTICS_EVENTS = [];
  pendingEvents.forEach(function (item) {
    if (item && typeof item.type === "string" && item.payload && typeof item.payload === "object") {
      sendEvent(item.type, item.payload);
    }
  });

  sendPageView();
  window.addEventListener("noys:pageview", sendPageView);
  window.addEventListener("popstate", function () {
    window.setTimeout(sendPageView, 0);
  });
})();
