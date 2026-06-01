# QuickEdit Studio

## Stack
- React 18 + Vite 5
- No CSS framework — inline styles only, dark theme (#080808 bg, #E8FF00 accent)
- No backend — Vercel serverless for TinyPNG proxy only (`/api/compress.js`)

## APIs (keys already in canvasTools.js)
- remove.bg — background removal
- Clipdrop — object cleanup / inpainting
- TinyPNG — smart compress (via /api/compress proxy, CORS workaround)
- Google Cloud Vision — OCR, label detection, object localization

## Architecture
- `src/App.jsx` — root, all state lives here
- `src/components/` — CropPanel, CleanupPanel, PreviewCanvas, UploadZone, ExportPanel, Tooltip, StatusToast, VisionResultPanel
- `src/hooks/useFileHandler.js` — File System Access API wrapper
- `src/utils/canvasTools.js` — all API calls + canvas filters
- `src/utils/download.js` — format conversion + blob download
- `api/compress.js` — Vercel serverless TinyPNG proxy

## Deploy
- Live: https://quickedit-studio.vercel.app
- Project ID: prj_nC5qfGa1rXy56vAANo97Ziuvgh3t
- Team ID: team_d8Pyzw0HVWM9g2r0C1G720wh
- Deploy: `vercel --prod`
- After deploy, alias must be reassigned: `vercel alias set <deploy-url> quickedit-studio.vercel.app`

## Rules
- NEVER use localStorage — not supported in this environment
- All canvas tools return a blob URL (URL.createObjectURL)
- isPainting in CleanupPanel MUST be useRef not useState (stale closure)
- UploadZone onDrop must pass e.dataTransfer.files[0] not e.dataTransfer
- PreviewCanvas busy prop (not processing)
- Every component uses named export: `export function X`
- App.jsx uses default export: `export default function App`
