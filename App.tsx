import React, { useState, useRef, useEffect } from 'react';
import { Upload, Sparkles, Image as ImageIcon, Download, Type as TypeIcon, Wand2, RefreshCw, Trash2, Camera, AlertCircle } from 'lucide-react';
import { Button } from './components/Button';
import { generateMagicCaptions, editMemeImage } from './services/geminiService';
import { GeneratedCaption, ProcessingStatus, Template } from './types';

// Placeholder templates
const TEMPLATES: Template[] = [
  { id: '1', name: 'Distracted Boyfriend', url: 'https://picsum.photos/id/1/600/600' },
  { id: '2', name: 'Success Kid', url: 'https://picsum.photos/id/2/600/600' },
  { id: '3', name: 'Two Buttons', url: 'https://picsum.photos/id/3/600/600' },
  { id: '4', name: 'Change My Mind', url: 'https://picsum.photos/id/4/600/600' },
];

export default function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [captions, setCaptions] = useState<GeneratedCaption[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [editPrompt, setEditPrompt] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Handle File Upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageSrc(e.target?.result as string);
        setCaptions([]); // Reset captions
        setTopText('');
        setBottomText('');
        setStatus(ProcessingStatus.IDLE);
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger Magic Captions (Gemini 3 Pro)
  const handleMagicCaption = async () => {
    if (!imageSrc) return;
    
    setStatus(ProcessingStatus.ANALYZING);
    setErrorMsg(null);
    try {
      const results = await generateMagicCaptions(imageSrc);
      setCaptions(results);
      setStatus(ProcessingStatus.SUCCESS);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to generate captions. Please try again.");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  // Trigger Image Edit (Gemini 2.5 Flash Image)
  const handleImageEdit = async () => {
    if (!imageSrc || !editPrompt.trim()) return;

    setStatus(ProcessingStatus.EDITING);
    setErrorMsg(null);
    try {
      const newImageBase64 = await editMemeImage(imageSrc, editPrompt);
      setImageSrc(newImageBase64);
      setEditPrompt('');
      setStatus(ProcessingStatus.SUCCESS);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to edit image. The model might be busy or the request invalid.");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  // Apply a suggested caption
  const applyCaption = (text: string) => {
    // Simple logic to split text if it's long, or just put it at top/bottom
    if (text.length > 50) {
      const mid = Math.floor(text.length / 2);
      const space = text.lastIndexOf(' ', mid);
      setTopText(text.substring(0, space));
      setBottomText(text.substring(space + 1));
    } else {
      setTopText(text);
      setBottomText('');
    }
  };

  // Download Meme
  const downloadMeme = () => {
    if (!imageSrc || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    
    img.onload = () => {
      // Set canvas dimensions to match image
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw Image
      ctx?.drawImage(img, 0, 0);
      
      // Configure Text Styles
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.strokeStyle = 'black';
        ctx.lineWidth = Math.max(2, img.width / 200);
        ctx.textAlign = 'center';
        ctx.font = `900 ${img.width / 10}px Impact, sans-serif`;
        
        // Draw Top Text
        if (topText) {
          ctx.textBaseline = 'top';
          ctx.strokeText(topText.toUpperCase(), img.width / 2, img.height * 0.05);
          ctx.fillText(topText.toUpperCase(), img.width / 2, img.height * 0.05);
        }
        
        // Draw Bottom Text
        if (bottomText) {
          ctx.textBaseline = 'bottom';
          ctx.strokeText(bottomText.toUpperCase(), img.width / 2, img.height * 0.95);
          ctx.fillText(bottomText.toUpperCase(), img.width / 2, img.height * 0.95);
        }
        
        // Trigger Download
        const link = document.createElement('a');
        link.download = 'meme-gen-ai.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    };
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
              MemeGen AI
            </h1>
          </div>
          <div className="flex items-center gap-4">
             <a href="#" className="text-sm text-slate-400 hover:text-white transition-colors">Documentation</a>
             <div className="h-4 w-px bg-slate-700"></div>
             <div className="flex items-center gap-2 text-xs text-slate-500">
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Gemini 3 Pro</span>
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Gemini 2.5 Flash</span>
             </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Canvas & Preview */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 min-h-[500px] flex items-center justify-center relative overflow-hidden group">
            
            {!imageSrc ? (
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ImageIcon size={32} className="text-slate-400" />
                </div>
                <h3 className="text-xl font-medium text-white">Upload an image to start</h3>
                <p className="text-slate-400 max-w-sm mx-auto">
                  Drag and drop a file here, or select a template to begin creating your masterpiece.
                </p>
                <div className="flex justify-center gap-3 mt-4">
                  <Button onClick={() => fileInputRef.current?.click()} icon={<Upload size={16} />}>
                    Upload Photo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="relative max-w-full max-h-[70vh] shadow-2xl shadow-black/50">
                <img 
                  src={imageSrc} 
                  alt="Meme Canvas" 
                  className="max-w-full max-h-[600px] object-contain rounded-lg"
                />
                
                {/* Text Overlay (Visual Preview) */}
                {topText && (
                  <h2 className="absolute top-[5%] left-0 w-full text-center text-4xl lg:text-5xl font-black text-white uppercase tracking-tighter pointer-events-none px-4" 
                      style={{ 
                        textShadow: '2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000',
                        fontFamily: 'Impact, sans-serif'
                      }}>
                    {topText}
                  </h2>
                )}
                {bottomText && (
                  <h2 className="absolute bottom-[5%] left-0 w-full text-center text-4xl lg:text-5xl font-black text-white uppercase tracking-tighter pointer-events-none px-4"
                      style={{ 
                        textShadow: '2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000',
                        fontFamily: 'Impact, sans-serif'
                      }}>
                    {bottomText}
                  </h2>
                )}

                {/* Reset Button Overlay */}
                <button 
                  onClick={() => setImageSrc(null)} 
                  className="absolute top-4 right-4 p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove Image"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
            
            {/* Hidden Canvas for Export */}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Template Gallery */}
          {!imageSrc && (
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Trending Templates</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {TEMPLATES.map((t) => (
                  <button 
                    key={t.id}
                    onClick={() => {
                        setImageSrc(t.url);
                        setCaptions([]);
                    }}
                    className="relative aspect-square rounded-xl overflow-hidden hover:ring-2 ring-purple-500 transition-all group"
                  >
                    <img src={t.url} alt={t.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs font-medium text-white">{t.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Tools */}
        <div className="flex flex-col gap-6">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept="image/*"
          />

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-start gap-3">
              <AlertCircle size={18} className="text-red-400 mt-0.5" />
              <p className="text-sm text-red-300">{errorMsg}</p>
            </div>
          )}

          {/* 1. Magic Caption Section (Gemini 3 Pro) */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Sparkles size={18} className="text-purple-400" />
                Magic Captions
              </h3>
              <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">Gemini 3 Pro</span>
            </div>
            
            <p className="text-slate-400 text-sm mb-4">
              Analyze the image context to generate funny, meme-worthy text automatically.
            </p>

            <Button 
              variant="magic" 
              className="w-full mb-4" 
              onClick={handleMagicCaption}
              disabled={!imageSrc || status === ProcessingStatus.ANALYZING}
              isLoading={status === ProcessingStatus.ANALYZING}
              icon={<Wand2 size={16} />}
            >
              Generate Ideas
            </Button>

            {captions.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {captions.map((cap, idx) => (
                  <button 
                    key={idx}
                    onClick={() => applyCaption(cap.text)}
                    className="w-full text-left p-3 rounded-lg bg-slate-700/50 hover:bg-slate-700 transition-colors border border-slate-700 hover:border-slate-500 text-sm group"
                  >
                    <p className="text-slate-200 group-hover:text-white font-medium">"{cap.text}"</p>
                    <span className="text-xs text-slate-500 capitalize mt-1 block">{cap.tone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Text Editor Section (Manual) */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="font-semibold text-white flex items-center gap-2 mb-4">
              <TypeIcon size={18} className="text-blue-400" />
              Text Overlay
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 font-medium mb-1 block">Top Text</label>
                <input 
                  type="text" 
                  value={topText}
                  onChange={(e) => setTopText(e.target.value)}
                  disabled={!imageSrc}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50"
                  placeholder="WHEN YOU REALIZE..."
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-medium mb-1 block">Bottom Text</label>
                <input 
                  type="text" 
                  value={bottomText}
                  onChange={(e) => setBottomText(e.target.value)}
                  disabled={!imageSrc}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50"
                  placeholder="IT WAS AI ALL ALONG"
                />
              </div>
            </div>
          </div>

          {/* 3. Generative Edit Section (Gemini 2.5 Flash Image) */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Camera size={18} className="text-green-400" />
                AI Image Edit
              </h3>
              <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-0.5 rounded border border-green-500/30">Gemini 2.5 Flash</span>
            </div>

            <p className="text-slate-400 text-sm mb-4">
              Use text prompts to edit the image contents directly.
            </p>

            <div className="flex flex-col gap-2">
              <textarea 
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                disabled={!imageSrc}
                placeholder='e.g., "Add a retro filter", "Make the background space-themed"'
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none min-h-[80px] disabled:opacity-50 resize-none"
              />
              <Button 
                variant="secondary" 
                onClick={handleImageEdit}
                disabled={!imageSrc || !editPrompt.trim() || status === ProcessingStatus.EDITING}
                isLoading={status === ProcessingStatus.EDITING}
                className="w-full"
                icon={<RefreshCw size={14} />}
              >
                Apply Edit
              </Button>
            </div>
          </div>

          {/* Download Action */}
          <div className="pt-4 border-t border-slate-800">
            <Button 
              variant="primary" 
              className="w-full py-3 text-lg" 
              onClick={downloadMeme}
              disabled={!imageSrc}
              icon={<Download size={20} />}
            >
              Download Meme
            </Button>
          </div>

        </div>
      </main>
    </div>
  );
}