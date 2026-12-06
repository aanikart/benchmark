// WorkManager initializes before React Native. Room instantiates its generated database
// reflectively; R8 full mode otherwise removes the no-argument constructor.
const fs = require("node:fs/promises");
const path = require("node:path");
const { withDangerousMod } = require("expo/config-plugins");

module.exports = function withWorkDatabase(config) {
  return withDangerousMod(config, ["android", async (mod) => {
    const file = path.join(mod.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
    const rule = "-keep class androidx.work.impl.WorkDatabase_Impl { public <init>(); }";
    if (!(await fs.readFile(file, "utf8")).includes(rule)) await fs.appendFile(file, "\n" + rule + "\n");
    return mod;
  }]);
};
