(function () {
  "use strict";
  function init() {
  if (window.__NOYS_AD_MANAGER_READY) return;
  window.__NOYS_AD_MANAGER_READY = true;
  var worker = "https://noysdc-ir-core.younes-shojaei.workers.dev";
  var slots = document.querySelectorAll(".noys-ad-slot[data-ad-slot]");
  if (!slots.length) return;
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function render(slot, campaign) {
    slot.dataset.campaignId = campaign.campaign_id;
    slot.classList.remove("noys-ad-placeholder");
    slot.classList.add("noys-ad--managed");
    if (slot.dataset.adSlot === "article-after" || slot.dataset.adSlot === "footer-banner") slot.classList.add("noys-ad--leaderboard");
    else if (slot.dataset.adSlot === "homepage-feed" || slot.dataset.adSlot === "podcast-directory") slot.classList.add("noys-ad--rectangle");
    else slot.classList.add("noys-ad--article");
    var label = el("span", "noys-ad-label", campaign.label || "تبلیغ");
    var link = el("a", "noys-ad-link");
    var destination = new URL(campaign.target_url);
    destination.searchParams.set("utm_source", "noysdc");
    destination.searchParams.set("utm_medium", "display");
    destination.searchParams.set("utm_campaign", campaign.campaign_id);
    destination.searchParams.set("utm_content", slot.dataset.adSlot);
    link.href = destination.toString();
    link.target = "_blank";
    link.rel = "sponsored noopener noreferrer";
    link.setAttribute("aria-label", (campaign.title || "تبلیغ") + " — " + (campaign.advertiser || ""));
    if (campaign.image_url) {
      var image = el("img", "noys-ad-media");
      image.src = campaign.image_url.charAt(0) === "/" ? worker + campaign.image_url : campaign.image_url;
      image.alt = campaign.image_alt || campaign.title || "";
      image.loading = "lazy";
      image.decoding = "async";
      link.appendChild(image);
    }
    var copy = el("span", "noys-ad-copy");
    if (campaign.eyebrow) copy.appendChild(el("span", "noys-ad-eyebrow", campaign.eyebrow));
    copy.appendChild(el("strong", "noys-ad-title", campaign.title || ""));
    if (campaign.description) copy.appendChild(el("span", "noys-ad-description", campaign.description));
    if (campaign.cta) copy.appendChild(el("span", "noys-ad-cta", campaign.cta + " ←"));
    link.appendChild(copy);
    slot.replaceChildren(label, link);
  }
  function clearManaged(slot) {
    slot.removeAttribute("data-campaign-id");
    slot.replaceChildren();
    slot.hidden = true;
  }
  Promise.all(Array.prototype.map.call(slots, function (slot) {
    var id = slot.dataset.adSlot;
    return fetch(worker + "/api/v1/ads/placement?slot=" + encodeURIComponent(id), {
      method: "GET", mode: "cors", credentials: "omit", cache: "no-store"
    }).then(function (response) {
      if (!response.ok) throw new Error("ad lookup failed");
      return response.json();
    }).then(function (data) {
      if (!data.managed) return;
      if (data.campaign) render(slot, data.campaign);
      else clearManaged(slot);
    }).catch(function () {
      // Keep the existing static campaign visible if the manager API is unavailable.
    });
  })).then(function () {
    window.dispatchEvent(new Event("noys:pageview"));
  });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
