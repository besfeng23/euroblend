# Euroblend website media — 1 December 2026

## Website derivatives

These files reuse the supplied video and the existing site mark. They introduce no new product packaging, product photography or logo artwork.

| File | Dimensions | Duration | Bytes | Purpose |
| --- | --- | --- | --- | --- |
| `euroblend-hero.mp4` | 960 × 540 | 4.500000 s | 527,699 | Silent optional hero loop |
| `euroblend-hero-poster.jpg` | 1280 × 720 | Still | 76,116 | Hero and film poster; friends raising purple drinks |
| `euroblend-web.mp4` | 1280 × 720 | 9.458333 s | 1,557,961 | Silent web edit with current-domain endcard |
| `../images/euroblend-share.png` | 1200 × 630 | Still | 64,060 | Social share card using the unchanged site mark and factual typeset copy |

The hero video is 93.35% smaller than the 7,931,782-byte supplied master. Both MP4 derivatives use H.264, YUV 4:2:0, 24 fps, fast-start metadata and no audio, subtitle, attached-picture or data streams. They should load only when the UI calls for them. The poster provides the static presentation when autoplay or motion is disabled.

The share card says “EURO BLEND”, “The Ube Collection”, “Eight flavors. One collection.” and `euroblend.vercel.app`. It is an informational website asset, not a new logo lockup or packaging master. Its purple/gold swirl is the exact embedded WebP from the existing `euroblend-mark.svg`; only the surrounding typography and layout were typeset.

## Editorial decisions and source boundaries

`euroblend-clean.mp4` remains unchanged. The source contains legacy “1064 EUROBLEND”/bean-ring packaging around 2–4.8 seconds and 9.7–13 seconds, followed by the unrelated `www.euroblend.com` domain on its endcard. Changing only the final domain would have left obsolete packaging visible.

The web derivatives therefore make the following editorial cuts:

| Output | Supplied-source interval | Treatment |
| --- | --- | --- |
| Hero | 5.000–9.500 s | Preserve the preparation and café scenes, resize to 960 × 540, remove audio |
| Web film opening | 0.000–2.000 s | Preserve the opening café scene |
| Web film middle | 5.000–9.500 s | Preserve the preparation and café scenes |
| Web film ending | Approximately 3 s | Replace excluded source ending with a cream endcard using the existing site mark, “EURO / BLEND”, “THE UBE COLLECTION” and `euroblend.vercel.app` |
| Poster | Source 6.875 s | Extract one frame, without artwork changes |

The web film is deliberately silent. Cutting the source dialogue into disconnected fragments would change its meaning. The complete original audiovisual master remains available in version control. The current website edit should be described as a **short silent film**, not as the complete supplied commercial.

The encoded web film has 228 decoded frames and a container duration of 9.458333 seconds. Its nominal source timeline is about 9.5 seconds. No claim is made that the original film or source packaging masters have been corrected.

Suggested accessible description for the web film:

> A short silent film shows friends at a café table, a café worker preparing purple drinks, and friends raising their drinks together. The final screen reads Euro Blend, The Ube Collection, and euroblend.vercel.app.

Suggested social-image alternative text:

> Euro Blend purple and gold swirl beside the words The Ube Collection, Eight flavors. One collection., and euroblend.vercel.app.

## Inputs still missing

Narrow searches of available uploaded images, the 29 November upload window, and the specifically named earlier proof files did not recover the owner-supplied eight-product photo set or the approved full stacked-logo master. Search absence is a retrieval limitation, not proof those files never existed.

The repository's existing four product image families remain the only usable source-verified website product assets: Ube Macchiato, Ube Criollo Cacao, Ube Criollo with Salted Caramel, and the dark Ube Latte image associated with Deep Ube Latte. No photos were invented for Salted Caramel Latte, Vanilla Latte, Classic Ube Latte or Ube Milk. No existing pack colors, printed labels or other artwork were edited.

Earlier assistant-reported filenames such as `Euroblend_16_Front_Proofs.pdf`, `macchiato-box.png` and `ube-milk-box.png` are not verified owner-supplied masters. They must not be promoted to approved photography or printer-ready packaging solely because a filename was remembered. The full approved stacked EURO BLEND logo is also distinct from the existing standalone site swirl; recovering it remains necessary before replacing brand masters.

## Verification and reproduction

Run `bash videos/build-web-media.sh` from the repository. The script needs FFmpeg with libx264/drawtext, Python 3, Liberation Sans and DejaVu Serif. It decodes the existing SVG's embedded WebP without changing the artwork and leaves both original video files untouched.

Validation performed:

- Inspected source frames at 0, 1, 1.75, 2, 3, 4, 4.5, 5, 6.5, 6.875, 9.5, 10, 11, 12 and 14 seconds to establish safe cuts.
- Inspected a 4 fps hero contact sheet and a 2 fps web-film contact sheet; the derivatives contain no legacy packaging or old-domain endcard.
- Inspected the final endcard and 1200 × 630 share card for exact spelling and layout.
- Confirmed MP4 dimensions, duration, frame count, codec and absence of audio with FFprobe.
- Confirmed the supplied master and existing site mark retained their original SHA-256 hashes.

| File | SHA-256 |
| --- | --- |
| `euroblend-clean.mp4` — unchanged source | `3632f45d34bc329445c37141e73f857fc34a96e8c59e3cdc86cfde1a468db228` |
| `../euroblend-mark.svg` — unchanged site mark | `1de2abdf4aae6033ff5e8d7769dc8df5e727c07f1f4fbe63c76d5f5ac2481d81` |
| `euroblend-hero.mp4` | `01a010d854666cf1f017ce90eb241cd16401700b36d6afb1d55bcb191b591cad` |
| `euroblend-hero-poster.jpg` | `4d46a9d9e7def84abea97d8b26abe5f239fd89dacf14fd1dbb51b00006dfe02d` |
| `euroblend-web.mp4` | `877e0f7f77b54804876426aae885a10ebadb15ecc7229ee2024d3df5fbc6da65` |
| `../images/euroblend-share.png` | `50de399ddff4a515e95f94815c819c7c453fb858b496ff819bf50c70d5b1620a` |
