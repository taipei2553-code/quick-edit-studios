export function formatBytes(b){if(!b)return'0 B';if(b<1024)return`${b} B`;if(b<1048576)return`${(b/1024).toFixed(1)} KB`;return`${(b/1048576).toFixed(2)} MB`;}
export function getExtension(mime,format){return({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[format||mime]||'png';}
