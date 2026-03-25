import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useProjectStore, MosaicLayer } from '../store/projectStore';
import { ArrowLeft, Play, Pause, Download, Settings, Layers, Trash2, Plus, Save, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Move, Link, Unlink, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Editor() {
  const { t } = useTranslation();
  const { videoUrl, clearProject, layers, addLayer, updateLayer, removeLayer, selectedLayerId, selectLayer, saveProject, projectName, setProjectName } = useProjectStore();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShiftPressed, setIsShiftPressed] = useState(false);
  const [isRatioLocked, setIsRatioLocked] = useState(false);
  const [videoDimensions, setVideoDimensions] = useState({ width: 16, height: 9 });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Shift') setIsShiftPressed(true); };
    const handleKeyUp = (e: KeyboardEvent) => { if (e.key === 'Shift') setIsShiftPressed(false); };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Auto-save on exit
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (videoUrl) {
        saveProject();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // Also save when component unmounts (e.g., navigating back)
      if (videoUrl) {
        saveProject();
      }
    };
  }, [videoUrl, saveProject, layers, projectName]);

  const handleSaveAndExit = async () => {
    if (projectName && canvasRef.current) {
      // Generate thumbnail
      const thumbnailCanvas = document.createElement('canvas');
      thumbnailCanvas.width = 320;
      thumbnailCanvas.height = 180;
      const tCtx = thumbnailCanvas.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(canvasRef.current, 0, 0, 320, 180);
        const thumbnail = thumbnailCanvas.toDataURL('image/jpeg', 0.5);
        await saveProject(thumbnail);
      } else {
        await saveProject();
      }
    }
    clearProject();
  };

  // Handle video play/pause
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  // Render loop
  useEffect(() => {
    let animationFrameId: number;
    
    const renderFrame = () => {
      if (videoRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          // Draw video frame
          ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
          
          // Draw mosaic layers
          layers.forEach(layer => {
            // Apply mosaic effect (simplified for now)
            ctx.save();
            ctx.globalAlpha = layer.opacity / 100;
            
            // Basic pixelation logic
            const size = layer.size || 10;
            const w = layer.width;
            const h = layer.height;
            const x = layer.x;
            const y = layer.y;
            
            if (layer.type === 'blur') {
              ctx.filter = `blur(${layer.softness || 10}px)`;
              ctx.drawImage(canvasRef.current, x, y, w, h, x, y, w, h);
            } else if (layer.type === 'circle') {
              // Circle pixelation
              ctx.beginPath();
              ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
              ctx.clip();
              
              const tempCanvas = document.createElement('canvas');
              tempCanvas.width = w / size;
              tempCanvas.height = h / size;
              const tempCtx = tempCanvas.getContext('2d');
              if (tempCtx) {
                tempCtx.drawImage(canvasRef.current, x, y, w, h, 0, 0, tempCanvas.width, tempCanvas.height);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, x, y, w, h);
              }
            } else {
              // Square Pixelation
              const tempCanvas = document.createElement('canvas');
              tempCanvas.width = w / size;
              tempCanvas.height = h / size;
              const tempCtx = tempCanvas.getContext('2d');
              if (tempCtx) {
                tempCtx.drawImage(canvasRef.current, x, y, w, h, 0, 0, tempCanvas.width, tempCanvas.height);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, x, y, w, h);
              }
            }

            // Apply tint if not default black
            if (layer.tint && layer.tint !== '#000000') {
              ctx.fillStyle = layer.tint;
              ctx.globalCompositeOperation = 'source-atop';
              ctx.fillRect(x, y, w, h);
              ctx.globalCompositeOperation = 'source-over';
            }
            
            // Draw selection border if selected
            if (layer.id === selectedLayerId) {
              ctx.strokeStyle = '#6366f1'; // indigo-500
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 5]);
              ctx.strokeRect(x, y, w, h);
              
              // Draw resize handles
              ctx.setLineDash([]);
              ctx.fillStyle = '#6366f1'; // indigo-500
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              const handleRadius = 8;
              
              const drawHandle = (hx: number, hy: number) => {
                ctx.beginPath();
                ctx.arc(hx, hy, handleRadius, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              };
              
              drawHandle(x, y); // TL
              drawHandle(x + w, y); // TR
              drawHandle(x, y + h); // BL
              drawHandle(x + w, y + h); // BR
            }
            
            ctx.restore();
          });
        }
      }
      animationFrameId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
    return () => cancelAnimationFrame(animationFrameId);
  }, [layers, selectedLayerId]);

  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    type: 'move' | 'tl' | 'tr' | 'bl' | 'br' | null;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
    aspectRatio: number;
  }>({ isDragging: false, type: null, offsetX: 0, offsetY: 0, startX: 0, startY: 0, startW: 0, startH: 0, aspectRatio: 1 });

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    
    // Calculate the actual rendered size of the canvas content due to object-fit: contain
    const canvasAspect = canvas.width / canvas.height;
    const rectAspect = rect.width / rect.height;
    
    let renderedWidth = rect.width;
    let renderedHeight = rect.height;
    let offsetX = 0;
    let offsetY = 0;
    
    if (canvasAspect > rectAspect) {
      // Canvas is wider than container, so it's letterboxed top/bottom
      renderedHeight = rect.width / canvasAspect;
      offsetY = (rect.height - renderedHeight) / 2;
    } else {
      // Canvas is taller than container, so it's pillarboxed left/right
      renderedWidth = rect.height * canvasAspect;
      offsetX = (rect.width - renderedWidth) / 2;
    }
    
    const scaleX = canvas.width / renderedWidth;
    const scaleY = canvas.height / renderedHeight;
    
    return {
      x: (e.clientX - rect.left - offsetX) * scaleX,
      y: (e.clientY - rect.top - offsetY) * scaleY
    };
  };

  // Handle canvas click for selection
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (err) {
      console.warn("Could not set pointer capture", err);
    }
    const { x, y } = getPointerPos(e);
    
    // Check handles of selected layer first
    if (selectedLayerId) {
      const selectedLayer = layers.find(l => l.id === selectedLayerId);
      if (selectedLayer) {
        const handleSize = 30; // larger hit area for touch
        const { x: lx, y: ly, width: lw, height: lh } = selectedLayer;
        const aspectRatio = lw / lh;
        
        const initDrag = (type: 'tl' | 'tr' | 'bl' | 'br') => {
          setDragState({
            isDragging: true, type, offsetX: 0, offsetY: 0,
            startX: lx, startY: ly, startW: lw, startH: lh, aspectRatio
          });
        };

        if (Math.abs(x - lx) < handleSize && Math.abs(y - ly) < handleSize) { initDrag('tl'); return; }
        if (Math.abs(x - (lx + lw)) < handleSize && Math.abs(y - ly) < handleSize) { initDrag('tr'); return; }
        if (Math.abs(x - lx) < handleSize && Math.abs(y - (ly + lh)) < handleSize) { initDrag('bl'); return; }
        if (Math.abs(x - (lx + lw)) < handleSize && Math.abs(y - (ly + lh)) < handleSize) { initDrag('br'); return; }
      }
    }
    
    // Find clicked layer
    const clickedLayer = [...layers].reverse().find(l => 
      x >= l.x && x <= l.x + l.width &&
      y >= l.y && y <= l.y + l.height
    );
    
    if (clickedLayer) {
      selectLayer(clickedLayer.id);
      setDragState({
        isDragging: true, type: 'move',
        offsetX: x - clickedLayer.x, offsetY: y - clickedLayer.y,
        startX: clickedLayer.x, startY: clickedLayer.y,
        startW: clickedLayer.width, startH: clickedLayer.height,
        aspectRatio: clickedLayer.width / clickedLayer.height
      });
    } else {
      selectLayer(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState.isDragging || !selectedLayerId || !dragState.type) return;
    
    const { x, y } = getPointerPos(e);
    
    if (dragState.type === 'move') {
      updateLayer(selectedLayerId, {
        x: x - dragState.offsetX,
        y: y - dragState.offsetY
      });
    } else {
      let newW = dragState.startW;
      let newH = dragState.startH;
      let newX = dragState.startX;
      let newY = dragState.startY;
      
      const dx = x - (dragState.type.includes('l') ? dragState.startX : dragState.startX + dragState.startW);
      const dy = y - (dragState.type.includes('t') ? dragState.startY : dragState.startY + dragState.startH);
      
      if (dragState.type === 'br') {
        newW = dragState.startW + dx;
        newH = dragState.startH + dy;
        if (e.shiftKey) newH = newW / dragState.aspectRatio;
      } else if (dragState.type === 'tr') {
        newW = dragState.startW + dx;
        newH = dragState.startH - dy;
        if (e.shiftKey) newH = newW / dragState.aspectRatio;
        newY = dragState.startY + dragState.startH - newH;
      } else if (dragState.type === 'bl') {
        newW = dragState.startW - dx;
        newH = dragState.startH + dy;
        if (e.shiftKey) newH = newW / dragState.aspectRatio;
        newX = dragState.startX + dragState.startW - newW;
      } else if (dragState.type === 'tl') {
        newW = dragState.startW - dx;
        newH = dragState.startH - dy;
        if (e.shiftKey) newH = newW / dragState.aspectRatio;
        newX = dragState.startX + dragState.startW - newW;
        newY = dragState.startY + dragState.startH - newH;
      }
      
      // Minimum size
      if (newW < 20) {
        newW = 20;
        if (dragState.type.includes('l')) newX = dragState.startX + dragState.startW - 20;
      }
      if (newH < 20) {
        newH = 20;
        if (dragState.type.includes('t')) newY = dragState.startY + dragState.startH - 20;
      }
      
      updateLayer(selectedLayerId, { x: newX, y: newY, width: newW, height: newH });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (err) {
      console.warn("Could not release pointer capture", err);
    }
    setDragState(prev => ({ ...prev, isDragging: false, type: null }));
  };

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportResolution, setExportResolution] = useState<'original' | '420p' | '720p' | '1080p' | '2k'>('original');
  const [exportFps, setExportFps] = useState<number>(30);
  const [exportBitrate, setExportBitrate] = useState<number>(0);
  const [exportCodec, setExportCodec] = useState<string>('auto');

  const exportVideo = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setShowExportModal(false);
    setIsExporting(true);
    setExportProgress(0);
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    // Determine export dimensions
    let exportWidth = video.videoWidth;
    let exportHeight = video.videoHeight;
    const aspectRatio = exportWidth / exportHeight;
    
    switch (exportResolution) {
      case '420p':
        exportHeight = Math.min(420, video.videoHeight);
        exportWidth = Math.round(exportHeight * aspectRatio);
        break;
      case '720p':
        exportHeight = Math.min(720, video.videoHeight);
        exportWidth = Math.round(exportHeight * aspectRatio);
        break;
      case '1080p':
        exportHeight = Math.min(1080, video.videoHeight);
        exportWidth = Math.round(exportHeight * aspectRatio);
        break;
      case '2k':
        exportHeight = Math.min(1440, video.videoHeight);
        exportWidth = Math.round(exportHeight * aspectRatio);
        break;
      case 'original':
      default:
        exportHeight = video.videoHeight;
        exportWidth = video.videoWidth;
        break;
    }

    // Create an offscreen canvas for rendering at the target resolution
    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = exportWidth;
    offscreenCanvas.height = exportHeight;
    const offscreenCtx = offscreenCanvas.getContext('2d');
    
    if (!offscreenCtx) {
      setIsExporting(false);
      return;
    }
    
    // Reset video to start
    video.currentTime = 0;
    video.loop = false; // Disable loop for export so onended fires
    
    const mimeTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4'
    ];
    let selectedMimeType = '';
    if (exportCodec !== 'auto' && MediaRecorder.isTypeSupported(exportCodec)) {
      selectedMimeType = exportCodec;
    } else {
      selectedMimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || '';
    }
    
    const stream = offscreenCanvas.captureStream(exportFps);
    
    const options: MediaRecorderOptions = {};
    if (selectedMimeType) options.mimeType = selectedMimeType;
    if (exportBitrate > 0) options.videoBitsPerSecond = exportBitrate;
    
    const mediaRecorder = new MediaRecorder(stream, options);
    
    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: selectedMimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = selectedMimeType.includes('mp4') ? 'mp4' : 'webm';
      a.download = `mosaic-export-${exportResolution}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      setIsExporting(false);
      setExportProgress(0);
    };
    
    mediaRecorder.start(1000); // Request data every second
    video.play();
    setIsPlaying(true);
    
    let isExportingRef = true;
    
    // Render loop for export
    const renderFrame = () => {
      if (!isExportingRef) return;
      
      // Calculate scale factor from original video size to export size
      const scaleX = exportWidth / video.videoWidth;
      const scaleY = exportHeight / video.videoHeight;
      
      offscreenCtx.clearRect(0, 0, exportWidth, exportHeight);
      offscreenCtx.drawImage(video, 0, 0, exportWidth, exportHeight);
      
      // Draw layers scaled to export resolution
      layers.forEach(layer => {
        const scaledLayer = {
          ...layer,
          x: layer.x * scaleX,
          y: layer.y * scaleY,
          width: layer.width * scaleX,
          height: layer.height * scaleY,
          size: layer.size * Math.max(scaleX, scaleY),
          softness: (layer.softness || 0) * Math.max(scaleX, scaleY)
        };
        
        offscreenCtx.save();
        offscreenCtx.globalAlpha = scaledLayer.opacity / 100;
        
        if (scaledLayer.type === 'blur') {
          offscreenCtx.filter = `blur(${scaledLayer.softness}px)`;
          offscreenCtx.drawImage(
            video,
            layer.x, layer.y, layer.width, layer.height, // Source from original video
            scaledLayer.x, scaledLayer.y, scaledLayer.width, scaledLayer.height // Destination on scaled canvas
          );
          offscreenCtx.filter = 'none';
        } else {
          // Pixelation logic for export
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            const pixelSize = Math.max(1, scaledLayer.size);
            const w = scaledLayer.width;
            const h = scaledLayer.height;
            
            tempCanvas.width = w / pixelSize;
            tempCanvas.height = h / pixelSize;
            
            tempCtx.drawImage(
              video,
              layer.x, layer.y, layer.width, layer.height,
              0, 0, tempCanvas.width, tempCanvas.height
            );
            
            offscreenCtx.imageSmoothingEnabled = false;
            
            if (scaledLayer.type === 'circle') {
              offscreenCtx.beginPath();
              offscreenCtx.arc(scaledLayer.x + w/2, scaledLayer.y + h/2, Math.min(w, h)/2, 0, Math.PI * 2);
              offscreenCtx.clip();
            }
            
            offscreenCtx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, scaledLayer.x, scaledLayer.y, w, h);
            offscreenCtx.imageSmoothingEnabled = true;
          }
        }
        
        if (scaledLayer.tint && scaledLayer.tint !== '#000000') {
          offscreenCtx.globalCompositeOperation = 'source-atop';
          offscreenCtx.fillStyle = scaledLayer.tint;
          offscreenCtx.globalAlpha = (scaledLayer.opacity / 100) * 0.5;
          if (scaledLayer.type === 'circle') {
            offscreenCtx.beginPath();
            offscreenCtx.arc(scaledLayer.x + scaledLayer.width/2, scaledLayer.y + scaledLayer.height/2, Math.min(scaledLayer.width, scaledLayer.height)/2, 0, Math.PI * 2);
            offscreenCtx.fill();
          } else {
            offscreenCtx.fillRect(scaledLayer.x, scaledLayer.y, scaledLayer.width, scaledLayer.height);
          }
        }
        
        offscreenCtx.restore();
      });
      
      requestAnimationFrame(renderFrame);
    };
    
    renderFrame();
    
    video.onended = () => {
      isExportingRef = false;
      video.pause();
      setIsPlaying(false);
      mediaRecorder.stop();
      video.onended = null;
      video.loop = true; // Restore loop
      clearInterval(progressInterval);
    };
    
    // Check progress
    const progressInterval = setInterval(() => {
      if (video.duration) {
        setExportProgress((video.currentTime / video.duration) * 100);
        // Fallback in case onended doesn't fire
        if (video.currentTime >= video.duration - 0.1) {
          video.onended?.(new Event('ended'));
        }
      }
    }, 100);
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {/* Header */}
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-4 shrink-0 bg-zinc-950/80 backdrop-blur-xl z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={handleSaveAndExit} 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm hidden sm:inline font-medium">{t('save_exit', 'Save & Exit')}</span>
          </button>
          <div className="h-4 w-px bg-white/10 hidden sm:block"></div>
          <input 
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="font-medium bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-2 py-1 text-zinc-100 placeholder:text-zinc-600 transition-shadow"
            placeholder={t('untitled_project', 'Untitled Project')}
          />
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowExportModal(true)}
            disabled={isExporting}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20"
          >
            {isExporting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {Math.round(exportProgress)}%
              </div>
            ) : (
              <>
                <Download className="w-4 h-4" />
                {t('export', 'Export')}
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Video Area */}
        <div className="flex-1 flex flex-col relative bg-zinc-900 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] min-h-[50vh] lg:min-h-0">
          <div className="flex-1 p-2 sm:p-4 lg:p-8 flex items-center justify-center relative min-h-0">
            {/* Hidden Video Element */}
            <video 
              ref={videoRef}
              src={videoUrl || ''}
              crossOrigin="anonymous"
              className="hidden"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration);
                setVideoDimensions({
                  width: e.currentTarget.videoWidth,
                  height: e.currentTarget.videoHeight
                });
                if (canvasRef.current) {
                  canvasRef.current.width = e.currentTarget.videoWidth;
                  canvasRef.current.height = e.currentTarget.videoHeight;
                }
              }}
              loop
              playsInline
            />
            
            {/* Canvas Container */}
            <div 
              className="relative max-w-full max-h-full rounded-xl overflow-hidden shadow-2xl shadow-black/50 border border-white/5 bg-black touch-none"
              style={{ aspectRatio: `${videoDimensions.width} / ${videoDimensions.height}` }}
            >
              <canvas 
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-full object-contain cursor-crosshair touch-none block"
              />
            </div>
          </div>

          {/* Timeline Controls */}
          <div className="h-20 sm:h-24 border-t border-white/5 bg-zinc-950/80 backdrop-blur-md p-4 flex flex-col gap-3 z-10 shrink-0">
            <div className="flex items-center gap-4">
              <button onClick={togglePlay} className="p-2.5 bg-white text-black rounded-full hover:bg-zinc-200 transition-colors shadow-md">
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <div className="text-xs font-mono text-zinc-400">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
              
              {/* Scrub Bar */}
              <div 
                className="flex-1 h-2.5 bg-zinc-800 rounded-full relative cursor-pointer overflow-hidden group"
                onClick={(e) => {
                  if (videoRef.current && duration) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    videoRef.current.currentTime = pos * duration;
                  }
                }}
              >
                <div 
                  className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full group-hover:bg-indigo-400 transition-colors"
                  style={{ width: `${(currentTime / duration) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tools Panel */}
        <div className="w-full lg:w-80 h-[40vh] lg:h-auto border-t lg:border-t-0 lg:border-l border-white/5 bg-zinc-950/95 backdrop-blur-xl flex flex-col shrink-0 z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.5)]">
          <div className="p-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2 text-zinc-100">
              <Layers className="w-4 h-4 text-indigo-400" />
              {t('mosaic_layers', 'Mosaic Layers')}
            </h2>
            <button 
              onClick={() => addLayer({
                type: 'square',
                x: 100, y: 100, width: 200, height: 200,
                size: 20, opacity: 100, softness: 0, tint: '#000000'
              })}
              className="p-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-lg transition-all"
              title={t('add_layer', 'Add Layer')}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {layers.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm">
                {t('no_layers', 'No layers added. Click + to add a mosaic.')}
              </div>
            ) : (
              layers.map((layer, index) => (
                <div 
                  key={layer.id} 
                  className={`border rounded-xl overflow-hidden transition-all duration-300 ${
                    layer.id === selectedLayerId 
                      ? 'border-indigo-500/50 bg-indigo-500/5 shadow-lg shadow-indigo-500/10' 
                      : 'border-white/5 bg-white/5 hover:border-white/10 hover:bg-white/10'
                  }`}
                >
                  {/* Layer Header */}
                  <div 
                    className="p-3 flex items-center justify-between cursor-pointer"
                    onClick={() => selectLayer(layer.id)}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${layer.id === selectedLayerId ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]' : 'bg-zinc-600'}`} />
                      <span className="text-sm font-medium text-zinc-200">{t('layer', 'Layer')} {index + 1}</span>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        removeLayer(layer.id);
                      }}
                      className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Layer Controls */}
                  {layer.id === selectedLayerId && (
                    <div className="p-4 border-t border-white/5 space-y-5 bg-black/20">
                      <div>
                        <label className="text-xs font-medium text-zinc-400 mb-1.5 block uppercase tracking-wider">{t('type', 'Type')}</label>
                        <select 
                          value={layer.type}
                          onChange={(e) => updateLayer(layer.id, { type: e.target.value as any })}
                          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-zinc-200 transition-colors"
                        >
                          <option value="square">{t('square_pixelate', 'Square Pixelate')}</option>
                          <option value="circle">{t('circle_pixelate', 'Circle Pixelate')}</option>
                          <option value="blur">{t('gaussian_blur', 'Gaussian Blur')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-zinc-400 mb-2 block text-center uppercase tracking-wider">{t('position', 'Position')}</label>
                        <div className="grid grid-cols-3 gap-1 w-32 mx-auto">
                          <div />
                          <button onClick={() => updateLayer(layer.id, { y: layer.y - 5 })} className="p-2 bg-zinc-800/50 text-zinc-300 rounded-lg hover:bg-zinc-700 hover:text-white flex justify-center transition-colors"><ChevronUp size={16}/></button>
                          <div />
                          <button onClick={() => updateLayer(layer.id, { x: layer.x - 5 })} className="p-2 bg-zinc-800/50 text-zinc-300 rounded-lg hover:bg-zinc-700 hover:text-white flex justify-center transition-colors"><ChevronLeft size={16}/></button>
                          <div className="flex items-center justify-center text-zinc-500"><Move size={16} /></div>
                          <button onClick={() => updateLayer(layer.id, { x: layer.x + 5 })} className="p-2 bg-zinc-800/50 text-zinc-300 rounded-lg hover:bg-zinc-700 hover:text-white flex justify-center transition-colors"><ChevronRight size={16}/></button>
                          <div />
                          <button onClick={() => updateLayer(layer.id, { y: layer.y + 5 })} className="p-2 bg-zinc-800/50 text-zinc-300 rounded-lg hover:bg-zinc-700 hover:text-white flex justify-center transition-colors"><ChevronDown size={16}/></button>
                          <div />
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-zinc-400 mb-1 block">
                            {t('width', 'Width')}
                          </label>
                          <input 
                            type="number" 
                            min="10" 
                            value={layer.width}
                            onChange={(e) => {
                              const newW = parseInt(e.target.value) || 10;
                              if (isShiftPressed || isRatioLocked) {
                                const ratio = layer.height / layer.width;
                                updateLayer(layer.id, { width: newW, height: Math.round(newW * ratio) });
                              } else {
                                updateLayer(layer.id, { width: newW });
                              }
                            }}
                            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500 text-zinc-200"
                          />
                        </div>
                        
                        <div className="flex flex-col items-center justify-end h-full pt-5">
                          <button 
                            onClick={() => setIsRatioLocked(!isRatioLocked)}
                            className={`p-1.5 rounded-md transition-colors ${isRatioLocked ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:bg-white/10 hover:text-zinc-300'}`}
                            title={t('lock_aspect_ratio', 'Lock Aspect Ratio')}
                          >
                            {isRatioLocked ? <Link size={14} /> : <Unlink size={14} />}
                          </button>
                        </div>

                        <div className="flex-1">
                          <label className="text-xs text-zinc-400 mb-1 block">
                            {t('height', 'Height')}
                          </label>
                          <input 
                            type="number" 
                            min="10" 
                            value={layer.height}
                            onChange={(e) => {
                              const newH = parseInt(e.target.value) || 10;
                              if (isShiftPressed || isRatioLocked) {
                                const ratio = layer.width / layer.height;
                                updateLayer(layer.id, { height: newH, width: Math.round(newH * ratio) });
                              } else {
                                updateLayer(layer.id, { height: newH });
                              }
                            }}
                            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500 text-zinc-200"
                          />
                        </div>
                      </div>

                      {layer.type === 'blur' && (
                        <div>
                          <label className="text-xs text-zinc-400 mb-1 flex justify-between">
                            {t('blur_radius', 'Blur Radius')} <span className="text-zinc-300">{layer.softness || 10}px</span>
                          </label>
                          <input 
                            type="range" 
                            min="1" max="50" 
                            value={layer.softness || 10}
                            onChange={(e) => updateLayer(layer.id, { softness: parseInt(e.target.value) })}
                            className="w-full accent-indigo-500"
                          />
                        </div>
                      )}

                      {layer.type !== 'blur' && (
                        <div>
                          <label className="text-xs text-zinc-400 mb-1 flex justify-between">
                            {t('intensity', 'Intensity')} <span className="text-zinc-300">{layer.size}</span>
                          </label>
                          <input 
                            type="range" 
                            min="1" max="100" 
                            value={layer.size}
                            onChange={(e) => updateLayer(layer.id, { size: parseInt(e.target.value) })}
                            className="w-full accent-indigo-500"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-xs text-zinc-400 mb-1 flex justify-between">
                          {t('opacity', 'Opacity')} <span className="text-zinc-300">{layer.opacity}%</span>
                        </label>
                        <input 
                          type="range" 
                          min="0" max="100" 
                          value={layer.opacity}
                          onChange={(e) => updateLayer(layer.id, { opacity: parseInt(e.target.value) })}
                          className="w-full accent-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-zinc-400 mb-1 flex justify-between">
                          {t('color_tint', 'Color Tint')}
                        </label>
                        <div className="flex items-center gap-2">
                          <input 
                            type="color" 
                            value={layer.tint || '#000000'}
                            onChange={(e) => updateLayer(layer.id, { tint: e.target.value })}
                            className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                          />
                          <span className="text-xs font-mono text-zinc-500">{layer.tint || t('none', 'None')}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-zinc-950/50">
              <h3 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-400" />
                {t('export_settings', 'Export Settings')}
              </h3>
              <button 
                onClick={() => setShowExportModal(false)}
                className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Resolution */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">{t('resolution', 'Resolution')}</label>
                <select
                  value={exportResolution}
                  onChange={(e) => setExportResolution(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="original">{t('original_resolution', 'Original (Source)')}</option>
                  <option value="2k">2K (1440p)</option>
                  <option value="1080p">1080p (FHD)</option>
                  <option value="720p">720p (HD)</option>
                  <option value="420p">420p (SD)</option>
                </select>
              </div>

              {/* Frame Rate */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">{t('frame_rate', 'Frame Rate (FPS)')}</label>
                <select
                  value={exportFps}
                  onChange={(e) => setExportFps(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="24">24 FPS (Cinematic)</option>
                  <option value="30">30 FPS (Standard)</option>
                  <option value="60">60 FPS (Smooth)</option>
                </select>
              </div>

              {/* Bitrate */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">{t('bitrate', 'Bitrate')}</label>
                <select
                  value={exportBitrate}
                  onChange={(e) => setExportBitrate(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="0">{t('auto', 'Auto')}</option>
                  <option value="8000000">8 Mbps (High Quality)</option>
                  <option value="5000000">5 Mbps (Medium Quality)</option>
                  <option value="2500000">2.5 Mbps (Low Quality)</option>
                </select>
              </div>

              {/* Codec */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">{t('codec', 'Codec')}</label>
                <select
                  value={exportCodec}
                  onChange={(e) => setExportCodec(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="auto">{t('auto_detect', 'Auto Detect (Best)')}</option>
                  <option value="video/webm;codecs=vp9">VP9 (WebM)</option>
                  <option value="video/webm;codecs=vp8">VP8 (WebM)</option>
                  <option value="video/mp4;codecs=avc1">H.264 (MP4)</option>
                </select>
              </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-zinc-950/50 flex justify-end gap-3">
              <button 
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
              >
                {t('cancel', 'Cancel')}
              </button>
              <button 
                onClick={exportVideo}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                {t('start_export', 'Start Export')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
