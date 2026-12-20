# WYATT BTC MINER

A Chromebook-friendly browser proof-of-work learning project.

## Build 1.1
- Real SHA-256d (double SHA-256) calculations on 80-byte block-header data.
- Nonce search runs in a Web Worker with larger, bounded batches to reduce UI messaging overhead.
- Stops cleanly when the 32-bit nonce space is exhausted instead of silently wrapping and repeating.
- Reports local hash rate, hashes checked, elapsed time, and any matching nonce.
- Includes a known-answer self-test that reconstructs the Bitcoin genesis block header and checks its published block hash.
- Includes an easy demonstration target and the historical genesis target for comparison.

## Important limitations
This is **not connected to Bitcoin peers or a mining pool**. It does not obtain valid current block templates, submit Stratum shares, or earn BTC. The easy demonstration target is not Bitcoin mainnet difficulty. A match in the demo mode is not a Bitcoin block or pool share. The genesis target is a historical comparison, not a current mining job.

Real pool mining requires valid work from a pool and compatible SHA-256 ASIC hardware. Google Colab managed runtimes prohibit cryptocurrency mining; the included Colab notebook is for one educational hash calculation only.

## Run
Open the GitHub Pages site in Chrome. Click **Run known-block self-test** to verify the SHA-256d implementation against the Bitcoin genesis block hash. Then choose the demo target and click **Start hashing**. Keep the tab open while it runs and stop if the Chromebook becomes hot.

## Files
- `index.html` — dashboard, controls, and known-block self-test
- `miner-worker.js` — SHA-256d nonce-search worker
- `colab-hash-lab.ipynb` — one-shot educational hash example

No wallet seed, private key, payment, or external mining service is requested. Hashing runs locally in the browser.
