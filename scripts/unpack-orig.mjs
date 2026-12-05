import fs from "fs";
import path from "path";

const files = [
  "C:/Users/User/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-12-03T10-20-48-209Z.json",
  "C:/Users/User/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-12-03T10-20-48-751Z.json",
  "C:/Users/User/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-12-03T10-20-49-007Z.json",
  "C:/Users/User/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-12-03T10-20-49-744Z.json",
];

let dump = "";
for (const file of files) {
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  const value = json.result?.value ?? json.result?.result?.value;
  if (typeof value !== "string") {
    console.log("bad shape", file, Object.keys(json));
    process.exit(1);
  }
  dump += value;
}

const data = JSON.parse(dump);
const root = path.resolve("orig");
for (const [key, content] of Object.entries(data)) {
  const dest = path.join(root, key.replace(/^\//, ""));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content);
}
console.log("files", Object.keys(data).length, "chars", dump.length);
