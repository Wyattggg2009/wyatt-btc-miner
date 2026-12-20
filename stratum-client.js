/* WYATT BTC MINER — Stratum V1 over secure WebSocket (WSS).
 * Browser limitation: this cannot open raw TCP Stratum sockets. Use a pool's
 * documented WSS endpoint or a trusted, separately hosted TCP-to-WSS gateway.
 */
(function (root) {
  "use strict";
  const DIFF1 = BigInt("0x00000000ffff0000000000000000000000000000000000000000000000000000");
  const te = new TextEncoder();
  const hexToBytes = (hex) => {
    if (typeof hex !== "string" || hex.length % 2 || !/^[0-9a-f]*$/i.test(hex)) throw new Error("Invalid hexadecimal field");
    return Uint8Array.from(hex.match(/../g) || [], x => parseInt(x, 16));
  };
  const bytesToHex = (bytes) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  const concat = (...arrays) => {
    const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
    let p = 0; for (const a of arrays) { out.set(a, p); p += a.length; } return out;
  };
  const reverse = (a) => Uint8Array.from(a).reverse();
  const reverseWords = (a) => {
    if (a.length % 4) throw new Error("Previous hash must be divisible into 4-byte words");
    const out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i += 4) out.set(a.slice(i, i + 4).reverse(), i);
    return out;
  };
  async function sha256d(data) {
    const one = await crypto.subtle.digest("SHA-256", data);
    return new Uint8Array(await crypto.subtle.digest("SHA-256", one));
  }
  function difficultyToTarget(difficulty) {
    const d = Number(difficulty);
    if (!Number.isFinite(d) || d <= 0) throw new Error("Pool difficulty must be a positive number");
    const scaled = BigInt(Math.max(1, Math.floor(d * 1e12)));\n    let target = DIFF1 * 1000000000000n / scaled;
    if (target < 1n) target = 1n;
    if (target > ((1n << 256n) - 1n)) target = (1n << 256n) - 1n;
    return target.toString(16).padStart(64, "0");
  }
  function hashMeetsTarget(digest, targetHex) {
    const display = bytesToHex(reverse(digest));
    return BigInt("0x" + display) <= BigInt("0x" + targetHex);
  }
  function makeExtranonce2(size, counter) {
    if (!Number.isInteger(size) || size < 1 || size > 16) throw new Error("Unsupported extranonce2 size");
    let hex = BigInt(counter).toString(16);
    const width = size * 2;
    if (hex.length > width) throw new Error("Extranonce2 space exhausted; reconnect to obtain a new range");
    return hex.padStart(width, "0");
  }
  async function buildWork(job, extranonce1, extranonce2, difficulty) {
    const coinbase = concat(hexToBytes(job.coinb1), hexToBytes(extranonce1), hexToBytes(extranonce2), hexToBytes(job.coinb2));
    let merkle = await sha256d(coinbase);
    for (const branch of job.merkle_branch) merkle = await sha256d(concat(merkle, hexToBytes(branch)));
    const version = hexToBytes(job.version);
    const prevhash = reverseWords(hexToBytes(job.prevhash));
    const ntime = hexToBytes(job.ntime);
    const nbits = hexToBytes(job.nbits);
    if (version.length !== 4 || prevhash.length !== 32 || merkle.length !== 32 || ntime.length !== 4 || nbits.length !== 4) {
      throw new Error("Pool job fields did not produce a valid 80-byte block header");
    }
    const header = concat(version, prevhash, merkle, ntime, nbits, new Uint8Array(4));
    if (header.length !== 80) throw new Error("Internal error: block header is not 80 bytes");
    return { header: bytesToHex(header), target: difficultyToTarget(difficulty), extranonce2, jobId: job.job_id, ntime: job.ntime, difficulty };
  }

  class StratumClient {
    constructor(handlers = {}) {
      this.h = handlers; this.ws = null; this.nextId = 1; this.pending = new Map();
      this.extranonce1 = ""; this.extranonce2Size = 0; this.extranonceCounter = 0;
      this.difficulty = 1; this.authorized = false; this.currentJob = null;
      this.workerName = ""; this.accepted = 0; this.rejected = 0; this.connected = false;
    }
    emit(name, data) { if (typeof this.h[name] === "function") this.h[name](data); }
    log(message) { this.emit("log", message); }
    send(method, params) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) throw new Error("Pool socket is not connected");
      const id = this.nextId++;
      this.ws.send(JSON.stringify({ id, method, params }));
      return id;
    }
    connect(url, username, password) {
      if (!/^wss:\/\//i.test(url)) throw new Error("Only secure wss:// pool endpoints are allowed in this browser client");
      if (!username.trim()) throw new Error("Enter your pool worker username");
      this.workerName = username.trim();
      this.log("Opening secure WebSocket pool connection…");
      this.emit("state", "connecting");
      this.ws = new WebSocket(url);
      this.ws.onopen = () => {
        this.connected = true; this.emit("state", "connected"); this.log("WebSocket connected; requesting Stratum subscription.");
        const subscribeId = this.send("mining.subscribe", ["WYATT-BTC-MINER/1.4"]);\n        this.pending.set(subscribeId, "subscribe");
        this.auth = { username: username.trim(), password: password || "x" };
      };
      this.ws.onmessage = event => {
        try {
          const msg = JSON.parse(event.data);
          if (Array.isArray(msg)) { for (const line of msg) this.handleMessage(line); }
          else this.handleMessage(msg);
        } catch (e) { this.log("Could not parse pool message: " + e.message); }
      };
      this.ws.onerror = () => { this.emit("state", "error"); this.log("WebSocket error. Check the endpoint and whether it supports browser WSS connections."); };
      this.ws.onclose = () => { this.connected = false; this.authorized = false; this.emit("state", "disconnected"); this.log("Pool connection closed."); };
    }
    async handleMessage(msg) {
      if (!msg || typeof msg !== "object") return;
      if (msg.id !== null && msg.id !== undefined && this.pending.has(msg.id)) {
        const pending = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (msg.error) {
          if (pending === "submit") { this.rejected++; this.emit("share", { accepted: false, acceptedCount: this.accepted, rejectedCount: this.rejected, reason: JSON.stringify(msg.error) }); }
          else { this.log(pending + " rejected: " + JSON.stringify(msg.error)); if (pending === "authorize") { this.authorized = false; this.emit("state", "unauthorized"); } }
          return;
        }
        if (pending === "subscribe") {
          const result = msg.result || [];
          if (!Array.isArray(result) || result.length < 3) { this.log("Unexpected subscribe response."); return; }
          this.extranonce1 = String(result[1]); this.extranonce2Size = Number(result[2]);
          if (!/^(?:[0-9a-f]{2})+$/i.test(this.extranonce1) || !Number.isInteger(this.extranonce2Size) || this.extranonce2Size < 1 || this.extranonce2Size > 16) { this.log("Pool returned invalid extranonce parameters."); return; }
          this.log("Subscribed. Authorizing worker…");
          const id = this.send("mining.authorize", [this.auth.username, this.auth.password]); this.pending.set(id, "authorize");
        } else if (pending === "authorize") {
          this.authorized = msg.result === true;
          this.emit("state", this.authorized ? "authorized" : "unauthorized");
          this.log(this.authorized ? "Worker authorized. Waiting for a pool job…" : "Pool did not authorize this worker.");
          if (this.authorized && this.currentJob) this.publishWork();
        } else if (pending === "submit") {
          if (msg.result === true) {
            this.accepted++; this.emit("share", { accepted: true, acceptedCount: this.accepted, rejectedCount: this.rejected });
            this.log("Pool ACCEPTED a share. Accepted: " + this.accepted);
          } else {
            this.rejected++; this.emit("share", { accepted: false, acceptedCount: this.accepted, rejectedCount: this.rejected, reason: "Pool returned a non-true result" });
            this.log("Pool rejected a submitted share.");
          }
        }
        return;
      }
      if (msg.method === "mining.set_difficulty") {
        const d = Number((msg.params || [])[0]);
        if (Number.isFinite(d) && d > 0) { this.difficulty = d; this.log("Pool share difficulty set to " + d); if (this.currentJob && this.authorized) this.publishWork(); }
      } else if (msg.method === "mining.set_extranonce") {
        const p = msg.params || []; this.extranonce1 = String(p[0] || ""); this.extranonce2Size = Number(p[1]); this.extranonceCounter = 0;
        this.log("Pool changed extranonce parameters."); if (this.currentJob && this.authorized) this.publishWork();
      } else if (msg.method === "mining.notify") {
        const p = msg.params || [];
        if (p.length < 9) { this.log("Ignored incomplete mining.notify job."); return; }
        this.currentJob = { job_id: String(p[0]), prevhash: String(p[1]), coinb1: String(p[2]), coinb2: String(p[3]), merkle_branch: p[4], version: String(p[5]), nbits: String(p[6]), ntime: String(p[7]), clean_jobs: !!p[8] };
        if (this.currentJob.clean_jobs) this.emit("clean", true);
        this.log("Received pool job " + this.currentJob.job_id + (this.currentJob.clean_jobs ? " (clean)" : "") + ".");
        if (this.authorized) this.publishWork();
      } else if (msg.method === "client.show_message") this.log(String((msg.params || [])[0] || ""));
    }
    async publishWork() {
      try {
        if (!this.currentJob || !this.authorized || !this.extranonce1) return;
        const ex2 = makeExtranonce2(this.extranonce2Size, this.extranonceCounter++);
        const work = await buildWork(this.currentJob, this.extranonce1, ex2, this.difficulty);
        this.emit("work", work);
      } catch (e) { this.log("Could not prepare pool job: " + e.message); }
    }
    submitShare(share) {
      if (!this.authorized) throw new Error("Worker is not authorized");
      const id = this.send("mining.submit", [this.workerName, share.jobId, share.extranonce2, share.ntime, share.nonce]);
      this.pending.set(id, "submit");
    }
    disconnect() {
      if (this.ws) { try { this.ws.close(); } catch (_) {} }
      this.ws = null; this.connected = false; this.authorized = false; this.currentJob = null;
      this.emit("state", "disconnected");
    }
  }

  root.WyattStratum = { StratumClient, sha256d, buildWork, difficultyToTarget, hashMeetsTarget, hexToBytes, bytesToHex };
})(window);
