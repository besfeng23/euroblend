#!/usr/bin/env bash
# Reproducible web derivatives. The supplied audiovisual master is never changed.
set -euo pipefail
asset_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
media_tmp="$(mktemp -d)"
trap 'rm -rf "$media_tmp"' EXIT
cd "$asset_root"

python3 - "$media_tmp" <<'PY'
import base64
import pathlib
import re
import sys
svg = pathlib.Path('euroblend-mark.svg').read_text()
payload = re.search(r'href="data:image/webp;base64,([^\"]+)"', svg).group(1)
pathlib.Path(sys.argv[1], 'mark.webp').write_bytes(base64.b64decode(payload))
PY

sans="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
bold="/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
serif="/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
for font in "$sans" "$bold" "$serif"; do
  test -f "$font" || { printf 'Missing font: %s\n' "$font" >&2; exit 1; }
done

# The 5.000–9.500s source interval has preparation and people enjoying drinks.
# It excludes the obsolete printed pack names, bean-ring logo and old domain.
ffmpeg -y -v error -ss 5 -i videos/euroblend-clean.mp4 -t 4.5 \
  -map 0:v:0 -vf 'scale=960:540:flags=lanczos' \
  -c:v libx264 -preset slow -crf 27 -profile:v main -level 3.1 \
  -pix_fmt yuv420p -an -sn -dn -map_metadata -1 -movflags +faststart \
  videos/euroblend-hero.mp4

ffmpeg -y -v error -ss 6.875 -i videos/euroblend-clean.mp4 -frames:v 1 \
  -vf 'scale=1280:720:flags=lanczos' -q:v 3 videos/euroblend-hero-poster.jpg

# Typeset an informational endcard with the unmodified current site mark.
# This is a website endcard, not a replacement logo or a packaging master.
endcard="[0:v][1:v]overlay=452:260:shortest=1,\
drawtext=fontfile=${bold}:text='EURO':fontsize=60:fontcolor=0x3e1647:x=620:y=257,\
drawtext=fontfile=${bold}:text='BLEND':fontsize=60:fontcolor=0x3e1647:x=620:y=325,\
drawtext=fontfile=${sans}:text='THE UBE COLLECTION':fontsize=23:fontcolor=0x695c64:x=(w-text_w)/2:y=435,\
drawtext=fontfile=${sans}:text='euroblend.vercel.app':fontsize=34:fontcolor=0x3e1647:x=(w-text_w)/2:y=510,format=yuv420p"
ffmpeg -y -v error -f lavfi -i 'color=c=0xfaf6ed:s=1280x720:r=24:d=3' \
  -framerate 24 -loop 1 -i "$media_tmp/mark.webp" -filter_complex "$endcard" -frames:v 72 \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -an -map_metadata -1 \
  "$media_tmp/endcard.mp4"

# Web film: opening 0–2s, preparation/friends 5–9.5s, then three-second endcard.
# Silent by design; splicing the original dialogue would create fragments.
ffmpeg -y -v error -i videos/euroblend-clean.mp4 -i "$media_tmp/endcard.mp4" \
  -filter_complex '[0:v:0]split=2[s0][s1];[s0]trim=start=0:end=2,setpts=PTS-STARTPTS,setsar=1[v0];[s1]trim=start=5:end=9.5,setpts=PTS-STARTPTS,setsar=1[v1];[1:v:0]setpts=PTS-STARTPTS,setsar=1[v2];[v0][v1][v2]concat=n=3:v=1:a=0[v]' \
  -map '[v]' -c:v libx264 -preset slow -crf 25 -profile:v main -level 3.1 \
  -pix_fmt yuv420p -an -sn -dn -map_metadata -1 -movflags +faststart \
  videos/euroblend-web.mp4

# A factual share card: existing mark plus typeset website information only.
# No new package artwork, product photography, health claims or logo is invented.
share="[0:v][1:v]overlay=82:78:shortest=1,\
drawtext=fontfile=${bold}:text='EURO':fontsize=48:fontcolor=0x3e1647:x=240:y=80,\
drawtext=fontfile=${bold}:text='BLEND':fontsize=48:fontcolor=0x3e1647:x=240:y=137,\
drawbox=x=82:y=245:w=1036:h=2:color=0xe5dcd9:t=fill,\
drawtext=fontfile=${serif}:text='The Ube Collection':fontsize=72:fontcolor=0x3e1647:x=82:y=300,\
drawtext=fontfile=${sans}:text='Eight flavors. One collection.':fontsize=32:fontcolor=0x695c64:x=86:y=407,\
drawtext=fontfile=${sans}:text='euroblend.vercel.app':fontsize=27:fontcolor=0x3e1647:x=86:y=544"
ffmpeg -y -v error -f lavfi -i 'color=c=0xfaf6ed:s=1200x630:r=1:d=1' \
  -loop 1 -i "$media_tmp/mark.webp" -filter_complex "$share" -frames:v 1 \
  -update 1 -map_metadata -1 images/euroblend-share.png

ffprobe -v error -show_entries format=duration,size:stream=index,codec_type,codec_name,width,height \
  -of json videos/euroblend-hero.mp4
ffprobe -v error -show_entries format=duration,size:stream=index,codec_type,codec_name,width,height \
  -of json videos/euroblend-web.mp4
