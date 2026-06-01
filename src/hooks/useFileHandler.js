import{useState,useCallback,useRef}from'react';
export function useFileHandler(){
  const[file,setFile]=useState(null);const[src,setSrc]=useState(null);const[mediaType,setMedia]=useState(null);const fh=useRef(null);
  const loadFile=useCallback(f=>{if(!f)return;setSrc(URL.createObjectURL(f));setFile(f);setMedia(f.type.startsWith('video')?'video':'image');},[]);
  const openPicker=useCallback(async()=>{if(window.showOpenFilePicker){try{const[h]=await window.showOpenFilePicker({types:[{description:'Images',accept:{'image/*':['.png','.jpg','.jpeg','.webp','.gif','.bmp']}}]});fh.current=h;loadFile(await h.getFile());return;}catch(e){if(e.name==='AbortError')return;}}const i=document.createElement('input');i.type='file';i.accept='image/*,video/*';i.onchange=e=>loadFile(e.target.files[0]);i.click();},[loadFile]);
  const saveBack=useCallback(async url=>{const blob=await fetch(url).then(r=>r.blob());if(fh.current){try{const w=await fh.current.createWritable();await w.write(blob);await w.close();return true;}catch(e){if(e.name==='AbortError')return false;}}return false;},[]);
  const saveAs=useCallback(async(url,mimeType='image/png')=>{const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[mimeType]||'png';const blob=await fetch(url).then(r=>r.blob());if(window.showSaveFilePicker){try{const h=await window.showSaveFilePicker({suggestedName:`quickedit-export.${ext}`,types:[{description:'Image',accept:{[mimeType]:[`.${ext}`]}}]});const w=await h.createWritable();await w.write(blob);await w.close();return true;}catch(e){if(e.name==='AbortError')return false;}}return false;},[]);
  return{file,src,mediaType,openPicker,saveBack,saveAs,loadFile,fileHandleRef:fh};
}
