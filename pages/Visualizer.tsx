import React, { useState, useRef, useEffect } from 'react';
import mermaid from 'mermaid';
import { 
  Sparkles, Zap, Download, Palette, 
  PenTool, Layout, Image as ImageIcon, 
  MoreHorizontal, ArrowRight, Eraser,
  ZoomIn, ZoomOut, Share2
} from 'lucide-react';
import { generateDiagramCode } from '../services/geminiService';
import { useLocation } from 'react-router-dom';
import { DiagramStyle, DiagramTheme } from '../types';
import { jsPDF } from 'jspdf';

// Initialize Mermaid with default config
mermaid.initialize({ 
  startOnLoad: true,
  securityLevel: 'loose',
});

interface NapkinBlockProps {
  text: string;
  onUpdate: (val: string) => void;
  onGenerate: () => void;
  isActive: boolean;
}

// Styled Components for the "Napkin" Text Blocks
const NapkinBlock: React.FC<NapkinBlockProps> = ({ 
  text, 
  onUpdate, 
  onGenerate,
  isActive 
}) => {
  return (
    <div className="group relative flex items-start -ml-12 pl-12 py-2 pr-4 transition-colors duration-200 hover:bg-slate-50 rounded-lg">
      {/* The Spark Button - Appears on hover */}
      <button 
        onClick={onGenerate}
        className={`
          absolute left-2 top-3 p-1.5 rounded-full 
          transition-all duration-300 ease-out
          ${isActive ? 'opacity-100 translate-x-0 bg-blue-100 text-blue-600' : 'opacity-0 -translate-x-4 text-slate-300 hover:text-blue-500'}
          group-hover:opacity-100 group-hover:translate-x-0
        `}
        title="Spark Visual"
      >
        <Zap className="w-4 h-4 fill-current" />
      </button>

      <textarea
        className="w-full bg-transparent border-none outline-none resize-none text-slate-700 text-lg leading-relaxed font-medium placeholder:text-slate-300 overflow-hidden"
        rows={Math.max(1, Math.ceil(text.length / 50))} // Basic auto-height
        value={text}
        onChange={(e) => onUpdate(e.target.value)}
        placeholder="Type your idea..."
        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
      />
    </div>
  );
};

