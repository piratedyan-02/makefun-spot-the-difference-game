#!/usr/bin/env python3
"""Screenshot Twinlight Harbor with headless Chromium (1280x720 JPEGs).

Headless Chrome's window is ~87px taller than its viewport, so shoot at
1280x807, crop the top 720 rows, save JPEG quality 82 (< 256 KiB cap).
The game stages deterministic scenes via ?shot=1..4&seed=7.
Usage: python3 take_shots.py [port]   (serve.ts must be running)
"""
import subprocess
import sys
from pathlib import Path

from PIL import Image

CHROME = Path.home() / ".cache/ms-playwright/chromium-1187/chrome-linux/chrome"
ROOT = Path(__file__).resolve().parent
SHOTS = [
    ("1-harbor.jpg", 1),   # harbor mid-game: 3 of 7 ringed, 4 remain
    ("2-market.jpg", 2),   # lantern market: 4 of 9 ringed, 5 remain
    ("3-fair-hint.jpg", 3),  # starlit fair: 5 of 11 ringed, hint pulsing
    ("4-complete.jpg", 4),  # market complete: grade + score over both pictures
]

port = sys.argv[1] if len(sys.argv) > 1 else "8087"
(ROOT / "screenshots").mkdir(exist_ok=True)
for name, shot in SHOTS:
    tmp = Path(f"/tmp/spot-shot-{shot}.png")
    subprocess.run(
        [str(CHROME), "--headless=new", "--no-sandbox", "--disable-gpu",
         "--hide-scrollbars", "--window-size=1280,807",
         "--virtual-time-budget=15000", f"--screenshot={tmp}",
         f"http://localhost:{port}/?shot={shot}&seed=7"],
        check=True, capture_output=True, timeout=120,
    )
    im = Image.open(tmp).convert("RGB").crop((0, 0, 1280, 720))
    out = ROOT / "screenshots" / name
    im.save(out, "JPEG", quality=82)
    print(f"{name}: {im.size} {out.stat().st_size} bytes")
