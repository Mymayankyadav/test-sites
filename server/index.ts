// The function "town". It brings its two parts from this repository at one fixed commit. A change is: push, put the new commit here, deploy.
import "https://raw.githubusercontent.com/Mymayankyadav/test-sites/COMMIT/out/shops.js";
import { feedsFrom, makeTown, restStore } from "https://raw.githubusercontent.com/Mymayankyadav/test-sites/COMMIT/server/town.js";
import { sites } from "https://raw.githubusercontent.com/Mymayankyadav/test-sites/COMMIT/server/all-sites.js";

const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || "";
// deno-lint-ignore no-explicit-any
Deno.serve(makeTown({ shops: (globalThis as any).shops, sites, feed: feedsFrom("https://raw.githubusercontent.com/Mymayankyadav/test-sites/main/sites/"), store: restStore(Deno.env.get("SUPABASE_URL")!, key) }));
