// /feed/plain.xml (feed.ts) and /feed/sharepoint.xml (sharepoint.ts). The engine already sends every /feed…
// path to the api process.
import { defineServerModule } from "@aihot/backend/modules";
import { applyPublicHeaders, sendTextWithEtag } from "@aihot/api/http/respond";
import { PLAIN_FEED_PATH, plainFeed } from "./feed.ts";
import { SHAREPOINT_FEED_PATH, cachedSharePointFeed } from "./sharepoint.ts";

export const plainFeedModule = defineServerModule({
  name: "plain-feed",
  http: (app) => {
    app.get(PLAIN_FEED_PATH, async (req, reply) => {
      try {
        const xml = await plainFeed();
        applyPublicHeaders(reply, { cors: false });
        return sendTextWithEtag(req, reply, xml, { etagPrefix: "rss-plain", cacheControl: "public, max-age=300, s-maxage=300, must-revalidate", contentType: "application/rss+xml; charset=utf-8" });
      } catch (error) {
        req.log.error({ err: error }, "feed error");
        return reply.code(503).header("Retry-After", "60").header("Cache-Control", "no-store").type("text/plain; charset=utf-8").send("Feed temporarily unavailable");
      }
    });
    app.get(SHAREPOINT_FEED_PATH, async (req, reply) => {
      try {
        const xml = await cachedSharePointFeed();
        applyPublicHeaders(reply, { cors: false });
        return sendTextWithEtag(req, reply, xml, { etagPrefix: "rss-sharepoint", cacheControl: "public, max-age=300, s-maxage=300, must-revalidate", contentType: "application/rss+xml; charset=utf-8" });
      } catch (error) {
        req.log.error({ err: error }, "feed error");
        return reply.code(503).header("Retry-After", "60").header("Cache-Control", "no-store").type("text/plain; charset=utf-8").send("Feed temporarily unavailable");
      }
    });
  },
});
