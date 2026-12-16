import { handleRabtFeed, handleRabtCompanion } from "./rabt-feed.js";

function routeFor(pathname) {
  if (pathname === "/noys/rabt-feed.xml") return { type: "rabt-feed", slug: "noys" };
  let match = pathname.match(/^\/noys\/transcripts\/([a-z0-9][a-z0-9-]{0,99})\.txt$/i);
  if (match) return { type: "transcript", slug: "noys", episodeId: match[1] };
  match = pathname.match(/^\/noys\/rabt-chapters\/([a-z0-9][a-z0-9-]{0,99})\.json$/i);
  if (match) return { type: "rabt-chapters", slug: "noys", episodeId: match[1] };
  match = pathname.match(/^\/noys\/subtitles\/([a-z0-9][a-z0-9-]{0,99})\.srt$/i);
  if (match) return { type: "subtitle", slug: "noys", episodeId: match[1] };
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = routeFor(url.pathname);
    if (!route) return new Response("Not Found", { status: 404 });
    try {
      const origin = (env.PUBLIC_ORIGIN || url.origin).replace(/\/$/, "");
      if (route.type === "rabt-feed") return await handleRabtFeed(request, env, route, origin);
      return await handleRabtCompanion(request, env, route);
    } catch (error) {
      console.error("NOYS podcast feed error", error);
      return new Response("Podcast feed service error", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
      });
    }
  }
};
