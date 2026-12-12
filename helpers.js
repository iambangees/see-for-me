/* SeeForMe helpers — pure logic, shared by the app and Node tests (UMD).
   No DOM, no camera, no model code lives here. Detections are normalised:
   { label, score, cx, cy, area } with cx/cy/area as 0..1 fractions. */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.SeeHelpers = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Confidence bands (tuned 2026-12-12 against Lite2 on sample photos):
     >= CONFIDENT spoken plainly; UNCERTAIN..CONFIDENT spoken as
     "I think I see…"; below UNCERTAIN dropped. MIN_SCORE kept as the
     confident floor for obstacle/legacy callers. */
  var CONFIDENT = 0.5;
  var UNCERTAIN = 0.35;
  var MIN_SCORE = CONFIDENT;

  var LABEL_WORDS = { tv: "television", "cell phone": "phone",
    "dining table": "table", "potted plant": "plant" };
  function labelWord(label) { return LABEL_WORDS[label] || label; }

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
  function iou(a, b) {
    if (a.x == null || b.x == null) return 0;
    var x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
    var x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    if (x2 <= x1 || y2 <= y1) return 0;
    var inter = (x2 - x1) * (y2 - y1);
    return inter / (a.w * a.h + b.w * b.h - inter);
  }
  /* Drop near-duplicate boxes of the same label (detector double-fires),
     keeping the most confident. */
  function dedupe(detections) {
    var kept = [];
    (detections || []).slice()
      .sort(function (a, b) { return b.score - a.score; })
      .forEach(function (d) {
        var dup = kept.some(function (k) {
          return k.label === d.label && iou(k, d) > 0.45;
        });
        if (!dup) kept.push(d);
      });
    return kept;
  }

  function usable(detections, minScore) {
    var min = typeof minScore === "number" ? minScore : MIN_SCORE;
    return dedupe((detections || []).filter(function (d) {
      return d && d.label && typeof d.score === "number" && d.score >= min;
    })).sort(function (a, b) { return b.area - a.area; });
  }

  /* Group by label+position so "two chairs on your left" reads naturally. */
  function groupDetections(detections) {
    var groups = [], seen = {};
    detections.forEach(function (d) {
      var key = d.label + "|" + positionShort(d.cx);
      if (seen[key]) { seen[key].count++; seen[key].maxArea = Math.max(seen[key].maxArea, d.area); }
      else {
        var g = { label: d.label, count: 1, cx: d.cx, cy: d.cy, maxArea: d.area };
        seen[key] = g; groups.push(g);
      }
    });
    return groups.sort(function (a, b) { return b.maxArea - a.maxArea; });
  }

  function describeGroup(g, detailed) {
    var word = labelWord(g.label);
    var what = g.count === 1
      ? article(word) + " " + word
      : countWord(g.count) + " " + plural(word);
    var s = what + " " + positionWord(g.cx);
    if (detailed && typeof g.cy === "number") {
      if (g.cy < 0.28) s += ", up high";
      else if (g.cy > 0.75) s += ", down low";
    }
    if (detailed) s += ", " + closenessWord(g.maxArea);
    else if (g.maxArea >= 0.30) s += ", very close";
    return s;
  }
  function joinParts(parts) {
    if (parts.length === 1) return parts[0];
    return parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
  }

  function summarize(detections, verbosity, dominantColour) {
    var detailed = verbosity === "detailed";
    var confident = usable(detections, CONFIDENT);
    var unsure = usable(detections, UNCERTAIN).filter(function (d) {
      return d.score < CONFIDENT;
    });
    if (!confident.length && !unsure.length) {
      return "I can't identify anything clearly. Try pointing the camera " +
        "slowly around, or move a little closer.";
    }
    var limit = detailed ? 7 : 5;
    var groups = groupDetections(confident);
    var shown = groups.slice(0, limit);
    var out = "";
    if (shown.length) {
      out = "I see " + joinParts(shown.map(function (g) {
        return describeGroup(g, detailed);
      })) + ".";
      if (groups.length > limit) {
        out += " And " + countWord(groups.length - limit) + " more " +
          (groups.length - limit === 1 ? "thing" : "things") + ".";
      }
    }
    /* low-confidence extras, honestly hedged, never mixed into "I see" */
    var unsureGroups = groupDetections(unsure).filter(function (g) {
      return !shown.some(function (s2) { return s2.label === g.label; });
    }).slice(0, detailed ? 3 : 2);
    if (unsureGroups.length) {
      out += (out ? " " : "") + "I think I also see " +
        joinParts(unsureGroups.map(function (g) {
          return describeGroup(g, detailed);
        })) + ", but I'm not sure.";
    }
    if (dominantColour && confident.length && confident[0].area >= 0.12) {
      out += " The " + labelWord(confident[0].label) +
        " looks " + dominantColour + ".";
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
    MIN_SCORE: MIN_SCORE, CONFIDENT: CONFIDENT, UNCERTAIN: UNCERTAIN,
    labelWord: labelWord, iou: iou, dedupe: dedupe,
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
