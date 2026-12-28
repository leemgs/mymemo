"use strict";
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync(require("path").join(__dirname, "../docs/js/app.js"), "utf8");
function extract(start, end) {
  return source.slice(source.indexOf("  function " + start + "("), source.indexOf("  function " + end + "("));
}
async function main() {
  const base = { commitSha: "old", treeSha: "tree" };
  const calls = [];
  const c = vm.createContext({
    cfg: { dataDir: "data" }, console: { warn() {} },
    ghBase: async () => base,
    ghApi: async (method, path) => {
      calls.push([method, path]);
      return { content: JSON.stringify({ memos: [{ id: "remote" }] }) };
    },
    b64decode: x => x, currentMemos: [{ id: "stale" }], memosLoaded: true,
    commitFilesGraphql: async () => { throw new Error("conflict"); },
    commitFilesRest: async (message, changes, expected) => {
      assert.strictEqual(expected, base);
      throw new Error("non-fast-forward");
    },
    warmGithubHead: () => { throw new Error("must not refresh"); }
  });
  vm.runInContext(extract("memoIndexForWrite", "githubCreate") + extract("commitFiles", "rawList"), c);
  const result = await c.memoIndexForWrite();
  assert.strictEqual(result[0][0].id, "remote");
  assert.strictEqual(result[1], base);
  assert.deepStrictEqual(calls, [["GET", "/contents/data/index.json?ref=old"]]);
  await assert.rejects(c.commitFiles("test", [], base), /non-fast-forward/);
  c.ghApi = async () => { throw Object.assign(new Error("unavailable"), { status: 403 }); };
  await assert.rejects(c.memoIndexForWrite(), /unavailable/);
  c.ghApi = async () => { throw Object.assign(new Error("missing"), { status: 404 }); };
  assert.strictEqual((await c.memoIndexForWrite())[0].length, 0);
  console.log("GitHub write regression tests passed");
}
main().catch(e => { console.error(e); process.exitCode = 1; });
