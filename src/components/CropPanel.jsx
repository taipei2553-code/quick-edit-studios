import{useState,useRef,useCallback,useEffect}from'react';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export function CropPanel({src,onSubmit,onCancel}){
  const containerRef=useRef();const imgRef=useRef();
  const[sel,setSel]=useState(null);const[dragging,setDragging]=useState(false);const[origin,setOrigin]=useState(null);const[lockedRatio,setLocked]=useState(null);const[imgLoaded,setLoaded]=useState(false);
  const getBounds=useCallback(()=>{const img=imgRef.current;if(!img||!img.complete)return null;const cr=containerRef.current.getBoundingClientRect();const ir=img.getBoundingClientRect();return{left:ir.left-cr.left,top:ir.top-cr.top,w:ir.width,h:ir.height,sx:img.naturalWidth/ir.width,sy:img.naturalHeight/ir.height,iw:img.naturalWidth,ih:img.naturalHeight};},[]);
  const toNat=useCallback((cx,cy)=>{const b=getBounds();if(!b)return null;return{x:clamp(cx-b.left,0,b.w)*b.sx,y:clamp(cy-b.top,0,b.h)*b.sy};},[getBounds]);
  const getPos=e=>{const cr=containerRef.current.getBoundingClientRect();const s=e.touches?e.touches[0]:e;return{cx:s.clientX-cr.left,cy:s.clientY-cr.top};};
  const onDown=useCallback(e=>{e.preventDefault();const{cx,cy}=getPos(e);const nat=toNat(cx,cy);if(!nat)return;setDragging(true);setOrigin(nat);setSel({x:nat.x,y:nat.y,w:0,h:0});},[toNat]);
  const onMove=useCallback(e=>{if(!dragging||!origin)return;e.preventDefault();const{cx,cy}=getPos(e);const nat=toNat(cx,cy);if(!nat)return;const b=getBounds();if(!b)return;let dx=nat.x-origin.x,dy=nat.y-origin.y;if(lockedRatio){const r=lockedRatio.w/lockedRatio.h;if(Math.abs(dx)/r>Math.abs(dy)){dy=(Math.abs(dx)/r)*Math.sign(dy||1);}else{dx=Math.abs(dy)*r*Math.sign(dx||1);}}const x=clamp(dx>=0?origin.x:origin.x+dx,0,b.iw);const y=clamp(dy>=0?origin.y:origin.y+dy,0,b.ih);setSel({x,y,w:Math.min(Math.abs(dx),b.iw-x),h:Math.min(Math.abs(dy),b.ih-y)});},[dragging,origin,toNat,getBounds,lockedRatio]);
  const onUp=useCallback(()=>setDragging(false),[]);
  useEffect(()=>{window.addEventListener('mousemove',onMove);window.addEventListener('mouseup',onUp);window.addEventListener('touchmove',onMove,{passive:false});window.addEventListener('touchend',onUp);return()=>{window.removeEventListener('mousemove',onMove);window.removeEventListener('mouseup',onUp);window.removeEventListener('touchmove',onMove);window.removeEventListener('touchend',onUp);};},[onMove,onUp]);
  const snapRatio=(rw,rh)=>{setLocked({w:rw,h:rh});const b=getBounds();if(!b)return;const ratio=rw/rh;let sw,sh;if(b.iw/b.ih>ratio){sh=b.ih;sw=Math.round(sh*ratio);}else{sw=b.iw;sh=Math.round(sw/ratio);}setSel({x:Math.round((b.iw-sw)/2),y:Math.round((b.ih-sh)/2),w:sw,h:sh});};
  const hasSelection=sel&&sel.w>4&&sel.h>4;
  const screenSel=()=>{if(!sel||!imgLoaded)return null;const b=getBounds();if(!b)return null;return{sx:sel.x/b.sx+b.left,sy:sel.y/b.sy+b.top,sw:sel.w/b.sx,sh:sel.h/b.sy};};
  const ss=screenSel();
  const RATIOS=[{l:'Free',rw:null,rh:null},{l:'1:1',rw:1,rh:1},{l:'4:3',rw:4,rh:3},{l:'3:4',rw:3,rh:4},{l:'16:9',rw:16,rh:9},{l:'9:16',rw:9,rh:16},{l:'3:2',rw:3,rh:2},{l:'2:3',rw:2,rh:3}];
  const bs=active=>({background:active?'#E8FF00':'#111',color:active?'#080808':'#888',border:'1px solid #222',borderRadius:5,padding:'5px 10px',fontSize:11,fontFamily:'DM Mono,monospace',cursor:'pointer'});
  return(<div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',minHeight:0}}>
    <div style={{padding:'8px 14px',borderBottom:'1px solid #1a1a1a',display:'flex',gap:6,alignItems:'center',flexShrink:0,flexWrap:'wrap'}}>
      <span style={{color:'#555',fontSize:12,fontFamily:'DM Mono,monospace',marginRight:2}}>Ratio:</span>
      {RATIOS.map(({l,rw,rh})=>{const active=rw===null?lockedRatio===null:lockedRatio?.w===rw&&lockedRatio?.h===rh;return(<button key={l} style={bs(active)} onClick={()=>rw===null?setLocked(null):snapRatio(rw,rh)}>{l}</button>);})}
      {hasSelection&&<span style={{marginLeft:6,fontSize:11,color:'#E8FF00',fontFamily:'DM Mono,monospace'}}>{Math.round(sel.w)} × {Math.round(sel.h)}</span>}
      <div style={{marginLeft:'auto',display:'flex',gap:8}}>
        <button onClick={onCancel} style={{background:'#111',color:'#555',border:'1px solid #222',borderRadius:5,padding:'6px 14px',fontSize:13,cursor:'pointer',fontFamily:'DM Mono,monospace'}}>Cancel</button>
        <button onClick={()=>hasSelection&&onSubmit(Math.round(sel.x),Math.round(sel.y),Math.round(sel.w),Math.round(sel.h))} disabled={!hasSelection} style={{background:hasSelection?'#E8FF00':'#222',color:hasSelection?'#080808':'#555',border:'none',borderRadius:5,padding:'6px 14px',fontSize:13,fontWeight:700,cursor:hasSelection?'pointer':'default',fontFamily:'DM Mono,monospace'}}>✂ Crop</button>
      </div>
    </div>
    <div ref={containerRef} onMouseDown={onDown} onTouchStart={onDown} style={{flex:1,position:'relative',overflow:'hidden',background:'#0a0a0a',cursor:'crosshair',userSelect:'none',touchAction:'none',minHeight:0}}>
      <img ref={imgRef} src={src} onLoad={()=>setLoaded(true)} draggable={false} alt="Crop" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'}}/>
      {ss&&hasSelection&&(()=>{const{sx,sy,sw,sh}=ss;const ov={position:'absolute',background:'rgba(0,0,0,0.6)',pointerEvents:'none'};return(<><div style={{...ov,left:0,top:0,right:0,height:sy}}/><div style={{...ov,left:0,top:sy+sh,right:0,bottom:0}}/><div style={{...ov,left:0,top:sy,width:sx,height:sh}}/><div style={{...ov,left:sx+sw,top:sy,right:0,height:sh}}/><div style={{position:'absolute',left:sx,top:sy,width:sw,height:sh,border:'2px solid #E8FF00',pointerEvents:'none',boxSizing:'border-box'}}>{[1,2].map(i=><div key={'v'+i} style={{position:'absolute',left:`${i*33.33}%`,top:0,bottom:0,width:1,background:'rgba(232,255,0,0.2)',pointerEvents:'none'}}/>)}{[1,2].map(i=><div key={'h'+i} style={{position:'absolute',top:`${i*33.33}%`,left:0,right:0,height:1,background:'rgba(232,255,0,0.2)',pointerEvents:'none'}}/>)}{[[-4,-4],[undefined,-4],[-4,undefined],[undefined,undefined]].map(([l,t],i)=><div key={i} style={{position:'absolute',left:l!==undefined?l:undefined,right:l===undefined?-4:undefined,top:t!==undefined?t:undefined,bottom:t===undefined?-4:undefined,width:10,height:10,background:'#E8FF00',borderRadius:2,pointerEvents:'none'}}/>)}</div></>);})()}
      {!hasSelection&&imgLoaded&&<div style={{position:'absolute',bottom:14,left:'50%',transform:'translateX(-50%)',background:'#11111199',color:'#555',padding:'4px 12px',borderRadius:4,fontSize:12,fontFamily:'DM Mono,monospace',pointerEvents:'none',whiteSpace:'nowrap'}}>Drag to select area · or pick a ratio above</div>}
    </div>
  </div>);
}
