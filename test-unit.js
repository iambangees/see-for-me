/* SeeForMe unit tests — node test-unit.js */
const H = require("./site/helpers.js");
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; } else { fail++; console.log("FAIL: " + name); }
}
function eq(name, got, want) {
  ok(name + " (got " + JSON.stringify(got) + ")", got === want);
}

/* position */
eq("left", H.positionWord(0.1), "on your left");
eq("centre", H.positionWord(0.5), "in front of you");
eq("right", H.positionWord(0.9), "on your right");
eq("left boundary 0.36", H.positionWord(0.36), "in front of you");
eq("right boundary 0.64", H.positionWord(0.64), "in front of you");
eq("short left", H.positionShort(0.2), "left");
eq("short centre", H.positionShort(0.5), "centre");
eq("short right", H.positionShort(0.8), "right");

/* closeness */
eq("very close", H.closenessWord(0.5), "very close");
eq("close", H.closenessWord(0.2), "close");
eq("nearby", H.closenessWord(0.08), "nearby");
eq("far", H.closenessWord(0.01), "far away");
eq("close boundary", H.closenessWord(0.12), "close");

/* words */
eq("plural chair", H.plural("chair"), "chairs");
eq("plural person", H.plural("person"), "people");
eq("plural bus", H.plural("bus"), "buses");
eq("plural city", H.plural("city"), "cities");
eq("article apple", H.article("apple"), "an");
eq("article chair", H.article("chair"), "a");
eq("count two", H.countWord(2), "two");
eq("count 15", H.countWord(15), "15");

/* summary */
const det = (label, score, cx, area) => ({ label, score, cx, cy: 0.5, area });
ok("empty honest", H.summarize([]).includes("can't identify anything clearly"));
ok("low score filtered", H.summarize([det("chair", 0.3, 0.5, 0.2)])
  .includes("can't identify"));
eq("single", H.summarize([det("chair", 0.9, 0.5, 0.1)]),
  "I see a chair in front of you.");
eq("two chairs counted", H.summarize(
  [det("chair", 0.9, 0.2, 0.1), det("chair", 0.8, 0.25, 0.08)]),
  "I see two chairs on your left.");
eq("mixed positions", H.summarize(
  [det("person", 0.9, 0.15, 0.2), det("bottle", 0.9, 0.85, 0.05)]),
  "I see a person on your left, and a bottle on your right.");
ok("very close flagged in brief",
  H.summarize([det("car", 0.9, 0.5, 0.45)]).includes("very close"));
ok("detailed includes distance",
  H.summarize([det("bottle", 0.9, 0.85, 0.05)], "detailed")
    .includes("nearby"));
ok("overflow counted", H.summarize([
  det("chair", 0.9, 0.1, 0.3), det("table", 0.9, 0.5, 0.25),
  det("person", 0.9, 0.9, 0.2), det("dog", 0.9, 0.5, 0.15),
  det("cat", 0.9, 0.1, 0.1), det("cup", 0.9, 0.9, 0.05)
]).includes("more thing"));
ok("people plural in summary", H.summarize(
  [det("person", 0.9, 0.5, 0.2), det("person", 0.9, 0.55, 0.18)])
  .includes("two people"));

/* confidence bands + dedupe + labels (2026-12-12 upgrade) */
ok("uncertain hedged", H.summarize([det("chair", 0.9, 0.5, 0.2),
  det("dog", 0.4, 0.85, 0.05)]).includes("I think I also see a dog"));
ok("uncertain only still hedged",
  H.summarize([det("dog", 0.4, 0.5, 0.1)]).startsWith("I think I also see"));
ok("below uncertain dropped", H.summarize([det("dog", 0.3, 0.5, 0.1)])
  .includes("can't identify"));
ok("unsure dup of confident label suppressed",
  !H.summarize([det("chair", 0.9, 0.5, 0.2), det("chair", 0.4, 0.85, 0.05)])
    .includes("not sure"));
eq("tv spoken as television",
  H.summarize([det("tv", 0.9, 0.5, 0.1)]),
  "I see a television in front of you.");
eq("plant label", H.labelWord("potted plant"), "plant");
const box = (label, score, x) => ({ label, score, cx: x + 0.1, cy: 0.5,
  area: 0.04, x, y: 0.4, w: 0.2, h: 0.2 });
ok("iou identical ~1", H.iou(box("chair", .9, .1), box("chair", .8, .1)) > 0.99);
ok("iou apart 0", H.iou(box("chair", .9, .1), box("chair", .8, .7)) === 0);
eq("dedupe keeps best", H.dedupe([box("chair", .6, .1), box("chair", .9, .12)]).length, 1);
eq("dedupe keeps best score",
  H.dedupe([box("chair", .6, .1), box("chair", .9, .12)])[0].score, 0.9);
