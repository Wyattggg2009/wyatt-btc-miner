let running = false;
let total = 0;
let startTime = 0;
async function sha(data) { return new Uint8Array(await crypto.subtle.digest("SHA-256", data)); }
async function sha256d(data) { return await sha(await sha(data)); }
function bytesFromHex(hex) { return Uint8Array.from(hex.match(/../g), b => parseInt(b, 16)); }
function hexFromBytes(bytes) { return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join(""); }
function displayHash(digest) { return hexFromBytes(Uint8Array.from(digest).reverse()); }
function meetsTarget(digest, targetHex) { return BigInt("0x" + displayHash(digest)) <= BigInt("0x" + targetHex); }
self.onmessage = async e => {
  const m = e.data || {};
  if (m.type === "stop") { running = false; return; }
  if (m.type !== "start") return;
  try {
    if (!/^(?:[0-9a-f]{2}){80}$/i.test(m.header) || !/^[0-9a-f]{64}$/i.test(m.target)) throw new Error("Invalid pool work header or target");
    const base = bytesFromHex(m.header);
    const target = m.target.toLowerCase();
    const job = m.job;
    let nonce = 0, batch = Math.max(32, Math.min(2048, Number(m.batchSize) || 256));
    total = 0; startTime = performance.now(); running = true;
    while (running && nonce <= 0xffffffff) {
      const end = Math.min(0x100000000, nonce + batch);
      for (; nonce < end && running; nonce++) {
        const header = base.slice();
        header[76] = nonce & 255; header[77] = (nonce >>> 8) & 255;
        header[78] = (nonce >>> 16) & 255; header[79] = (nonce >>> 24) & 255;
        const digest = await sha256d(header); total++;
        if (meetsTarget(digest, target)) {
          running = false;
          self.postMessage({ type: "share", jobId: job.jobId, extranonce2: job.extranonce2, ntime: job.ntime, nonce: nonce.toString(16).padStart(8, "0"), hash: displayHash(digest), total, elapsed: performance.now() - startTime });
          return;
        }
      }
      self.postMessage({ type: "progress", total, hashrate: total / Math.max((performance.now() - startTime) / 1000, 0.001), nonce });
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (nonce > 0xffffffff) self.postMessage({ type: "exhausted", total });
  } catch (err) { running = false; self.postMessage({ type: "error", message: err.message }); }
};
