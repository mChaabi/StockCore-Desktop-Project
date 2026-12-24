const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
if (process.platform !== "win32" || process.arch !== "x64")
  throw Error("Se necesita Windows x64 con JDK 21 x64.");
if (!fs.existsSync("../bin/veloura.jar"))
  throw Error("Ejecuta primero compilar.cmd");
fs.rmSync("runtime", { recursive: true, force: true });
execFileSync(
  path.join(process.env.JAVA_HOME, "bin", "jlink.exe"),
  [
    "--add-modules",
    "java.se,jdk.unsupported,jdk.crypto.ec,jdk.charsets,jdk.localedata,jdk.zipfs,jdk.management,jdk.naming.dns",
    "--strip-debug",
    "--no-header-files",
    "--no-man-pages",
    "--output",
    "runtime",
  ],
  { stdio: "inherit" },
);
