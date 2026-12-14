/* ============================================================================
   SLAM the Game, test: tests/layout-from-admin.js
   PURPOSE     Examine the live layout from the admin app: with no live release the Menu is the built-in
               Menu; a module that is off hides its Menu row; a row stays while one module that names its
               screen is on; a row in LAY_KEEP never hides; a text or an answer in a wrong shape changes
               nothing; the load asks for the number first and gets the layout only when the number is
               new; a database with no such function keeps the layout the game has. Also the database file,
               read as text: a player can call reg_live() and reg_live_v() and no other part.
   INPUT       The game scripts, loaded by harness.cjs. A stand-in for the database and for the storage.
   OUTPUT      One result for each chk() call.
   DEPENDS ON  tests/harness.cjs. Examines: account/layout.js, screens/planner.js (menuItems),
               supabase/admin/003_publish.sql.
   ========================================================================= */
{
  const live0 = LAY.live,
    from0 = LAY.from,
    ids = () => menuItems().map(m => m[1]),
    has = a => ids().indexOf(a) >= 0,
    mk = (v, mods) => ({ v, modules: mods }),
    box = init => {
      const d = Object.assign({}, init || {});
      return { d, getItem: k => (k in d ? d[k] : null), setItem: (k, t) => (d[k] = t) };
    },
    /* A database stand-in: ans maps a function name to its answer. calls is the list of the names asked. */
    db = ans => {
      const calls = [];
      return {
        calls,
        rpc: n => (calls.push(n), Promise.resolve(ans[n] || { data: null, error: { message: "no such function" } })),
      };
    };

  /* 1. No live release: the built-in Menu. */
  laySet(null);
  const base = ids();
  chk("with no live layout the source is built-in", LAY.from === "built-in" && LAY.live === null);
  chk(
    "the built-in Menu has the rows of this test",
    has("glossary") && has("safe") && has("backup") && has("flag"),
    base.join(",")
  );

  /* 2. The shape. */
  chk("layRead: an empty text is no layout", layRead("") === null && layRead(null) === null);
  chk("layRead: a broken text is no layout", layRead("{not json") === null);
  chk("layRead: a text with no modules is no layout", layRead('{"v":3}') === null);
  chk("layRead: a good text is a layout", layCheck(layRead('{"v":3,"modules":[]}')));
  laySet({ v: "x" }, "database");
  chk("laySet: a wrong shape leaves the built-in layout", LAY.live === null && LAY.from === "built-in");

  /* 3. An unchanged draft: all modules on. Nothing hides. */
  laySet(mk(1, [{ id: "a", on: true, screens: ["screen.glossary", "screen.safe"] }]), "database");
  chk("all modules on: the Menu is the built-in Menu", ids().join() === base.join());

  /* 4. A module that is off hides its row. */
  laySet(mk(2, [{ id: "a", on: false, screens: ["screen.safe"] }]), "database");
  chk("a module that is off hides its Menu row", !has("safe"));
  chk("the other rows stay", ids().length === base.length - 1, ids().length + " of " + base.length);

  /* 5. Two modules name one screen: the row stays while one is on. */
  const two = on2 =>
    mk(3, [
      { id: "a", on: false, screens: ["screen.glossary"] },
      { id: "b", on: on2, screens: ["screen.glossary", "bar.bottom"] },
    ]);
  laySet(two(true), "database");
  chk("a row stays while one module that names its screen is on", has("glossary"));
  laySet(two(false), "database");
  chk("a row hides when each module that names its screen is off", !has("glossary"));
  chk(
    "layOff lists the screens that are off",
    layOff(two(false))["screen.glossary"] === true && !layOff(two(true))["screen.glossary"]
  );

  /* 6. The rows that never hide. */
  laySet(mk(4, [{ id: "a", on: false, screens: LAY_KEEP.map(a => "screen." + a) }]), "database");
  chk(
    "a row in LAY_KEEP never hides",
    ids().join() === base.join(),
    LAY_KEEP.filter(a => base.indexOf(a) >= 0 && !has(a)).join(",")
  );

  /* 7. A row of the kind "tab" does not hide. */
  laySet(mk(5, [{ id: "a", on: false, screens: ["screen.play", "tab.play"] }]), "database");
  chk("a row that opens a tab does not hide", has("play"));

  /* 8. The load. The checks are in a promise; the harness counts them. */
  laySet(null);
  const good = mk(7, [{ id: "a", on: false, screens: ["screen.safe"] }]);
  (async () => {
    try {
      /* a. No database: the copy on the device. */
      let st = box({ [LAY_KEY]: JSON.stringify(good) });
      chk("load, no database: the copy on the device", (await layLoad(null, st)) === "device" && !has("safe"));
      /* b. The database has the same number: one call only. */
      let d = db({ reg_live_v: { data: 7, error: null } });
      await layLoad(d, st);
      chk("load, same number: the layout is not asked for", d.calls.join() === "reg_live_v" && LAY.live.v === 7);
      /* c. A new number: the layout comes from the database and goes to the device. */
      const next = mk(8, [{ id: "a", on: true, screens: ["screen.safe"] }]);
      d = db({ reg_live_v: { data: 8, error: null }, reg_live: { data: next, error: null } });
      chk(
        "load, new number: from the database",
        (await layLoad(d, st)) === "database" && LAY.live.v === 8 && has("safe")
      );
      chk("load, new number: kept on the device", layRead(st.d[LAY_KEY]).v === 8);
      /* d. An answer in a wrong shape: the game keeps what it has. */
      d = db({ reg_live_v: { data: 9, error: null }, reg_live: { data: { nope: 1 }, error: null } });
      await layLoad(d, st);
      chk("load, wrong shape: the layout stays", LAY.live.v === 8 && layRead(st.d[LAY_KEY]).v === 8);
      /* e. No such function yet: the game keeps what it has. A new device keeps the built-in layout. */
      laySet(null);
      st = box();
      chk(
        "load, no such function: built-in",
        (await layLoad(db({}), st)) === "built-in" && ids().join() === base.join()
      );
      /* f. No live release in the database: the copy on the device goes, the built-in layout is back. */
      st = box({ [LAY_KEY]: JSON.stringify(good) });
      d = db({ reg_live_v: { data: null, error: null } });
      chk(
        "load, no live release: built-in",
        (await layLoad(d, st)) === "built-in" && LAY.live === null && layRead(st.d[LAY_KEY]) === null
      );
      /* g. A database that throws: quiet, and the error is in the record. */
      const n = ERRLOG.length;
      await layLoad({ rpc: () => Promise.reject(new Error("net down")) }, box());
      chk("load, the database throws: the game goes on", LAY.live === null && ERRLOG.length === n + 1);
      ERRLOG.pop();
    } catch (e) {
      chk("the load checks ran", false, String(e && e.message));
    }
    laySet(live0, from0);
  })();

  /* 9. The database file, read as text. */
  const sql = require("fs").readFileSync(require("path").join(GAME_DIR, "..", "supabase", "admin", LAY_FILE), "utf8"),
    grants = sql.match(/grant execute on function [^;]+ to [^;]*anon[^;]*;/g) || [];
  chk("a player can call two functions only", grants.length === 2, grants.join(" | "));
  chk(
    "the two are reg_live and reg_live_v",
    /reg_live\(\)/.test(grants.join()) && /reg_live_v\(\)/.test(grants.join())
  );
  chk(
    "the file takes the other functions from the public",
    /revoke all on function public\.reg_publish/.test(sql),
    "reg_publish"
  );
  chk(
    "the new tables have row rules for the admin only",
    /enable row level security/.test(sql) &&
      /revoke all on public\.%I from public, anon, authenticated/.test(sql) &&
      /using \(is_admin\(\)\)/.test(sql)
  );
}
