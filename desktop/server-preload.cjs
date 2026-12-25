// Loaded before the game's server and before every worker thread it starts (main.cjs passes it as --require, and a
// worker inherits the process's node options). Packaged, the server is one archive, server.asar (build.mjs), which
// Electron reads as a folder – but no process can stand in it, and the game reads its maps and data from the working
// folder, in the server and in the engine's worker alike (Next also moves into its own folder as it starts). So the
// working folder is answered with the server's.
const fs = require("node:fs");
const path = require("node:path");
const { Readable } = require("node:stream");
const { isMainThread } = require("node:worker_threads");

const dir = process.env.GOT_SERVER_DIR;
process.cwd = () => dir;
if (isMainThread) process.chdir = () => {};

// public/ is not inside the server's archive but in one of its own (build.mjs, main.cjs): what is asked for under the
// server's public/ is answered from there. Next lists, stats and streams it through these.
const shared = process.env.GOT_PUBLIC_DIR;
const own = path.join(dir, "public");

// Electron serves a stream out of an archive from a copy it first writes to the temporary folder: one for every
// portrait and map tile a session shows, left there when the server is ended. The files are small, so they are read
// into memory instead.
if (dir.endsWith(".asar")) {
  const archives = [dir, shared].filter(Boolean).map((archive) => archive + path.sep);
  const createReadStream = fs.createReadStream;
  fs.createReadStream = function (file, options) {
    const full = typeof file === "string" ? path.resolve(file) : "";
    if (!archives.some((inside) => full.startsWith(inside))) return createReadStream.call(this, file, options);
    const { start = 0, end = Infinity } = (typeof options === "object" && options) || {};
    let asked = false;
    return new Readable({
      read() {
        if (asked) return;
        asked = true;
        fs.readFile(full, (error, data) => {
          if (error) return this.destroy(error);
          this.push(data.subarray(start, end + 1));
          this.push(null);
        });
      },
    });
  };
}

// After the reader above, so that a stream asked for under public/ reaches it with the archive's own path.
if (shared && shared !== own) {
  const moved = (file) => {
    if (typeof file !== "string") return file;
    const full = path.resolve(file);
    return full === own || full.startsWith(own + path.sep) ? shared + full.slice(own.length) : file;
  };
  const reroute = (host, names) => {
    for (const name of names) {
      const real = host[name];
      if (typeof real !== "function") continue;
      // With the original's own properties: realpath.native and the like stay.
      host[name] = Object.assign(function (file, ...rest) {
        return real.call(this, moved(file), ...rest);
      }, real);
    }
  };
  reroute(fs, ["access", "accessSync", "createReadStream", "exists", "existsSync", "lstat", "lstatSync", "open", "openSync", "opendir", "opendirSync", "readdir", "readdirSync", "readFile", "readFileSync", "realpath", "realpathSync", "stat", "statSync"]);
  reroute(fs.promises, ["access", "lstat", "open", "opendir", "readdir", "readFile", "realpath", "stat"]);
  // Named imports of these from "node:fs" see the new ones too.
  require("node:module").syncBuiltinESMExports();
}
