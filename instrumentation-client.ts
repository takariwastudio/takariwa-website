import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    { path: "/", method: "POST" },
    { path: "/briefs/*", method: "POST" },
    { path: "/admin/login", method: "POST" },
  ],
});
