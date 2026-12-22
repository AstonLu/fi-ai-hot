// The backend of the site's modules, installed by the api and the worker when they start (site/modules/index.ts).
import type { ServerModule } from "@aihot/backend/modules";
import { googleNews } from "@aihot/google-news/server";
import { plainFeedModule } from "@aihot/plain-feed/server";

export const SERVER_MODULES: readonly ServerModule[] = [googleNews, plainFeedModule];
