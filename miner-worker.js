let running=false,total=0,started=0,nonce=0;
function hexBytes(s){if(!/^(?:[0-9a-fA-F]{2})+$/.test(s))throw Error("Invalid hexadecimal data");return Uint8Array.from(s.match(/.{2}/g),x=>parseInt(x,16));}
function meetsTarget(hash,targetHex){const t=hexBytes(targetHex);for(let i=0;i<32;i++){const a=hash[31-i],b=t[i];if(a<b)return true;if(a>b)return false;}return true;}
async function sha(data){return new Uint8Array(await crypto.subtle.digest("SHA-256",data));}
async function doubleSha(data){return await sha(await sha(data));}
self.onmessage=async e=>{
 const m=e.data;
 if(m.type==="stop"){running=false;return;}
 if(m.type!=="start")return;
 try{
  const base=hexBytes(m.header),target=hexBytes(m.target);
  if(base.length!==80)throw Error("Bitcoin block headers must be exactly 80 bytes.");
  if(target.length!==32)throw Error("Target must be exactly 32 bytes.");
  nonce=m.startNonce>>>0;total=0;started=performance.now();running=true;
  const batch=Math.max(32,Math.min(1024,Number(m.batchSize)||256));
  while(running){
   const count=Math.min(batch,0x100000000-nonce);
   for(let j=0;j<count&&running;j++){
    const h=base.slice(),n=nonce+j;
    h[76]=n&255;h[77]=(n>>>8)&255;h[78]=(n>>>16)&255;h[79]=(n>>>24)&255;
    const digest=await doubleSha(h);total++;
    if(meetsTarget(digest,m.target)){
     running=false;
     self.postMessage({type:"found",nonce:n,hash:Array.from(digest).reverse().map(x=>x.toString(16).padStart(2,"0")).join(""),total,elapsed:performance.now()-started});
     break;
    }
   }
   nonce+=count;
   self.postMessage({type:"progress",nonce:nonce>>>0,total,elapsed:performance.now()-started,hashrate:total/Math.max((performance.now()-started)/1000,.001)});
   if(!running)break;
   if(nonce>=0x100000000){running=false;self.postMessage({type:"exhausted",total,elapsed:performance.now()-started});break;}
   await new Promise(r=>setTimeout(r,0));
  }
 }catch(err){running=false;self.postMessage({type:"error",message:err.message});}
};