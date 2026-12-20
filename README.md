# WYATT BTC MINER

A Chromebook-friendly browser proof-of-work learning project.

## Build 1.0
- Performs real SHA-256d (double SHA-256) calculations on 80-byte block-header-shaped data.
- Searches nonce values in a Web Worker so the page remains responsive.
- Reports local hash rate, hashes checked, elapsed time, and a matching demonstration nonce.
- Includes an intentionally easy demonstration target and a historical Bitcoin genesis-era target comparison.

## Important limitations
This is **not connected to Bitcoin peers or a mining pool**. It does not obtain valid current block templates, submit Stratum shares, or earn BTC. The demonstration target is deliberately easy and is not Bitcoin mainnet difficulty. The genesis target is a historical comparison, not a current mining job. A matching nonce in this lab is not a Bitcoin block or pool share.

Real pool mining requires valid work from a pool and compatible SHA-256 ASIC hardware. Google Colab managed runtimes prohibit cryptocurrency mining; the included Colab notebook is for a single educational hash calculation only.

## Run the browser miner
Open the GitHub Pages site in Chrome, select the demo target, and click **Start hashing**. Keep the tab open while it runs. Stop if your Chromebook becomes hot.

## Google Colab
Open `colab-hash-lab.ipynb` in Google Colab for an educational SHA-256d calculation. It does not mine cryptocurrency.

## Files
- `index.html` — dashboard and controls
- `miner-worker.js` — SHA-256d nonce-search worker
- `colab-hash-lab.ipynb` — one-shot educational hash example

No wallet seed, private key, payment, or external mining service is requested. Hashing runs locally in your browser.
