const CLIPDROP_KEY=import.meta.env.VITE_CLIPDROP_KEY;
const RBG_KEY=import.meta.env.VITE_RBG_KEY;
const VISION_KEY=import.meta.env.VITE_VISION_KEY;
const CLD_CLOUD=import.meta.env.VITE_CLD_CLOUD;
const CLD_KEY=import.meta.env.VITE_CLD_KEY;
const CLD_SECRET=import.meta.env.VITE_CLD_SECRET;
export async function srcToBlob(src){return(await fetch(src)).blob();}
async function blobToBase64(blob){return new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(blob);});}
function loadImage(src){return new Promise((res,rej)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>res(img);img.onerror=rej;img.src=src;});}
function blobUrl(blob){return URL.createObjectURL(blob);}
async function applyCanvasFilter(src,fn){const img=await loadImage(src);const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const id=ctx.getImageData(0,0,c.width,c.height);fn(id.data);ctx.putImageData(id,0,0);return new Promise(res=>c.toBlob(b=>res(blobUrl(b)),'image/png'));}
export async function applyBrightness(src,a=30){return applyCanvasFilter(src,d=>{for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]+a);d[i+1]=Math.min(255,d[i+1]+a);d[i+2]=Math.min(255,d[i+2]+a);}});}
export async function applyContrast(src,f=1.4){return applyCanvasFilter(src,d=>{const ic=128*(1-f);for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,Math.max(0,d[i]*f+ic));d[i+1]=Math.min(255,Math.max(0,d[i+1]*f+ic));d[i+2]=Math.min(255,Math.max(0,d[i+2]*f+ic));}});}
export async function applyBW(src){return applyCanvasFilter(src,d=>{for(let i=0;i<d.length;i+=4){const g=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];d[i]=d[i+1]=d[i+2]=g;}});}
export async function applyBlur(src,r=4){const img=await loadImage(src);const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.filter=`blur(${r}px)`;ctx.drawImage(img,0,0);return new Promise(res=>c.toBlob(b=>res(blobUrl(b)),'image/png'));}
export async function applyGrain(src,n=25){return applyCanvasFilter(src,d=>{for(let i=0;i<d.length;i+=4){const v=(Math.random()-.5)*n*2;d[i]=Math.min(255,Math.max(0,d[i]+v));d[i+1]=Math.min(255,Math.max(0,d[i+1]+v));d[i+2]=Math.min(255,Math.max(0,d[i+2]+v));}});}
export async function applyEnhance(src){return applyCanvasFilter(src,d=>{let rn=255,gn=255,bn=255,rx=0,gx=0,bx=0;for(let i=0;i<d.length;i+=4){rn=Math.min(rn,d[i]);rx=Math.max(rx,d[i]);gn=Math.min(gn,d[i+1]);gx=Math.max(gx,d[i+1]);bn=Math.min(bn,d[i+2]);bx=Math.max(bx,d[i+2]);}for(let i=0;i<d.length;i+=4){d[i]=rx>rn?((d[i]-rn)/(rx-rn))*255:d[i];d[i+1]=gx>gn?((d[i+1]-gn)/(gx-gn))*255:d[i+1];d[i+2]=bx>bn?((d[i+2]-bn)/(bx-bn))*255:d[i+2];}});}
export async function applyWarm(src){return applyCanvasFilter(src,d=>{for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]+20);d[i+1]=Math.min(255,d[i+1]+8);d[i+2]=Math.max(0,d[i+2]-15);}});}
export async function applyHighlights(src){return applyCanvasFilter(src,d=>{for(let i=0;i<d.length;i+=4){const b=(d[i]+d[i+1]+d[i+2])/3;if(b>180){const f=1-((b-180)/75)*0.35;d[i]=Math.round(d[i]*f);d[i+1]=Math.round(d[i+1]*f);d[i+2]=Math.round(d[i+2]*f);}}});}
export async function cropToRatio(src,ratio){const img=await loadImage(src);const iw=img.naturalWidth,ih=img.naturalHeight,tr=ratio.w/ratio.h,sr=iw/ih;let sx=0,sy=0,sw=iw,sh=ih;if(sr>tr){sw=Math.round(ih*tr);sx=Math.round((iw-sw)/2);}else{sh=Math.round(iw/tr);sy=Math.round((ih-sh)/2);}const c=document.createElement('canvas');c.width=sw;c.height=sh;c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,sw,sh);return new Promise(res=>c.toBlob(b=>res(blobUrl(b)),'image/png'));}
export async function cropToSelection(src,sx,sy,sw,sh){const img=await loadImage(src);const c=document.createElement('canvas');c.width=sw;c.height=sh;c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,sw,sh);return new Promise(res=>c.toBlob(b=>res(blobUrl(b)),'image/png'));}
export async function removeBackground(src){const blob=await srcToBlob(src);const form=new FormData();form.append('image_file',blob,'image.png');form.append('size','auto');const resp=await fetch('https://api.remove.bg/v1.0/removebg',{method:'POST',headers:{'X-Api-Key':RBG_KEY},body:form});if(!resp.ok){const t=await resp.text();throw new Error(`remove.bg: ${resp.status} — ${t}`);}return blobUrl(await resp.blob());}
export async function clipdropCleanup(src,maskCanvas){const imgBlob=await srcToBlob(src);const maskBlob=await new Promise(res=>maskCanvas.toBlob(b=>res(b),'image/png'));const form=new FormData();form.append('image_file',imgBlob,'image.png');form.append('mask_file',maskBlob,'mask.png');const resp=await fetch('https://clipdrop-api.co/cleanup/v1',{method:'POST',headers:{'x-api-key':CLIPDROP_KEY},body:form});if(!resp.ok){const t=await resp.text();throw new Error(`Clipdrop: ${resp.status} — ${t}`);}return{url:blobUrl(await resp.blob()),creditsLeft:resp.headers.get('x-remaining-credits')?? '?'};}
export async function smartCompress(src){const imgBlob=await srcToBlob(src);const resp=await fetch('/api/compress',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:imgBlob});if(!resp.ok){let msg=`Compress failed (${resp.status})`;try{const j=await resp.json();msg=j.error||msg;}catch(_){}throw new Error(msg);}return{url:blobUrl(await resp.blob()),originalSize:parseInt(resp.headers.get('x-original-size')||'0'),compressedSize:parseInt(resp.headers.get('x-compressed-size')||'0'),savedPct:parseInt(resp.headers.get('x-saved-ratio')||'0')};}
async function callVision(src,ft){const blob=await srcToBlob(src);const b64=await blobToBase64(blob);const resp=await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${VISION_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requests:[{image:{content:b64},features:[{type:ft,maxResults:30}]}]})});if(!resp.ok){const j=await resp.json().catch(()=>({}));throw new Error(`Vision: ${resp.status} — ${j?.error?.message||'unknown'}`);}const data=await resp.json();if(data.responses?.[0]?.error)throw new Error(`Vision: ${data.responses[0].error.message}`);return data.responses?.[0]??{};}
export async function visionOCR(src){const r=await callVision(src,'TEXT_DETECTION');return r.fullTextAnnotation?.text||r.textAnnotations?.[0]?.description||'';}
export async function visionLabels(src){const r=await callVision(src,'LABEL_DETECTION');return(r.labelAnnotations||[]).map(a=>({label:a.description,score:a.score}));}
export async function visionObjects(src){const r=await callVision(src,'OBJECT_LOCALIZATION');return(r.localizedObjectAnnotations||[]).map(a=>({label:a.name,score:a.score}));}
async function sha1hex(str){const buf=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(str));return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');}
export async function cloudinaryUpscale(src){
  const blob=await srcToBlob(src);
  const ts=Math.floor(Date.now()/1000);
  const sig=await sha1hex(`timestamp=${ts}${CLD_SECRET}`);
  const fd=new FormData();
  fd.append('file',blob,'image.png');
  fd.append('timestamp',String(ts));
  fd.append('api_key',CLD_KEY);
  fd.append('signature',sig);
  const up=await fetch(`https://api.cloudinary.com/v1_1/${CLD_CLOUD}/image/upload`,{method:'POST',body:fd});
  if(!up.ok){const t=await up.text();throw new Error(`Cloudinary upload: ${up.status} — ${t}`);}
  const{public_id,format}=await up.json();
  const upscaleUrl=`https://res.cloudinary.com/${CLD_CLOUD}/image/upload/e_upscale/${public_id}.${format||'png'}`;
  const r=await fetch(upscaleUrl);
  if(!r.ok)throw new Error(`Cloudinary upscale failed (${r.status}) — check your plan supports e_upscale`);
  return blobUrl(await r.blob());
}
