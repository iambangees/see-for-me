/* SeeForMe helpers — pure logic, shared by the app and Node tests (UMD).
   No DOM, no camera, no model code lives here. Detections are normalised:
   { label, score, cx, cy, area } with cx/cy/area as 0..1 fractions. */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.SeeHelpers = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MIN_SCORE = 0.45;

  /* ---------- position & closeness wording ---------- */
  function positionWord(cx) {
    if (cx < 0.36) return "on your left";
    if (cx > 0.64) return "on your right";
    return "in front of you";
  }
  function positionShort(cx) {
    if (cx < 0.36) return "left";
    if (cx > 0.64) return "right";
    return "centre";
  }
  /* area = fraction of the frame the box covers. Big box = close. */
  function closenessWord(area) {
    if (area >= 0.30) return "very close";
    if (area >= 0.12) return "close";
    if (area >= 0.04) return "nearby";
    return "far away";
  }

  var IRREGULAR = { person: "people", child: "children", man: "men",
    woman: "women", foot: "feet", tooth: "teeth", sheep: "sheep",
    scissors: "scissors", pants: "pants" };
  function plural(label) {
    if (IRREGULAR[label]) return IRREGULAR[label];
    if (/(s|x|z|ch|sh)$/.test(label)) return label + "es";
    if (/[^aeiou]y$/.test(label)) return label.slice(0, -1) + "ies";
    return label + "s";
  }
  function article(label) {
    return /^[aeiou]/i.test(label) ? "an" : "a";
  }
  var NUMBERS = ["zero", "one", "two", "three", "four", "five", "six",
    "seven", "eight", "nine", "ten"];
  function countWord(n) { return n <= 10 ? NUMBERS[n] : String(n); }

  /* ---------- scene summary ---------- */
  function usable(detections, minScore) {
    var min = typeof minScore === "number" ? minScore : MIN_SCORE;
    return (detections || []).filter(function (d) {
      return d && d.label && typeof d.score === "number" && d.score >= min;
    }).sort(function (a, b) { return b.area - a.area; });
  }

  /* Group by label+position so "two chairs on your left" reads naturally. */
  function groupDetections(detections) {
    var groups = [], seen = {};
    detections.forEach(function (d) {
      var key = d.label + "|" + positionShort(d.cx);
      if (seen[key]) { seen[key].count++; seen[key].maxArea = Math.max(seen[key].maxArea, d.area); }
      else {
        var g = { label: d.label, count: 1, cx: d.cx, maxArea: d.area };
        seen[key] = g; groups.push(g);
      }
    });
    return groups.sort(function (a, b) { return b.maxArea - a.maxArea; });
  }

  function describeGroup(g, detailed) {
    var what = g.count === 1
      ? article(g.label) + " " + g.label
      : countWord(g.count) + " " + plural(g.label);
    var s = what + " " + positionWord(g.cx);
    if (detailed) s += ", " + closenessWord(g.maxArea);
    else if (g.maxArea >= 0.30) s += ", very close";
    return s;
  }

  function summarize(detections, verbosity) {
    var list = usable(detections);
    if (!list.length) {
      return "I can't identify anything clearly. Try pointing the camera " +
        "slowly around, or move a little closer.";
    }
    var detailed = verbosity === "detailed";
    var groups = groupDetections(list);
    var limit = detailed ? 6 : 4;
    var shown = groups.slice(0, limit);
    var parts = shown.map(function (g) { return describeGroup(g, detailed); });
    var sentence;
    if (parts.length === 1) sentence = parts[0];
    else sentence = parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
    var out = "I see " + sentence + ".";
    if (groups.length > limit) {
      out += " And " + countWord(groups.length - limit) + " more " +
        (groups.length - limit === 1 ? "thing" : "things") + ".";
    }
    return out;
  }

  /* ---------- obstacle alert ---------- */
  /* A large box, centre frame, reasonably confident = warn. Returns the
     worst offender or null. Honest limits: this is a camera guess, not
     a mobility aid. */
  function obstacleCheck(detections) {
    var list = usable(detections, 0.5);
    var worst = null;
    list.forEach(function (d) {
      var centred = d.cx > 0.30 && d.cx < 0.70;
      if (centred && d.area >= 0.28) {
        if (!worst || d.area > worst.area) worst = d;
      }
    });
    return worst;
  }
  function obstacleWarning(d) {
    if (!d) return "";
    return "Careful. " + article(d.label) + " " + d.label +
      " is very close in front of you.";
  }

  /* ---------- colour & light ---------- */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h: h, s: s, l: l };
  }
  function colourName(r, g, b) {
    var hsl = rgbToHsl(r, g, b), h = hsl.h, s = hsl.s, l = hsl.l;
    if (l < 0.07) return "black";
    if (l > 0.94 && s < 0.35) return "white";
    if (s < 0.12) return l < 0.35 ? "dark grey" : l > 0.75 ? "light grey" : "grey";
    var base;
    if (h < 15 || h >= 345) base = "red";
    else if (h < 45) base = "orange";
    else if (h < 70) base = "yellow";
    else if (h < 160) base = "green";
    else if (h < 195) base = "teal";
    else if (h < 255) base = "blue";
    else if (h < 290) base = "purple";
    else base = "pink";
    /* brown is dark orange/red; cream is pale yellow */
    if ((base === "orange" || base === "red") && l < 0.32) return "brown";
    if (base === "yellow" && l > 0.82) return "cream";
    if (base === "pink" && l < 0.4) return "dark pink";
    if (l < 0.25) return "dark " + base;
    if (l > 0.78) return "light " + base;
    return base;
  }
  function luminance(r, g, b) {
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  function lightLevel(lum) {
    if (lum < 0.08) return "very dark";
    if (lum < 0.25) return "dim";
    if (lum < 0.6) return "moderately lit";
    return "bright";
  }
  function colourSentence(r, g, b, avgLum) {
    return "The colour in the centre is " + colourName(r, g, b) +
      ". The light here is " + lightLevel(avgLum) + ".";
  }

  /* ---------- OCR text cleanup ---------- */
  function cleanOcrText(text) {
    return String(text || "")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/^ +| +$/gm, "")
      .trim();
  }
  function readableText(text) {
    var t = cleanOcrText(text);
    var letters = (t.match(/[A-Za-z]/g) || []).length;
    return letters >= 3 ? t : "";
  }

  return {
    MIN_SCORE: MIN_SCORE,
    positionWord: positionWord, positionShort: positionShort,
    closenessWord: closenessWord, plural: plural, article: article,
    countWord: countWord, usable: usable, groupDetections: groupDetections,
    summarize: summarize, obstacleCheck: obstacleCheck,
    obstacleWarning: obstacleWarning, rgbToHsl: rgbToHsl,
    colourName: colourName, luminance: luminance, lightLevel: lightLevel,
    colourSentence: colourSentence, cleanOcrText: cleanOcrText,
    readableText: readableText
  };
});
