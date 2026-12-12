/* SeeForMe — point, tap, listen. Everything on-device:
   objects via MediaPipe ObjectDetector (efficientdet_lite2), text via
   Tesseract.js, speech via speechSynthesis. No uploads, no account. */
(function () {
  "use strict";
  var H = window.SeeHelpers;
  function $(id) { return document.getElementById(id); }

  /* ---------- family footer (PocketMind list + PocketMind) ---------- */
  var FAMILY = [
    ["Agent Roll Call", "agent-roll-call"], ["Name Atlas", "name-atlas"],
    ["Naira Lens", "naira-lens"], ["Aeris", "aeris"], ["MemeLab", "memelab"],
    ["VidGrab", "vidgrab"], ["PicToDraw", "pic-to-draw"], ["Text Lens", "text-lens"],
    ["Agent Cards", "agent-cards"], ["Claim Checker", "claim-checker"],
    ["Bet Diary", "bet-diary"], ["QR Maker", "qr-maker"], ["Scan to 3D", "scan-to-3d"],
    ["Share Fly", "share-fly"], ["In-Game-Me", "in-game-me"],
    ["Certified Signee", "certified-signee"], ["Show Picker", "show-picker"],
    ["Beat Lab", "beat-lab"], ["Pipe Dash", "pipe-dash"], ["TrendLab", "trend-lab"],
    ["Bangees Services", "bangees-services"], ["USSD Naija", "ussd-naija"],
    ["TONScope", "tonscope"], ["Orange Hunt", "orange-hunt-mini"],
    ["PrepNaija", "prepnaija"], ["PocketMind", "pocketmind"]
  ];
  $("familyNav").innerHTML = FAMILY.map(function (f) {
    return '<a href="https://iambangees.github.io/' + f[1] + '/">' + f[0] + "</a>";
  }).join(" · ") + ' · <a href="https://discaro.vercel.app">Discaro</a>';

  /* ---------- settings ---------- */
  var LS_KEY = "see-for-me-v1";
  var settings = { rate: 1, verbosity: "brief", voiceURI: "", obstacle: false,
    introDone: false };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if (saved && typeof saved === "object") settings = Object.assign(settings, saved);
  } catch (e) {}
  function saveSettings() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  /* ---------- speech + status + vibration ---------- */
  var lastSpoken = "", userInteracted = false;
  document.addEventListener("pointerdown", function () {
    userInteracted = true;
  }, { once: true });
  function buzz(pattern) {
    /* Chrome blocks (and logs) vibrate before first user gesture */
    if (!userInteracted) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }
  function setStatus(text) { $("status").textContent = text; }
  function speak(text, opts) {
    opts = opts || {};
    setStatus(text);
    $("srLive").textContent = text;
    if (!opts.keepLast) lastSpoken = text;
    if (!("speechSynthesis" in window)) return;
    try {
      if (!opts.queue) speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.rate = settings.rate;
      u.pitch = 1;
      var voices = speechSynthesis.getVoices();
      var v = voices.filter(function (x) { return x.voiceURI === settings.voiceURI; })[0]
        || voices.filter(function (x) { return /^en/i.test(x.lang); })[0];
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function beep() {
    try {
      var ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.type = "sine";
      g.gain.setValueAtTime(0.25, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.36);
    } catch (e) {}
  }

  /* ---------- camera ---------- */
  var stream = null, track = null, torchOn = false, cameraReady = false;
  var usingPhoto = false;
  function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      speak("This browser cannot open the camera. You can still use the " +
        "Use a photo button to hear a photo described.");
      return Promise.resolve(false);
    }
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" },
        width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    }).then(function (s) {
      stream = s; track = s.getVideoTracks()[0];
      var video = $("cam");
      video.srcObject = s;
      return video.play().then(function () {
        cameraReady = true;
        /* best-effort continuous focus */
        try {
          var caps = track.getCapabilities ? track.getCapabilities() : {};
          if (caps.focusMode && caps.focusMode.indexOf("continuous") >= 0) {
            track.applyConstraints({ advanced: [{ focusMode: "continuous" }] })
              .catch(function () {});
          }
        } catch (e) {}
        return true;
      });
    }).catch(function (err) {
      var denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
      speak(denied
        ? "Camera permission was refused. SeeForMe needs the camera to " +
          "describe what is around you. Please allow camera access in your " +
          "browser settings, or use the Use a photo button."
        : "The camera could not start. You can still use the Use a photo " +
          "button to hear a photo described.");
      return false;
    });
  }
  $("torchBtn").addEventListener("click", function () {
    buzz(40);
    if (!track || !track.getCapabilities ||
        !(track.getCapabilities() || {}).torch) {
      speak("Torch is not available on this camera.");
      return;
    }
    torchOn = !torchOn;
    track.applyConstraints({ advanced: [{ torch: torchOn }] }).then(function () {
      $("torchBtn").setAttribute("aria-pressed", String(torchOn));
      speak(torchOn ? "Torch on." : "Torch off.");
    }).catch(function () {
      torchOn = false;
      speak("Torch could not be switched on this phone.");
    });
  });

  /* ---------- frame capture ---------- */
  var canvas = document.createElement("canvas");
  function captureFrame() {
    var src = usingPhoto ? $("still") : $("cam");
    var w = usingPhoto ? src.naturalWidth : src.videoWidth;
    var h = usingPhoto ? src.naturalHeight : src.videoHeight;
    if (!w || !h) return null;
    var scale = Math.min(1, 1024 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /* ---------- object detector (MediaPipe) ---------- */
  var MP_VER = "0.10.14";
  var MP_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
  var DET_MODEL = "https://storage.googleapis.com/mediapipe-models/" +
    "object_detector/efficientdet_lite2/int8/latest/efficientdet_lite2.tflite";
  var mpVision = null, mpFileset = null, mpLoading = null;
  var detectorImage = null, detectorVideo = null, detectorFailed = false;

  function loadVision() {
    if (mpVision) return Promise.resolve(mpVision);
    if (mpLoading) return mpLoading;
    mpLoading = import(MP_BASE + "/vision_bundle.mjs").then(function (vision) {
      return vision.FilesetResolver.forVisionTasks(MP_BASE + "/wasm")
        .then(function (fs) { mpVision = vision; mpFileset = fs; return vision; });
    });
    mpLoading.catch(function () { mpLoading = null; });
    return mpLoading;
  }
  function makeDetector(vision, mode) {
    /* CPU delegate deliberately: GPU delegate silently returned zero
       detections in testing (2026-12-12) — for an accessibility tool a
       silent empty result is the worst failure. Lite2 int8 (7.5MB)
       replaced Lite0 same day: higher confidence + better recall on
       sample photos, ~300ms/frame headless CPU — fine for tap-to-
       describe. Raw threshold 0.3; helpers split confident/unsure. */
    var opts = {
      baseOptions: { modelAssetPath: DET_MODEL, delegate: "CPU" },
      runningMode: mode, scoreThreshold: 0.3, maxResults: 20
    };
    return vision.ObjectDetector.createFromOptions(mpFileset, opts);
  }
  function getDetector(mode) {
    if (mode === "VIDEO" && detectorVideo) return Promise.resolve(detectorVideo);
    if (mode === "IMAGE" && detectorImage) return Promise.resolve(detectorImage);
    if (detectorFailed) return Promise.reject(new Error("detector unavailable"));
    return loadVision().then(function (vision) {
      return makeDetector(vision, mode);
    }).then(function (d) {
      if (mode === "VIDEO") detectorVideo = d; else detectorImage = d;
      return d;
    }).catch(function (e) { detectorFailed = true; throw e; });
  }
  function normalise(result, w, h) {
    return ((result && result.detections) || []).map(function (d) {
      var cat = (d.categories && d.categories[0]) || {};
      var bb = d.boundingBox || {};
      return {
        label: String(cat.categoryName || "object").toLowerCase(),
        score: cat.score || 0,
        cx: w ? (bb.originX + bb.width / 2) / w : 0.5,
        cy: h ? (bb.originY + bb.height / 2) / h : 0.5,
        area: w && h ? (bb.width * bb.height) / (w * h) : 0,
        x: w ? bb.originX / w : 0, y: h ? bb.originY / h : 0,
        w: w ? bb.width / w : 0, h: h ? bb.height / h : 0
      };
    });
  }

  /* ---------- OCR (Tesseract, lazy) ---------- */
  var TESS_CDNS = [
    "https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js",
    "https://unpkg.com/tesseract.js@5.0.5/dist/tesseract.min.js"
  ];
  var ocrWorker = null, ocrLoading = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function getOcr() {
    if (ocrWorker) return Promise.resolve(ocrWorker);
    if (ocrLoading) return ocrLoading;
    var chain = window.Tesseract ? Promise.resolve()
      : loadScript(TESS_CDNS[0]).catch(function () { return loadScript(TESS_CDNS[1]); });
    ocrLoading = chain.then(function () {
      return window.Tesseract.createWorker("eng");
    }).then(function (w) { ocrWorker = w; return w; });
    ocrLoading.catch(function () { ocrLoading = null; });
    return ocrLoading;
  }

  /* ---------- modes ---------- */
  var mode = "scene", busy = false;
  var MODE_INFO = {
    scene: { hint: "Tap anywhere on the camera to hear the scene",
      label: "Tap to hear what objects are around you",
      announce: "Scene mode. Tap the camera view and I will name the " +
        "objects around you and where they are." },
    read: { hint: "Tap anywhere on the camera to read text",
      label: "Tap to read printed text in front of the camera",
      announce: "Read text mode. Point at printed words and tap the " +
        "camera view. I will read them aloud." },
    colour: { hint: "Tap anywhere to hear the centre colour",
      label: "Tap to hear the colour in the centre circle",
      announce: "Colour mode. Put the item in the centre circle and tap. " +
        "I will name its colour and the light level." }
  };
  function setMode(next, announce) {
    mode = next;
    ["scene", "read", "colour"].forEach(function (m) {
      $("mode-" + m).setAttribute("aria-pressed", String(m === next));
    });
    $("stageHint").textContent = MODE_INFO[next].hint;
    $("tapLayer").setAttribute("aria-label", MODE_INFO[next].label);
    buzz(40);
    if (announce) speak(MODE_INFO[next].announce);
  }
  ["scene", "read", "colour"].forEach(function (m) {
    $("mode-" + m).addEventListener("click", function () { setMode(m, true); });
  });

  function needFrame() {
    var frame = captureFrame();
    if (!frame) {
      speak("The camera is not ready yet. Wait a moment, or use the " +
        "Use a photo button.");
      return null;
    }
    return frame;
  }

  function doScene() {
    var frame = needFrame(); if (!frame) return Promise.resolve();
    speak("Looking…", { keepLast: true });
    return getDetector("IMAGE").then(function (det) {
      var result = det.detect(frame);
      var list = normalise(result, frame.width, frame.height);
      window.__seeForMeLastDetections = list; /* test hook */
      buzz([60, 40, 60]);
      speak(H.summarize(list, settings.verbosity,
        dominantColour(frame, list)));
    }).catch(function () {
      speak("Sorry, the object finder could not load. Check your internet " +
        "for the first download, then try again. Reading text and colour " +
        "modes may still work.");
    });
  }

  /* Average colour of the centre of the biggest confident object.
     Centre-shrunk box avoids background; returns null when unsure. */
  function dominantColour(frame, list) {
    try {
      var top = H.usable(list, H.CONFIDENT)[0];
      if (!top || top.area < 0.12 || top.x == null) return null;
      var ctx = frame.getContext("2d");
      var bw = top.w * frame.width, bh = top.h * frame.height;
      var x = Math.max(0, Math.floor((top.x + top.w * 0.3) * frame.width));
      var y = Math.max(0, Math.floor((top.y + top.h * 0.3) * frame.height));
      var w = Math.max(2, Math.floor(bw * 0.4));
      var h = Math.max(2, Math.floor(bh * 0.4));
      w = Math.min(w, frame.width - x); h = Math.min(h, frame.height - y);
      if (w < 2 || h < 2) return null;
      var data = ctx.getImageData(x, y, w, h).data;
      var R = 0, G = 0, B = 0, n = 0;
      for (var i = 0; i < data.length; i += 16) {
        R += data[i]; G += data[i + 1]; B += data[i + 2]; n++;
      }
      return H.colourName(R / n, G / n, B / n);
    } catch (e) { return null; }
  }

  function doRead() {
    var frame = needFrame(); if (!frame) return Promise.resolve();
    speak("Reading. Hold steady…", { keepLast: true });
    return getOcr().then(function (worker) {
      return worker.recognize(frame);
    }).then(function (res) {
      var text = H.readableText(res && res.data && res.data.text);
      window.__seeForMeLastOcr = text; /* test hook */
      buzz([60, 40, 60]);
      if (text) speak("It says: " + text.replace(/\n+/g, ". "));
      else speak("No readable text found. Move closer, keep the page " +
        "flat and well lit, then tap again.");
    }).catch(function () {
      speak("Sorry, the text reader could not load. Check your internet " +
        "for the first download, then try again.");
    });
  }

  function doColour() {
    var frame = needFrame(); if (!frame) return Promise.resolve();
    var ctx = frame.getContext("2d");
    var cx = Math.floor(frame.width / 2), cy = Math.floor(frame.height / 2);
    var r = Math.max(4, Math.floor(Math.min(frame.width, frame.height) * 0.04));
    var patch = ctx.getImageData(cx - r, cy - r, r * 2, r * 2).data;
    var R = 0, G = 0, B = 0, n = patch.length / 4;
    for (var i = 0; i < patch.length; i += 4) {
      R += patch[i]; G += patch[i + 1]; B += patch[i + 2];
    }
    R /= n; G /= n; B /= n;
    /* average light over a downscaled whole frame */
    var small = document.createElement("canvas");
    small.width = 32; small.height = 32;
    var sctx = small.getContext("2d");
    sctx.drawImage(frame, 0, 0, 32, 32);
    var all = sctx.getImageData(0, 0, 32, 32).data, lum = 0;
    for (var j = 0; j < all.length; j += 4) {
      lum += H.luminance(all[j], all[j + 1], all[j + 2]);
    }
    lum /= (all.length / 4);
    buzz([60, 40, 60]);
    speak(H.colourSentence(R, G, B, lum));
    return Promise.resolve();
  }

  $("tapLayer").addEventListener("click", function () {
    if (busy) return;
    busy = true;
    buzz(50);
    var job = mode === "scene" ? doScene()
      : mode === "read" ? doRead() : doColour();
    Promise.resolve(job).catch(function () {}).then(function () { busy = false; });
  });

  /* swipe left/right on stage switches mode */
  var touchX = null;
  $("stage").addEventListener("touchstart", function (e) {
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  $("stage").addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < 70) return;
    var order = ["scene", "read", "colour"];
    var i = order.indexOf(mode);
    var next = order[(i + (dx < 0 ? 1 : order.length - 1)) % order.length];
    setMode(next, true);
  }, { passive: true });

  /* ---------- obstacle alert ---------- */
  var obstacleTimer = null, lastWarnAt = 0;
  function obstacleTick() {
    if (!settings.obstacle || usingPhoto) return;
    var video = $("cam");
    if (!cameraReady || !video.videoWidth) return;
    getDetector("VIDEO").then(function (det) {
      var result = det.detectForVideo(video, performance.now());
      var list = normalise(result, video.videoWidth, video.videoHeight);
      var hit = H.obstacleCheck(list);
      var now = Date.now();
      if (hit && now - lastWarnAt > 4000) {
        lastWarnAt = now;
        buzz([200, 80, 200]);
        beep();
        speak(H.obstacleWarning(hit), { queue: false });
      }
    }).catch(function () {});
  }
  function setObstacle(on, announce) {
    settings.obstacle = on; saveSettings();
    $("obstacleBtn").setAttribute("aria-pressed", String(on));
    $("obstacleBtn").textContent = on ? "⚠️ Obstacle alert: on"
      : "⚠️ Obstacle alert: off";
    if (obstacleTimer) { clearInterval(obstacleTimer); obstacleTimer = null; }
    if (on) {
      obstacleTimer = setInterval(obstacleTick, 1200);
      getDetector("VIDEO").catch(function () {
        speak("Obstacle alert could not start because the object finder " +
          "failed to load.");
      });
    }
    if (announce) {
      speak(on
        ? "Obstacle alert on. I will vibrate and warn when something " +
          "large is very close in front of you. This is a helper, not a " +
          "replacement for a cane."
        : "Obstacle alert off.");
    }
  }
  $("obstacleBtn").addEventListener("click", function () {
    buzz(40); setObstacle(!settings.obstacle, true);
  });

  /* ---------- repeat / photo / help / settings ---------- */
  $("repeatBtn").addEventListener("click", function () {
    buzz(40);
    speak(lastSpoken || "Nothing to repeat yet. Tap the camera view first.");
  });
  $("uploadBtn").addEventListener("click", function () {
    buzz(40); $("fileInput").click();
  });
  $("fileInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file);
    var img = $("still");
    img.onload = function () {
      usingPhoto = true;
      img.style.display = "block";
      $("cam").style.display = "none";
      speak("Photo loaded. Tap the photo and I will describe it in " +
        MODE_INFO[mode].hint.split(" to ")[1].replace("the scene", "scene mode") + ".");
      /* immediately run current mode on the photo */
      $("tapLayer").click();
    };
    img.onerror = function () {
      speak("That photo could not be opened. Please choose another image.");
    };
    img.src = url;
    e.target.value = "";
  });

  function togglePanel(id, openText) {
    var panel = $(id);
    var open = !panel.classList.contains("open");
    ["settingsPanel", "helpPanel"].forEach(function (p) {
      $(p).classList.remove("open");
    });
    if (open) {
      panel.classList.add("open");
      panel.scrollIntoView({ behavior: "smooth" });
      if (openText) speak(openText, { keepLast: true });
    }
    return open;
  }
  $("settingsBtn").addEventListener("click", function () {
    buzz(40);
    togglePanel("settingsPanel", "Settings open. Speaking speed, scene " +
      "detail, and voice.");
  });
  $("closeSettingsBtn").addEventListener("click", function () {
    togglePanel("settingsPanel"); speak("Settings closed.", { keepLast: true });
  });
  $("helpBtn").addEventListener("click", function () {
    buzz(40);
    togglePanel("helpPanel", "Help open. SeeForMe names objects, reads " +
      "printed text, and names colours. It is a helper, not a replacement " +
      "for a cane or guide dog, and it cannot tell banknote values.");
  });
  $("closeHelpBtn").addEventListener("click", function () {
    togglePanel("helpPanel"); speak("Help closed.", { keepLast: true });
  });

  /* settings controls */
  var rateRange = $("rateRange"), verbositySel = $("verbositySel"),
    voiceSel = $("voiceSel");
  rateRange.value = settings.rate;
  verbositySel.value = settings.verbosity;
  rateRange.addEventListener("change", function () {
    settings.rate = parseFloat(rateRange.value) || 1; saveSettings();
    speak("Speaking speed set. This is how I will sound.");
  });
  verbositySel.addEventListener("change", function () {
    settings.verbosity = verbositySel.value; saveSettings();
    speak(verbositySel.value === "detailed"
      ? "Detailed scenes on. I will include distances."
      : "Brief scenes on. Main things only.");
  });
  function fillVoices() {
    if (!("speechSynthesis" in window)) {
      voiceSel.innerHTML = "<option>Speech not supported in this browser</option>";
      return;
    }
    var voices = speechSynthesis.getVoices()
      .filter(function (v) { return /^en/i.test(v.lang); });
    if (!voices.length) voices = speechSynthesis.getVoices();
    voiceSel.innerHTML = voices.map(function (v) {
      return '<option value="' + v.voiceURI.replace(/"/g, "") + '">' +
        v.name + " (" + v.lang + ")</option>";
    }).join("");
    if (settings.voiceURI) voiceSel.value = settings.voiceURI;
  }
  if ("speechSynthesis" in window) {
    fillVoices();
    speechSynthesis.onvoiceschanged = fillVoices;
  }
  voiceSel.addEventListener("change", function () {
    settings.voiceURI = voiceSel.value; saveSettings();
    speak("Voice changed. This is my new voice.");
  });
  $("testVoiceBtn").addEventListener("click", function () {
    buzz(40);
    speak("Hello, I am SeeForMe. Point the camera and tap anywhere on " +
      "the camera view, and I will tell you what I see.");
  });

  /* ---------- boot ---------- */
  setMode("scene", false);
  if (settings.obstacle) setObstacle(true, false);
  startCamera().then(function (ok) {
    if (!settings.introDone) {
      settings.introDone = true; saveSettings();
      speak("Welcome to SeeForMe. Point your back camera at what you want " +
        "to know about, then tap anywhere on the camera view. Scene mode " +
        "names objects around you. Read text mode reads printed words. " +
        "Colour mode names colours. I am a helper, not a replacement for " +
        "a cane or guide dog, and I cannot tell banknote values. " +
        (ok ? "Your camera is ready. Tap to begin."
            : "The camera is not available yet, but you can use the " +
              "Use a photo button."));
    } else if (ok) {
      speak("SeeForMe ready. Scene mode. Tap the camera view to listen.");
    }
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
})();