export const Visualizer: React.FC = () => {
  const location = useLocation();
  
  // Content State
  const [blocks, setBlocks] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);
  
  // Visual State
  const [diagramCode, setDiagramCode] = useState<string>('');
  const [svgContent, setSvgContent] = useState<string>('');
  const [style, setStyle] = useState<DiagramStyle>('sketch');
  const [theme, setTheme] = useState<DiagramTheme>('blue');
  const [scale, setScale] = useState(1);

  // Load initial prompt if coming from Idea Hub
  useEffect(() => {
    if (location.state && (location.state as any).prompt) {
        const prompt = (location.state as any).prompt;
        setBlocks(prompt.split('\n').filter((line: string) => line.trim().length > 0));
        // Auto-generate for the first block
        if (prompt) handleGenerate(prompt);
        window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Rerender diagram when code, style, or theme changes
  useEffect(() => {
    if (diagramCode) {
      renderDiagram(diagramCode);
    }
  }, [diagramCode, style, theme]);

  const handleGenerate = async (text: string) => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const code = await generateDiagramCode(text, 'auto', style);
      setDiagramCode(code);
    } catch (err) {
      console.error(err);
      alert("Failed to spark visual. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderDiagram = async (code: string) => {
    try {
      const elementId = `mermaid-${Date.now()}`;
      
      // Configure Mermaid based on Style selection
      const config: any = {
        startOnLoad: false,
        securityLevel: 'loose',
        theme: style === 'sketch' ? 'neutral' : 'base',
      };

      if (style === 'sketch') {
        config.look = 'handDrawn'; // New Mermaid v10+ feature
        config.themeVariables = {
           fontFamily: 'Comfortaa',
           primaryColor: theme === 'blue' ? '#bfdbfe' : theme === 'purple' ? '#e9d5ff' : '#ffffff',
           primaryBorderColor: theme === 'blue' ? '#3b82f6' : theme === 'purple' ? '#a855f7' : '#333',
           lineColor: '#4b5563',
        };
      } else {
        // Professional / Corporate
        config.look = 'classic';
        config.themeVariables = {
           fontFamily: 'Plus Jakarta Sans',
           primaryColor: theme === 'blue' ? '#2563eb' : theme === 'purple' ? '#7c3aed' : '#0f172a',
           primaryTextColor: '#ffffff',
           primaryBorderColor: 'none',
           lineColor: '#94a3b8',
        };
      }

      mermaid.initialize(config);
      const { svg } = await mermaid.render(elementId, code);
      setSvgContent(svg);
    } catch (err) {
      console.error("Mermaid Render Error:", err);
    }
  };

  const handleBlockUpdate = (index: number, val: string) => {
    const newBlocks = [...blocks];
    newBlocks[index] = val;
    setBlocks(newBlocks);
    
    // Auto-add new block if typing in the last one
    if (index === blocks.length - 1 && val.includes('\n')) {
       setBlocks([...newBlocks, '']);
    }
  };

  const handleDownload = async (format: 'png' | 'svg' | 'pdf') => {
    if (!svgContent) return;

    if (format === 'svg') {
      const blob = new Blob([svgContent], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `napkin-visual.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    // For PNG/PDF, render to canvas first
    const img = new Image();
    img.crossOrigin = 'anonymous'; // Attempt to handle cross-origin images if any
    
    // Convert SVG string to a safe base64 data URL
    // This method is generally more robust for client-side generated SVGs than Blob URLs for Canvas drawing
    const svg64 = btoa(unescape(encodeURIComponent(svgContent)));
    const image64 = `data:image/svg+xml;base64,${svg64}`;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgContent, 'image/svg+xml');
      const svgEl = doc.documentElement;
      
      // Robust dimension parsing
      let w = parseFloat(svgEl.getAttribute('width') || '0');
      let h = parseFloat(svgEl.getAttribute('height') || '0');
      
      // Fallback to viewBox if width/height are missing or percentages
      if (!w || !h) {
          const viewBox = svgEl.getAttribute('viewBox');
          if (viewBox) {
              const parts = viewBox.split(/\s+|,/).map(parseFloat);
              if (parts.length === 4) {
                  w = parts[2];
                  h = parts[3];
              }
          }
      }
      
      // Final defaults if parsing fails
      w = w || 800;
      h = h || 600;
      
      const scaleFactor = 2; // HD Export
      canvas.width = w * scaleFactor;
      canvas.height = h * scaleFactor;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      try {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          if (format === 'png') {
            const a = document.createElement('a');
            a.download = 'napkin-visual.png';
            a.href = canvas.toDataURL('image/png');
            a.click();
          } else if (format === 'pdf') {
            const pdf = new jsPDF({
               orientation: w > h ? 'l' : 'p',
               unit: 'px',
               format: [w, h]
            });
            pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, w, h);
            pdf.save('napkin-visual.pdf');
          }
      } catch (err) {
          console.error("Canvas Export Error (Taint):", err);
          alert("Could not export to image due to browser security restrictions on this diagram. Please try exporting as SVG.");
      }
    };

    img.onerror = () => {
        alert("Failed to process diagram image.");
    };

    img.src = image64;
  };

  return (
    <div className="h-screen flex bg-white overflow-hidden">
      
      {/* LEFT: The "Napkin" Editor */}
      <div className="w-[40%] h-full border-r border-slate-100 flex flex-col bg-white z-10 shadow-sm">
        {/* Header */}
        <div className="h-16 px-8 border-b border-slate-50 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                 <Sparkles className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-slate-800 tracking-tight">FlowCraft</span>
           </div>
           <div className="text-xs text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded">
              Draft Mode
           </div>
        </div>

        {/* Editor Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
           <div className="max-w-lg mx-auto">
              <h1 className="text-3xl font-bold text-slate-900 mb-8">
                 Get visuals <br/>
                 <span className="text-blue-600">from your text</span>
              </h1>
              
              <div className="space-y-2">
                 {blocks.map((block, idx) => (
                    <NapkinBlock 
                       key={idx} 
                       text={block} 
                       onUpdate={(val) => handleBlockUpdate(idx, val)} 
                       onGenerate={() => handleGenerate(block)}
                       isActive={true}
                    />
                 ))}
              </div>
              
              <div className="mt-12 pt-8 border-t border-dashed border-slate-200 text-center">
                 <p className="text-sm text-slate-400">
                    Hover over any paragraph and click <Zap className="w-3 h-3 inline text-blue-400"/> to generate.
                 </p>
              </div>
           </div>
        </div>
      </div>

      {/* RIGHT: The Infinite Canvas */}
      <div className="flex-1 h-full relative bg-slate-50 flex flex-col">
         
         {/* Canvas Background Pattern */}
         <div 
            className="absolute inset-0 opacity-40 pointer-events-none" 
            style={{ 
               backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', 
               backgroundSize: '24px 24px' 
            }}
         />

         {/* Top Controls */}
         <div className="absolute top-6 right-6 flex gap-3 z-20">
             {/* Style Switcher */}
             <div className="bg-white p-1 rounded-lg shadow-sm border border-slate-200 flex">
                 <button 
                    onClick={() => setStyle('sketch')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${style === 'sketch' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
                 >
                    Sketch
                 </button>
                 <button 
                    onClick={() => setStyle('professional')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${style === 'professional' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
                 >
                    Professional
                 </button>
             </div>

             {/* Theme Picker */}
             <div className="bg-white p-1 rounded-lg shadow-sm border border-slate-200 flex items-center gap-1 px-2">
                 <button onClick={() => setTheme('blue')} className={`w-4 h-4 rounded-full bg-blue-500 ring-2 ring-offset-1 transition-all ${theme === 'blue' ? 'ring-blue-300' : 'ring-transparent'}`}></button>
                 <button onClick={() => setTheme('purple')} className={`w-4 h-4 rounded-full bg-purple-500 ring-2 ring-offset-1 transition-all ${theme === 'purple' ? 'ring-purple-300' : 'ring-transparent'}`}></button>
                 <button onClick={() => setTheme('monochrome')} className={`w-4 h-4 rounded-full bg-slate-800 ring-2 ring-offset-1 transition-all ${theme === 'monochrome' ? 'ring-slate-300' : 'ring-transparent'}`}></button>
             </div>

             <div className="h-8 w-px bg-slate-300 mx-1"></div>

             <button onClick={() => handleDownload('png')} className="bg-white text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm hover:bg-slate-50 text-xs font-semibold flex items-center gap-2">
                 <ImageIcon className="w-4 h-4" /> PNG
             </button>
             <button onClick={() => handleDownload('pdf')} className="bg-slate-900 text-white px-3 py-1.5 rounded-lg shadow-md hover:bg-slate-800 text-xs font-semibold flex items-center gap-2">
                 <Download className="w-4 h-4" /> PDF
             </button>
         </div>

         {/* Main Visual Area */}
         <div className="flex-1 flex items-center justify-center overflow-hidden relative">
             
             {loading && (
                 <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/60 backdrop-blur-sm">
                     <div className="relative">
                         <div className="w-16 h-16 border-4 border-blue-100 rounded-full animate-ping"></div>
                         <div className="absolute top-0 left-0 w-16 h-16 border-4 border-t-blue-600 rounded-full animate-spin"></div>
                     </div>
                     <p className="mt-4 text-slate-600 font-medium animate-pulse">Sparking ideas...</p>
                 </div>
             )}

             {!svgContent && !loading && (
                 <div className="text-center max-w-md p-8">
                     <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                         <ArrowRight className="w-10 h-10 text-blue-300" />
                     </div>
                     <h3 className="text-xl font-bold text-slate-700 mb-2">Your Canvas is Empty</h3>
                     <p className="text-slate-500">
                        Type on the left, then click the <Zap className="w-4 h-4 inline text-amber-500" /> icon to instantly generate flowcharts, mindmaps, or diagrams.
                     </p>
                 </div>
             )}

             {svgContent && (
                 <div 
                    className="transition-transform duration-200 ease-out origin-center"
                    style={{ transform: `scale(${scale})` }}
                 >
                     <div 
                        className="bg-white p-8 rounded-xl shadow-xl border border-slate-100 min-w-[600px] min-h-[400px] flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: svgContent }}
                     />
                 </div>
             )}

             {/* Floating Zoom */}
             <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-slate-200 p-2 flex items-center gap-2">
                 <button onClick={() => setScale(s => Math.max(0.2, s - 0.1))} className="p-2 hover:bg-slate-50 rounded-full text-slate-500"><ZoomOut className="w-4 h-4"/></button>
                 <span className="text-xs font-mono w-12 text-center text-slate-400 select-none">{Math.round(scale * 100)}%</span>
                 <button onClick={() => setScale(s => Math.min(3, s + 0.1))} className="p-2 hover:bg-slate-50 rounded-full text-slate-500"><ZoomIn className="w-4 h-4"/></button>
                 <div className="w-px h-4 bg-slate-200 mx-1"></div>
                 <button onClick={() => { setSvgContent(''); setDiagramCode(''); }} className="p-2 hover:bg-red-50 rounded-full text-slate-400 hover:text-red-500" title="Clear Canvas"><Eraser className="w-4 h-4"/></button>
             </div>

         </div>
      </div>
    </div>
  );
};