import React, { useState, useEffect, useRef } from 'react';
import { 
  Lightbulb, Mic, StopCircle, Sparkles, Plus, ArrowRight, 
  Network, PenTool, Copy, Trash2, FileText, Layers, MicOff,
  Feather, Bot
} from 'lucide-react';
import { expandIdea } from '../services/geminiService';
import { IdeaSession } from '../types';
import { useNavigate } from 'react-router-dom';

const STORAGE_KEY = 'linkgenie_ideas_stack';

export const Ideas: React.FC = () => {
  const navigate = useNavigate();
  const [rawInput, setRawInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isExpanding, setIsExpanding] = useState(false);
  const [currentIdea, setCurrentIdea] = useState<IdeaSession | null>(null);
  const [savedIdeas, setSavedIdeas] = useState<IdeaSession[]>([]);

  // Speech Recognition Setup
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSavedIdeas(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved ideas");
      }
    }

    // Initialize Speech Recognition if available
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event: any) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    setRawInput(prev => {
                        const newText = event.results[i][0].transcript.trim();
                        return prev ? `${prev} ${newText}` : newText;
                    });
                }
            }
        };
        
        recognitionRef.current.onerror = (event: any) => {
             console.error("Speech recognition error", event.error);
             if (event.error === 'not-allowed') {
                 alert("Microphone access was denied. Please allow microphone access in your browser settings to use Voice Notes.");
                 setIsRecording(false);
             } else if (event.error === 'no-speech') {
                 // Ignore no-speech errors which happen during silence
                 return;
             } else {
                 setIsRecording(false);
             }
        };

        recognitionRef.current.onend = () => {
             if (isRecording) setIsRecording(false);
        };
    }
  }, []);

  const toggleRecording = () => {
      if (!recognitionRef.current) {
          alert("Speech recognition is not supported in this browser.");
          return;
      }
      
      try {
          if (isRecording) {
              recognitionRef.current.stop();
              setIsRecording(false);
          } else {
              recognitionRef.current.start();
              setIsRecording(true);
          }
      } catch (err) {
          console.error("Error toggling speech:", err);
          setIsRecording(false);
      }
  };

  const handleExpand = async () => {
    if (!rawInput.trim()) return;
    setIsExpanding(true);
    try {
        const expansion = await expandIdea(rawInput);
        const newIdea: IdeaSession = {
            id: Date.now().toString(),
            rawText: rawInput,
            timestamp: new Date().toISOString(),
            expansion
        };
        setCurrentIdea(newIdea);
        
        const updatedStack = [newIdea, ...savedIdeas];
        setSavedIdeas(updatedStack);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedStack));
    } catch (error) {
        alert("Failed to expand idea. Please try again.");
    } finally {
        setIsExpanding(false);
    }
  };

  const deleteIdea = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const updated = savedIdeas.filter(i => i.id !== id);
      setSavedIdeas(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      if (currentIdea?.id === id) setCurrentIdea(null);
  };

  const loadIdea = (idea: IdeaSession) => {
      setCurrentIdea(idea);
      setRawInput(idea.rawText);
  };

  const handleAction = (action: 'draft' | 'visualize', text: string) => {
      if (action === 'draft') {
          // Pass to generator
          navigate('/generate', { state: { topic: text } });
      } else {
           // Pass to visualizer
           navigate('/visualizer', { state: { prompt: text } });
      }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
      
      {/* Left Panel: Stacks (3 cols) */}
      <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-full">
         <div className="p-4 border-b border-slate-100 bg-slate-50">
             <h2 className="font-bold text-slate-700 flex items-center gap-2">
                 <Layers className="w-4 h-4" /> Idea Stacks
             </h2>
         </div>
         <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
             {savedIdeas.length === 0 ? (
                 <div className="text-center p-8 text-slate-400 text-sm">
                     No ideas saved yet. <br/> Start capturing!
                 </div>
             ) : (
                 savedIdeas.map(idea => (
                     <div 
                        key={idea.id} 
                        onClick={() => loadIdea(idea)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all group relative
                            ${currentIdea?.id === idea.id ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-slate-100 hover:border-blue-100 hover:shadow-sm'}
                        `}
                     >
                         <div className="pr-6">
                             <p className="text-sm font-semibold text-slate-800 line-clamp-1">
                                 {idea.expansion?.summary || idea.rawText}
                             </p>
                             <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                 {idea.rawText}
                             </p>
                             <p className="text-[10px] text-slate-400 mt-2">
                                 {new Date(idea.timestamp).toLocaleDateString()}
                             </p>
                         </div>
                         <button 
                            onClick={(e) => deleteIdea(idea.id, e)}
                            className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                         >
                             <Trash2 className="w-3.5 h-3.5" />
                         </button>
                     </div>
                 ))
             )}
         </div>
         <button 
            onClick={() => { setCurrentIdea(null); setRawInput(''); }}
            className="m-3 p-3 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
         >
             <Plus className="w-4 h-4" /> New Idea
         </button>
      </div>

      {/* Middle Panel: Capture & Expand (9 cols) */}
      <div className="lg:col-span-9 flex flex-col h-full gap-6 overflow-y-auto pr-1 custom-scrollbar">
          
          {/* Capture Section - Redesigned to match screenshot */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2">
              <div className="flex items-center justify-between px-4 py-3">
                  <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-amber-500" /> Idea Capture
                  </h1>
                  <button 
                    onClick={toggleRecording}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all border
                        ${isRecording 
                            ? 'bg-red-100 text-red-600 border-red-200 animate-pulse' 
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'}
                    `}
                  >
                      {isRecording ? <><StopCircle className="w-3 h-3" /> Recording</> : <><Mic className="w-3 h-3" /> Voice Note</>}
                  </button>
              </div>
              
              <div className="relative bg-[#2D2D2D] rounded-xl h-48 overflow-hidden group">
                  <textarea 
                    value={rawInput}
                    onChange={(e) => setRawInput(e.target.value)}
                    placeholder="Type your raw ideas here..."
                    className="w-full h-full p-5 bg-transparent text-white text-base leading-relaxed outline-none resize-none placeholder:text-slate-500"
                  />
                  
                  {/* Bottom Actions inside Input */}
                  <div className="absolute bottom-4 right-4 flex items-center gap-3">
                       <div className="flex items-center gap-1 bg-white/10 backdrop-blur-sm rounded-full p-1">
                           <div className="p-1.5 bg-white rounded-full text-[#2D2D2D]">
                                <Feather className="w-3 h-3" />
                           </div>
                           <div className="p-1.5 bg-green-600 rounded-full text-white">
                                <Bot className="w-3 h-3" />
                           </div>
                       </div>

                       <button 
                            onClick={handleExpand}
                            disabled={isExpanding || !rawInput.trim()}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white pl-4 pr-5 py-2 rounded-lg font-semibold text-sm shadow-lg shadow-blue-900/30 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                        >
                            {isExpanding ? <Sparkles className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            Expand with AI
                       </button>
                  </div>
              </div>
          </div>

          {/* Expansion Section */}
          {currentIdea?.expansion ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  
                  {/* Summary */}
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white shadow-lg">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-blue-100 mb-2">Core Insight</h3>
                      <p className="text-lg font-medium leading-relaxed">
                          {currentIdea.expansion.summary}
                      </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Angles */}
                      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                              <FileText className="w-5 h-5 text-blue-500" /> Content Angles
                          </h3>
                          <div className="space-y-3">
                              {currentIdea.expansion.angles.map((angle, i) => (
                                  <div key={i} className="group p-3 bg-slate-50 rounded-lg hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100 cursor-pointer" onClick={() => handleAction('draft', angle)}>
                                      <p className="text-sm text-slate-700">{angle}</p>
                                      <div className="mt-2 flex items-center text-xs text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                                          Draft Post <ArrowRight className="w-3 h-3 ml-1" />
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>

                      {/* Analogies */}
                      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                              <Layers className="w-5 h-5 text-purple-500" /> Analogies
                          </h3>
                          <div className="space-y-3">
                               {currentIdea.expansion.analogies.map((analogy, i) => (
                                  <div key={i} className="p-3 bg-slate-50 rounded-lg text-sm text-slate-700 italic border-l-4 border-purple-400">
                                      "{analogy}"
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>

                  {/* Visual Concepts */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-8">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                          <Network className="w-5 h-5 text-pink-500" /> Visual Concepts
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {currentIdea.expansion.visualConcepts.map((concept, i) => (
                              <div key={i} className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                                  <p className="text-sm text-slate-600 mb-4">{concept}</p>
                                  <button 
                                    onClick={() => handleAction('visualize', concept)}
                                    className="self-start text-xs font-bold text-pink-600 bg-pink-50 px-3 py-1.5 rounded-lg hover:bg-pink-100 transition-colors flex items-center gap-1.5"
                                  >
                                      <Network className="w-3.5 h-3.5" /> Visualize in FlowCraft
                                  </button>
                              </div>
                          ))}
                      </div>
                  </div>

              </div>
          ) : (
              !isExpanding && rawInput && (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 opacity-50">
                      <Sparkles className="w-12 h-12 mb-4" />
                      <p>Hit "Expand with AI" to unlock insights</p>
                  </div>
              )
          )}
      </div>
    </div>
  );
};