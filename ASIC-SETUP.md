# ASIC connection and hardware integration notes

## Current status
WYATT BTC MINER Build 1.3 provides the integration path and operational instructions, not a universal ASIC driver. ASIC models expose different APIs and firmware interfaces. The browser cannot safely or universally configure them.

## Recommended real-mining path
1. Identify the exact ASIC manufacturer and model.
2. Read the manufacturer's official setup guide.
3. Create a worker in a reputable mining pool and copy the pool's official Stratum TCP URL, worker format, and worker password.
4. Configure the ASIC itself with those details using its supported interface.
5. Confirm the ASIC reports hashing and that the pool dashboard records accepted shares.
6. Compare pool-reported hashrate and accepted/rejected shares with the miner's local status.

Do not put wallet recovery phrases or private keys into the miner. Pool worker credentials are not wallet credentials.

## Browser limitation
The pool page can connect only to a pool's documented secure WebSocket endpoint (wss://). Standard Stratum V1 commonly uses raw TCP (stratum+tcp://), which browser JavaScript cannot open. Do not convert a TCP URL to wss:// by guessing. A gateway would need to be deliberately configured and secured for the exact pool protocol.

## Model-specific dashboard adapter
To add live device telemetry or remote controls, the next change must be designed against the exact ASIC model and its official API. It should use read-only monitoring first (model, firmware, temperature, fan, hashrate, pool status). Any remote configuration or restart feature must require explicit confirmation and use the manufacturer's documented authentication and transport. No generic adapter is included or claimed compatible at this stage.