eq("dedupe keeps distinct", H.dedupe([box("chair", .9, .1), box("chair", .8, .7)]).length, 2);
ok("dominant colour sentence",
  H.summarize([det("chair", 0.9, 0.5, 0.2)], "brief", "brown")
    .includes("The chair looks brown."));
ok("no colour for small object",
  !H.summarize([det("cup", 0.9, 0.5, 0.03)], "brief", "red").includes("looks"));
ok("detailed up high", H.summarize(
  [{ label: "clock", score: 0.9, cx: 0.5, cy: 0.15, area: 0.05 }], "detailed")
  .includes("up high"));

/* obstacle */
ok("obstacle centre large", !!H.obstacleCheck([det("chair", 0.9, 0.5, 0.4)]));
ok("no obstacle small", !H.obstacleCheck([det("chair", 0.9, 0.5, 0.1)]));
ok("no obstacle side", !H.obstacleCheck([det("chair", 0.9, 0.1, 0.5)]));
ok("no obstacle unsure", !H.obstacleCheck([det("chair", 0.45, 0.5, 0.5)]));
eq("warning text", H.obstacleWarning(det("table", 0.9, 0.5, 0.4)),
  "Careful. a table is very close in front of you.");

/* colour */
eq("red", H.colourName(220, 30, 30), "red");
eq("blue", H.colourName(30, 60, 220), "blue");
eq("green", H.colourName(30, 180, 60), "green");
eq("yellow", H.colourName(240, 220, 40), "yellow");
eq("orange", H.colourName(240, 140, 20), "orange");
eq("purple", H.colourName(140, 60, 200), "purple");
eq("pink", H.colourName(240, 150, 190), "pink");
eq("black", H.colourName(5, 5, 5), "black");
eq("white", H.colourName(250, 250, 250), "white");
eq("grey", H.colourName(128, 128, 128), "grey");
eq("dark grey", H.colourName(70, 70, 70), "dark grey");
eq("light grey", H.colourName(200, 200, 200), "light grey");
eq("brown", H.colourName(110, 60, 25), "brown");
eq("teal", H.colourName(0, 160, 160), "teal");
eq("dark blue", H.colourName(10, 20, 90), "dark blue");
eq("light blue", H.colourName(170, 200, 250), "light blue");
eq("cream", H.colourName(250, 240, 200), "cream");

/* light */
eq("very dark", H.lightLevel(0.02), "very dark");
eq("dim", H.lightLevel(0.15), "dim");
eq("moderate", H.lightLevel(0.4), "moderately lit");
eq("bright", H.lightLevel(0.8), "bright");
ok("luminance white ~1", H.luminance(255, 255, 255) > 0.99);
ok("luminance black 0", H.luminance(0, 0, 0) === 0);
ok("colour sentence", H.colourSentence(220, 30, 30, 0.8)
  .includes("red") && H.colourSentence(220, 30, 30, 0.8).includes("bright"));

/* OCR cleanup */
eq("clean spaces", H.cleanOcrText("  hello   world \n\n\n next "),
  "hello world\n\nnext");
eq("readable ok", H.readableText("OPEN DAILY"), "OPEN DAILY");
eq("readable junk rejected", H.readableText("12 | ~ ^"), "");
eq("readable empty", H.readableText(""), "");


/* icons: custom SVG registry, zero emoji UI */
const I = require("./site/icons.js");
const fs = require("fs");
ok("icon registry >= 20", Object.keys(I.ICONS).length >= 20);
["eye","torch","settings","scene","book","palette","repeat","warning",
 "image","help","volume","x","check","sparkles","arrowRight"].forEach(n =>
  ok("icon exists: " + n, typeof I.ICONS[n] === "string" && I.ICONS[n].includes("<")));
ok("icon() renders svg", I.icon("eye", 40).startsWith('<svg') &&
  I.icon("eye", 40).includes('width="40"') &&
  I.icon("eye", 40).includes('aria-hidden="true"'));
ok("icon() fallback", I.icon("nope", 28).includes("<svg"));
const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
["site/index.html","site/app.js","site/icons.js"].forEach(f =>
  ok("no emoji in " + f, !emojiRe.test(fs.readFileSync(__dirname + "/" + f, "utf8"))));
const html = fs.readFileSync(__dirname + "/site/index.html", "utf8");
const used = [...html.matchAll(/data-icon="([a-zA-Z]+)"/g)].map(m => m[1]);
ok("all data-icon names registered", used.length >= 15 &&
  used.every(n => I.ICONS[n]));
ok("mode aria-labels present", html.includes("Scene mode: name objects") &&
  html.includes("Read text mode: read printed") &&
  html.includes("Colour mode: name the colour"));

console.log("\n" + pass + "/" + (pass + fail) + " unit tests passed");
process.exit(fail ? 1 : 0);
