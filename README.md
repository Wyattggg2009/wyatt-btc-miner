# WYATT BTC MINER

A Chromebook-friendly browser proof-of-work and Bitcoin pool protocol learning project.

## Build 1.1 — local SHA-256d
- Double SHA-256 calculations on 80-byte block-header data.
- Nonce search in a Web Worker, local hash-rate reporting, and a known-answer Bitcoin genesis block self-test.

## Builds 1.2–1.4 — pool and hardware integration foundation
- `pool.html` provides a separate pool dashboard.
- `stratum-client.js` implements Stratum V1 JSON-RPC subscribe, authorize, difficulty updates, extranonce updates, job notifications, coinbase/merkle/header construction, and share submission.
- `stratum-worker.js` searches the pool share target and submits a found share through the client.
- Accepted/rejected counters update only when the pool replies to a submitted share.
- The hardware section explains the direct ASIC-to-pool path and the model-specific adapter requirement.

## Important: what is and is not live
This is a **browser-side Stratum V1 implementation over secure WebSockets (WSS)**. It cannot open raw TCP sockets. Most Bitcoin pools expose Stratum over TCP, not browser WSS; only use a WSS endpoint explicitly documented by the pool or a trusted gateway you control. Do not assume an ordinary pool URL will work in this page.

The ASIC integration is **not a universal device driver**. Most ASICs should connect directly to the pool using the ASIC's own supported Stratum TCP client. This dashboard cannot configure or monitor an arbitrary ASIC without a model-specific, authorized API adapter. No ASIC has been detected or tested here.

The browser CPU worker is for protocol validation and is not competitive Bitcoin mining. A real payout requires an ASIC producing valid work, a pool that accepts its shares, and meeting the pool's payout threshold and terms. A share is not itself a payout.

The easy target in the original page is a demonstration only. The genesis target is historical and is not a current mining job. Google Colab managed runtimes prohibit cryptocurrency mining; the included notebook is for a single educational hash calculation only.

## Run
1. Open `index.html` for the local SHA-256d test.
2. Open `pool.html` for the Stratum WSS dashboard and click **Run protocol self-test**. This checks the 80-byte header layout, byte order, and difficulty-1 share target without contacting a pool.
3. Obtain the exact endpoint and worker format from the mining pool's official documentation.
4. Use only a documented `wss://` endpoint in the browser dashboard. If the pool only offers `stratum+tcp://`, this page cannot connect directly.
5. For ASIC mining, configure the miner itself with the pool's official TCP endpoint, worker name, and worker password. Follow the ASIC manufacturer's instructions.
6. Confirm accepted shares in the pool's own dashboard. The browser counters reflect only shares submitted by this browser session.

## Security
- Never enter a wallet seed phrase, private key, exchange password, or general account password.
- Use a dedicated pool worker name/password.
- Pool endpoints can see your IP address.
- Pool and worker credentials are kept in page memory only and are not saved by this app.

## Files
- `index.html` — local hashing dashboard
- `miner-worker.js` — local SHA-256d nonce search
- `pool.html` — pool and hardware lab
- `stratum-client.js` — Stratum V1 over WSS client and work builder
- `stratum-worker.js` — pool-share target worker
- `colab-hash-lab.ipynb` — educational one-shot hash calculation
