import{useState,useCallback}from'react';
import{useFileHandler}from'./hooks/useFileHandler';
import{UploadZone}from'./components/UploadZone';
import{PreviewCanvas}from'./components/PreviewCanvas';
import{ExportPanel}from'./components/ExportPanel';
import{StatusToast}from'./components/StatusToast';
import{CleanupPanel}from'./components/CleanupPanel';
import{CropPanel}from'./components/CropPanel';
import{VisionResultPanel}from'./components/VisionResultPanel';
import{Tooltip}from'./components/Tooltip';
import{applyBrightness,applyContrast,applyBW,applyBlur,applyGrain,applyEnhance,applyWarm,applyHighlights,cropToRatio,cropToSelection,removeBackground,clipdropCleanup,smartCompress,visionOCR,visionLabels,visionObjects,cloudinaryUpscale}from'./utils/canvasTools';
import{downloadBlob,convertToFormat}from'./utils/download';
import{formatBytes,getExtension}from'./utils/fileHelpers';
const NONE='none',CLEANUP='cleanup',CROP='crop';
export default function App(){
  const{file,src,mediaType,openPicker,saveBack,saveAs,loadFile}=useFileHandler();
  const[afterUrl,setAfterUrl]=useState(null);const[history,setHistory]=useState([]);const[busy,setBusy]=useState(false);const[toast,setToast]=useState(null);const[panel,setPanel]=useState(NONE);const[visionRes,setVisionRes]=useState(null);const[compressInfo,setCompressInfo]=useState(null);
  const currentSrc=afterUrl||src;
  const showToast=useCallback((msg,type='error')=>{setToast({msg,type});setTimeout(()=>setToast(null),4000);},[]);
  const pushResult=useCallback(url=>{setHistory(h=>[...h,afterUrl]);setAfterUrl(url);},[afterUrl]);
  const run=useCallback(async fn=>{if(!currentSrc||busy)return;setBusy(true);try{pushResult(await fn(currentSrc));}catch(e){showToast(e.message);}finally{setBusy(false);};},[currentSrc,busy,pushResult,showToast]);
  const undo=useCallback(()=>{setHistory(h=>{if(!h.length)return h;setAfterUrl(h[h.length-1]);return h.slice(0,-1);});},[]);
  const[dragOver,setDragOver]=useState(false);
  const onDrop=useCallback(f=>{loadFile(f);setAfterUrl(null);setHistory([]);setVisionRes(null);setCompressInfo(null);setPanel(NONE);},[loadFile]);
  const handleRootDrop=useCallback(e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f&&f.type.startsWith('image/'))onDrop(f);},[onDrop]);
  const handleDownload=useCallback(async(fmt,q)=>{if(!currentSrc)return;try{downloadBlob(await convertToFormat(currentSrc,fmt,q/100),`quickedit-export.${getExtension(null,fmt)}`);}catch(e){showToast(e.message);}},[currentSrc,showToast]);
  const handleSave=useCallback(async(fmt,q)=>{if(!currentSrc)return;try{const ok=await saveBack(await convertToFormat(currentSrc,fmt,q/100));showToast(ok?'Saved!':'Save failed — try Save As',ok?'ok':'warn');}catch(e){showToast(e.message);}},[currentSrc,saveBack,showToast]);
  const handleSaveAs=useCallback(async(fmt,q)=>{if(!currentSrc)return;try{await saveAs(await convertToFormat(currentSrc,fmt,q/100),fmt);}catch(e){showToast(e.message);}},[currentSrc,saveAs,showToast]);
  const handleCleanup=useCallback(async maskCanvas=>{if(!currentSrc||busy)return;setBusy(true);try{const{url,creditsLeft}=await clipdropCleanup(currentSrc,maskCanvas);pushResult(url);setPanel(NONE);showToast(`Cleanup done · ${creditsLeft} credits left`,'ok');}catch(e){showToast(e.message);}finally{setBusy(false);};},[currentSrc,busy,pushResult,showToast]);
  const handleCrop=useCallback(async(x,y,w,h)=>{if(!currentSrc||busy)return;setBusy(true);try{pushResult(await cropToSelection(currentSrc,x,y,w,h));setPanel(NONE);}catch(e){showToast(e.message);}finally{setBusy(false);};},[currentSrc,busy,pushResult,showToast]);
  const runVision=useCallback(async(type,fn)=>{if(!currentSrc||busy)return;setBusy(true);try{setVisionRes({type,data:await fn(currentSrc)});}catch(e){showToast(e.message);}finally{setBusy(false);};},[currentSrc,busy,showToast]);
  const runCompress=useCallback(async()=>{if(!currentSrc||busy)return;setBusy(true);try{const{url,originalSize,compressedSize,savedPct}=await smartCompress(currentSrc);pushResult(url);setCompressInfo({originalSize,compressedSize,savedPct});}catch(e){showToast(e.message);}finally{setBusy(false);};},[currentSrc,busy,pushResult,showToast]);
  function Btn({onClick,label,title,usefulWhen}){return(<Tooltip title={title} usefulWhen={usefulWhen}><button onClick={onClick} disabled={busy||!src} style={{background:'#111',color:'#fff',border:'1px solid #222',borderRadius:6,padding:'7px 12px',fontSize:13,fontFamily:'DM Mono,monospace',cursor:'pointer',opacity:(busy||!src)?0.4:1,transition:'transform 0.1s',whiteSpace:'nowrap'}} onMouseDown={e=>e.currentTarget.style.transform='scale(0.95)'} onMouseUp={e=>e.currentTarget.style.transform='scale(1)'} onMouseLeave={e=>e.currentTarget.style.transform='scale(1)'}>{label}</button></Tooltip>);}
  const div=<span style={{width:1,background:'#222',alignSelf:'stretch',margin:'0 2px'}}/>;
  return(<div onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDragOver(false);}} onDrop={handleRootDrop} style={{background:'#080808',height:'100dvh',color:'#fff',display:'flex',flexDirection:'column',fontFamily:'Cabinet Grotesk,sans-serif',overflow:'hidden',position:'relative'}}>
    {dragOver&&src&&<div style={{position:'absolute',inset:0,zIndex:100,background:'rgba(8,8,8,0.85)',border:'2px dashed #E8FF00',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}><span style={{fontSize:18,fontWeight:700,color:'#E8FF00',fontFamily:'DM Mono,monospace',letterSpacing:1}}>DROP TO REPLACE</span></div>}
    <header style={{display:'flex',alignItems:'center',gap:12,padding:'10px 16px',borderBottom:'1px solid #1a1a1a',flexShrink:0}}>
      <span style={{fontWeight:800,fontSize:17,letterSpacing:-0.5}}><span style={{color:'#E8FF00'}}>⚡</span> QuickEdit</span>
      <button onClick={openPicker} style={{marginLeft:'auto',background:'#E8FF00',color:'#080808',border:'none',borderRadius:6,padding:'7px 16px',fontWeight:700,fontSize:13,cursor:'pointer',fontFamily:'DM Mono,monospace'}}>Open File</button>
      {file&&<span style={{fontSize:11,color:'#444',fontFamily:'DM Mono,monospace',maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{file.name}</span>}
      {history.length>0&&<button onClick={undo} style={{background:'#111',color:'#888',border:'1px solid #222',borderRadius:6,padding:'7px 12px',fontSize:12,cursor:'pointer',fontFamily:'DM Mono,monospace'}}>↩ Undo</button>}
      {busy&&<span style={{fontSize:12,color:'#E8FF00',fontFamily:'DM Mono,monospace',animation:'pulse 1s infinite'}}>Processing…</span>}
    </header>
    {compressInfo&&<div style={{background:'#0a1a0f',borderBottom:'1px solid #1a3a1f',padding:'7px 16px',display:'flex',gap:14,alignItems:'center',fontSize:12,fontFamily:'DM Mono,monospace',flexShrink:0}}><span style={{color:'#00cc44',fontWeight:700}}>−{compressInfo.savedPct}% saved</span><span style={{color:'#555'}}>{formatBytes(compressInfo.originalSize)} → {formatBytes(compressInfo.compressedSize)}</span><button onClick={()=>setCompressInfo(null)} style={{marginLeft:'auto',background:'none',border:'none',color:'#555',cursor:'pointer',fontSize:18}}>×</button></div>}
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',position:'relative',minHeight:0}}>
      {src?(panel===CLEANUP?<CleanupPanel src={currentSrc} onSubmit={handleCleanup} onCancel={()=>setPanel(NONE)} busy={busy}/>:panel===CROP?<CropPanel src={currentSrc} onSubmit={handleCrop} onCancel={()=>setPanel(NONE)}/>:<PreviewCanvas beforeUrl={src} afterUrl={afterUrl} busy={busy}/>):<UploadZone onFile={onDrop} onPicker={openPicker}/>}
    </div>
    {src&&mediaType==='image'&&panel===NONE&&<div style={{borderTop:'1px solid #1a1a1a',padding:'10px 14px',background:'#080808',flexShrink:0}}>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:7}}>
        <Btn label="✦ Cleanup" title="Erase unwanted objects or people" usefulWhen="removing strangers, blemishes, watermarks" onClick={()=>setPanel(CLEANUP)}/>
        <Btn label="⬇ Compress" title="Reduce file size without visible quality loss" usefulWhen="web sharing, email, saving storage" onClick={runCompress}/>
        <Btn label="⊘ Remove BG" title="Remove background, isolate subject" usefulWhen="product photos, profile pictures, design assets" onClick={()=>run(removeBackground)}/>
        <Btn label="⬆ Upscale" title="AI upscale up to 4× via Cloudinary" usefulWhen="small, pixelated, or low-res images" onClick={()=>run(cloudinaryUpscale)}/>
        {div}
        <Btn label="◈ Read Text" title="Extract all text from image using OCR" usefulWhen="receipts, signs, menus, documents" onClick={()=>runVision('ocr',visionOCR)}/>
        <Btn label="◈ Labels" title="Auto-identify what's in the image" usefulWhen="auto-tagging, understanding content" onClick={()=>runVision('labels',visionLabels)}/>
        <Btn label="◈ Objects" title="Locate and name specific objects" usefulWhen="scene analysis, inventory photos" onClick={()=>runVision('objects',visionObjects)}/>
      </div>
      <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
        <Btn label="Enhance" title="Auto-level colors for better contrast" usefulWhen="flat, dull, washed-out photos" onClick={()=>run(applyEnhance)}/>
        <Btn label="Brightness" title="Make image lighter overall" usefulWhen="underexposed or dark photos" onClick={()=>run(applyBrightness)}/>
        <Btn label="Contrast" title="Increase separation between light and dark" usefulWhen="flat, low-contrast photos" onClick={()=>run(applyContrast)}/>
        <Btn label="Highlights" title="Recover blown-out bright areas" usefulWhen="overexposed skies, windows" onClick={()=>run(applyHighlights)}/>
        <Btn label="Warm" title="Add golden warm tones" usefulWhen="portraits, food, sunsets" onClick={()=>run(applyWarm)}/>
        <Btn label="B&W" title="Convert to black and white" usefulWhen="artistic shots, removing distracting color" onClick={()=>run(applyBW)}/>
        <Btn label="Blur" title="Soften the entire image" usefulWhen="background blur, hiding details" onClick={()=>run(applyBlur)}/>
        <Btn label="Grain" title="Add film-like grain texture" usefulWhen="vintage aesthetic, artistic portraits" onClick={()=>run(applyGrain)}/>
        {div}
        <Btn label="✂ Crop" title="Drag to select any area, or snap to ratio" usefulWhen="removing borders, framing subject, changing aspect ratio" onClick={()=>setPanel(CROP)}/>
        {div}
        <Btn label="1:1" title="Quick-crop to square" usefulWhen="Instagram posts, profile pictures" onClick={()=>run(s=>cropToRatio(s,{w:1,h:1}))}/>
        <Btn label="16:9" title="Quick-crop to widescreen" usefulWhen="YouTube thumbnails, wallpapers" onClick={()=>run(s=>cropToRatio(s,{w:16,h:9}))}/>
        <Btn label="4:3" title="Quick-crop to standard photo" usefulWhen="presentations, prints" onClick={()=>run(s=>cropToRatio(s,{w:4,h:3}))}/>
        <Btn label="9:16" title="Quick-crop to portrait / Reels" usefulWhen="Instagram Reels, TikTok, Stories" onClick={()=>run(s=>cropToRatio(s,{w:9,h:16}))}/>
      </div>
    </div>}
    {afterUrl&&panel===NONE&&<ExportPanel onDownload={handleDownload} onSave={handleSave} onSaveAs={handleSaveAs}/>}
    {visionRes&&<VisionResultPanel result={visionRes} onClose={()=>setVisionRes(null)}/>}
    {toast&&<StatusToast message={toast.msg} type={toast.type}/>}
    <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Cabinet+Grotesk:wght@400;700;800&display=swap');`}</style>
  </div>
  );
}
