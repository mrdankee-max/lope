// Подставляет адрес сервера из LOPE_URL, синхронизирует android/ и готовит dev-вариант (адрес + /dev)
import fs from "node:fs"; import { execSync } from "node:child_process";
const url = process.env.LOPE_URL?.replace(/\/$/, "");
const cfg = JSON.parse(fs.readFileSync("capacitor.config.json", "utf8"));
if (url) { cfg.server = { url, cleartext: url.startsWith("http://"), allowNavigation: [new URL(url).host] }; }
else { delete cfg.server; console.warn("LOPE_URL не задан: приложение покажет заглушку"); }
fs.writeFileSync("capacitor.config.json", JSON.stringify(cfg, null, 2));
execSync("npx cap sync android", { stdio: "inherit" });
const dev = { ...cfg, appId: "com.lope.messenger.dev", appName: "LOPE Dev" };
if (url) dev.server = { ...cfg.server, url: url + "/dev" };
fs.mkdirSync("android/app/src/dev/assets", { recursive: true });
fs.writeFileSync("android/app/src/dev/assets/capacitor.config.json", JSON.stringify(dev, null, 2));
