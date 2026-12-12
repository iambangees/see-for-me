# SeeForMe 👁️

Point, tap, listen. An accessibility camera for blind and low-vision users:
tap anywhere on the camera view and SeeForMe speaks what it finds.
Everything runs on the phone — no account, no uploads, no API key.

Live (once published): https://iambangees.github.io/see-for-me/

## Modes
- **Scene** — names objects around you with positions ("I see a chair in
  front of you, two people on your left"). MediaPipe ObjectDetector
  (efficientdet_lite0 int8, ~4.6 MB first download, CPU delegate —
  GPU delegate silently returned zero detections in testing).
- **Read text** — OCR of printed words via Tesseract.js (English).
- **Colour** — centre-point colour naming + light level, for matching clothes.
- **Obstacle alert** (toggle) — continuous detection; vibrates, beeps and
  warns when a large object is very close centre-frame. Throttled to one
  warning per 4 seconds.

Huge touch targets, high-contrast black/yellow, every state change spoken
(speechSynthesis) and shown, TalkBack-friendly labels, vibration feedback,
swipe to switch modes, torch toggle where supported, photo-upload fallback,
settings (rate / verbosity / voice) persisted locally. PWA-installable.

## Honest limits
- A helper, **not a replacement for a cane, guide dog, or judgement**.
  It can miss things and can be wrong.
- Recognises common objects only. No face recognition, no naming people.
- **No money denomination** — no reliable free model exists; not faked.
- OCR: clear print yes, handwriting poor.
- First use needs internet for model downloads (~5 MB objects; OCR engine
  + English data on first Read). After that the shell works offline;
  model caching depends on the browser.

## Tests
- `node test-unit.js` — 63/63 (position/closeness wording, counting,
  colour naming, light levels, obstacle rule, OCR cleanup).
- `node test-browser.js` — 14/14 headless (fake camera + photo upload):
  real detection on a bus photo (bus 0.82, three people → spoken summary),
  real OCR of the sample sign, colour sentence, panels, zero console errors.
  Real camera, torch, vibration and speech quality need a physical phone.
