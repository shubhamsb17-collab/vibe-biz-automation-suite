import React, { useState, useRef, useEffect } from 'react';
import { 
  Wand2, RefreshCw, Calendar, Save, Copy, ArrowRight, 
  PenTool, Eye, Edit3, Check, Sparkles, MoreHorizontal, 
  ThumbsUp, MessageCircle, Share2, Send, ChevronDown,
  MessageSquare, Bold, Italic, Underline as UnderlineIcon,
  Strikethrough, List, ListOrdered, AlignLeft, AlignCenter,
  AlignRight, Undo, Redo, Cloud, Image as ImageIcon, Video,
  Linkedin, Send as SendIcon, CalendarClock, LayoutTemplate,
  Trash2, Plus
} from 'lucide-react';
import { 
  generateLinkedInPost, refinePost, generateAlternativeHooks, 
  fixGrammarAndTone, generateCTA, generateImage, generateVideo 
} from '../services/geminiService';
import { PostTone, PostFormat } from '../types';
import { useLocation, useNavigate } from 'react-router-dom';

const DRAFT_KEY = 'linkgenie_autosave_draft';
const TEMPLATES_KEY = 'linkgenie_templates';

interface PostTemplate {
  id: string;
  name: string;
  tone: PostTone;
  format: PostFormat;
  context: string;
  content: string;
}

export const Generator: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Form State
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<PostTone>(PostTone.PROFESSIONAL);
  const [format, setFormat] = useState<PostFormat>(PostFormat.SHORT);
  const [context, setContext] = useState('');
  
  // Editor State
  const [generatedContent, setGeneratedContent] = useState('');
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const editorRef = useRef<HTMLDivElement>(null);
  
  // Media State
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);
  
  // Loading States
  const [loading, setLoading] = useState(false);
  const [refining, setRefining] = useState(false);
  const [generatingHooks, setGeneratingHooks] = useState(false);
  const [generatingCTAs, setGeneratingCTAs] = useState(false);
  
  // Tools State
  const [refineInstruction, setRefineInstruction] = useState('');
  const [hooks, setHooks] = useState<string[]>([]);
  const [ctas, setCtas] = useState<string[]>([]);
  const [showHooks, setShowHooks] = useState(false);
  const [showCtas, setShowCtas] = useState(false);

  // Auto-save State
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Templates State
  const [templates, setTemplates] = useState<PostTemplate[]>([]);

  // --- Load Templates on Mount ---
  useEffect(() => {
    const savedTemplates = localStorage.getItem(TEMPLATES_KEY);
    if (savedTemplates) {
      try {
        setTemplates(JSON.parse(savedTemplates));
      } catch (e) {
        console.error("Failed to parse templates", e);
      }
    }
  }, []);

  // --- Load State from Router (Calendar/Ideas) ---
  useEffect(() => {
    if (location.state) {
      const { topic: incTopic, format: incFormat, content: incContent } = location.state as any;
      if (incTopic) setTopic(incTopic);
      if (incFormat) {
         // Simple fuzzy matching or direct assignment if exact matches exist
         const matchedFormat = Object.values(PostFormat).find(f => f === incFormat) || PostFormat.SHORT;
         setFormat(matchedFormat);
      }
      if (incContent) {
          setGeneratedContent(formatPlainTextToHtml(incContent));
          setViewMode('edit');
      }
      // Clear state so refreshing doesn't keep resetting
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // --- Auto-Save Logic ---
  useEffect(() => {
    // Only load from local storage if we didn't get state from router
    if (!location.state) {
        const savedDraft = localStorage.getItem(DRAFT_KEY);
        if (savedDraft) {
          try {
            const parsed = JSON.parse(savedDraft);
            setTopic(parsed.topic || '');
            setTone(parsed.tone || PostTone.PROFESSIONAL);
            setFormat(parsed.format || PostFormat.SHORT);
            setContext(parsed.context || '');
            setGeneratedContent(parsed.content || '');
            if (parsed.timestamp) {
              setLastSaved(new Date(parsed.timestamp));
            }
          } catch (e) {
            console.error("Failed to load draft", e);
          }
        }
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (topic || generatedContent) {
        const draft = {
          topic,
          tone,
          format,
          context,
          content: generatedContent,
          timestamp: new Date().toISOString()
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setLastSaved(new Date());
      }
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [topic, tone, format, context, generatedContent]);

  // --- Formatting Helpers ---

  const execCmd = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setGeneratedContent(editorRef.current.innerHTML);
      editorRef.current.focus();
    }
  };

  const formatPlainTextToHtml = (text: string) => {
    if (!text) return '';
    if (text.trim().startsWith('<p')) return text; 
    return text.split('\n')
      .filter(line => line.trim() !== '')
      .map(line => `<p>${line}</p>`)
      .join('') || '<p><br></p>';
  };

  const getPlainTextFromHtml = (html: string) => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.innerText || tempDiv.textContent || '';
  };

  // Unicode mapping for "Copy to LinkedIn"
  const toUnicodeBold = (str: string) => {
      const map: Record<string, string> = {
          'a': '𝗮', 'b': '𝗯', 'c': '𝗰', 'd': '𝗱', 'e': '𝗲', 'f': '𝗳', 'g': '𝗴', 'h': '𝗵', 'i': '𝗶', 'j': '𝗷', 'k': '𝗸', 'l': '𝗹', 'm': '𝗺',
          'n': '𝗻', 'o': '𝗼', 'p': '𝗽', 'q': '𝗾', 'r': '𝗿', 's': '𝘀', 't': '𝘁', 'u': '𝘂', 'v': '𝘃', 'w': '𝘄', 'x': '𝘅', 'y': '𝘆', 'z': '𝘇',
          'A': '𝗔', 'B': '𝗕', 'C': '𝗖', 'D': '𝗗', 'E': '𝗘', 'F': '𝗙', 'G': '𝗚', 'H': '𝗛', 'I': '𝗜', 'J': '𝗝', 'K': '𝗞', 'L': '𝗟', 'M': '𝗠',
          'N': '𝗡', 'O': '𝗢', 'P': '𝗣', 'Q': '𝗤', 'R': '𝗥', 'S': '𝗦', 'T': '𝗧', 'U': '𝗨', 'V': '𝗩', 'W': '𝗪', 'X': '𝗫', 'Y': '𝗬', 'Z': '𝗭',
          '0': '𝟬', '1': '𝟭', '2': '𝟮', '3': '𝟯', '4': '𝟰', '5': '𝟱', '6': '𝟲', '7': '𝟳', '8': '𝟴', '9': '𝟵'
      };
      return str.split('').map(c => map[c] || c).join('');
  };

  const toUnicodeItalic = (str: string) => {
      const map: Record<string, string> = {
          'a': '𝘢', 'b': '𝘣', 'c': '𝘤', 'd': '𝘥', 'e': '𝘦', 'f': '𝘧', 'g': '𝘨', 'h': '𝘩', 'i': '𝘪', 'j': '𝘫', 'k': '𝘬', 'l': '𝘭', 'm': '𝘮',
          'n': '𝘯', 'o': '𝘰', 'p': '𝘱', 'q': '𝘲', 'r': '𝘳', 's': '𝘴', 't': '𝘵', 'u': '𝘶', 'v': '𝘷', 'w': '𝘸', 'x': '𝘹', 'y': '𝘺', 'z': '𝘻',
          'A': '𝘈', 'B': '𝘉', 'C': '𝘊', 'D': '𝘋', 'E': '𝘌', 'F': '𝘍', 'G': '𝘎', 'H': '𝘏', 'I': '𝘐', 'J': '𝘑', 'K': '𝘒', 'L': '𝘓', 'M': '𝘔',
          'N': '𝘕', 'O': '𝘖', 'P': '𝘗', 'Q': '𝘘', 'R': '𝘙', 'S': '𝘚', 'T': '𝘛', 'U': '𝘜', 'V': '𝘝', 'W': '𝘞', 'X': '𝘟', 'Y': '𝘠', 'Z': '𝘡'
      };
      return str.split('').map(c => map[c] || c).join('');
  };

  const copyForLinkedIn = () => {
      if (!editorRef.current) return;
      
      const clone = editorRef.current.cloneNode(true) as HTMLElement;
      
      const bolds = clone.querySelectorAll('b, strong');
      bolds.forEach(node => {
          node.textContent = toUnicodeBold(node.textContent || '');
      });

      const italics = clone.querySelectorAll('i, em');
      italics.forEach(node => {
          node.textContent = toUnicodeItalic(node.textContent || '');
      });

      const lists = clone.querySelectorAll('li');
      lists.forEach(node => {
          node.prepend('• ');
          node.append('\n');
      });
      
      let text = clone.innerText || clone.textContent || '';
      
      navigator.clipboard.writeText(text).then(() => {
          alert("Copied! Text formatted for LinkedIn (Unicode applied).");
      });
  };

  useEffect(() => {
    if (editorRef.current && generatedContent !== editorRef.current.innerHTML) {
        if (document.activeElement !== editorRef.current) {
             editorRef.current.innerHTML = generatedContent;
        }
    }
  }, [generatedContent]);

  // --- Handlers ---
  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic) return;

    setLoading(true);
    // Keep current content if refining, otherwise clear only if new topic
    if (!generatedContent) setGeneratedContent('');
    
    setGeneratedImage(null);
    setGeneratedVideo(null);
    
    setViewMode('edit');
    setHooks([]);
    setCtas([]);
    setShowHooks(false);
    setShowCtas(false);

    try {
      const content = await generateLinkedInPost(topic, tone, format, context);
      setGeneratedContent(formatPlainTextToHtml(content));
    } catch (err) {
      console.error(err);
      alert("Failed to generate content.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateImage = async () => {
      if (!topic && !generatedContent) return;
      setLoadingImage(true);
      try {
          const source = getPlainTextFromHtml(generatedContent) || topic;
          const imgData = await generateImage(source);
          setGeneratedImage(imgData);
      } catch (e) {
          alert("Could not generate image. Please check permissions/quota.");
      } finally {
          setLoadingImage(false);
      }
  };

  const handleGenerateVideo = async () => {
      if (!topic && !generatedContent) return;
      setLoadingVideo(true);
      try {
          const source = getPlainTextFromHtml(generatedContent) || topic;
          const videoUrl = await generateVideo(source);
          setGeneratedVideo(videoUrl);
      } catch (e) {
           alert("Could not generate video. Ensure you selected a paid API key if prompted.");
      } finally {
          setLoadingVideo(false);
      }
  };

  const handleRefine = async () => {
      const plainText = getPlainTextFromHtml(generatedContent);
      if(!plainText || !refineInstruction) return;
      setRefining(true);
      try {
          const newContent = await refinePost(plainText, refineInstruction);
          setGeneratedContent(formatPlainTextToHtml(newContent));
          setRefineInstruction('');
      } catch (err) {
          alert("Failed to refine content.");
      } finally {
          setRefining(false);
      }
  }

  const handleGenerateHooks = async () => {
    const plainText = getPlainTextFromHtml(generatedContent);
    if (!plainText || !topic) return;
    setGeneratingHooks(true);
    setShowHooks(true);
    setShowCtas(false);
    try {
      const newHooks = await generateAlternativeHooks(topic, plainText);
      setHooks(newHooks);
    } catch (err) { console.error(err); } finally { setGeneratingHooks(false); }
  };

  const handleGenerateCTA = async () => {
    if (!generatedContent || !topic) return;
    setGeneratingCTAs(true);
    setShowCtas(true);
    setShowHooks(false);
    try {
        const newCtas = await generateCTA(topic, tone);
        setCtas(newCtas);
    } catch (err) { console.error(err); } finally { setGeneratingCTAs(false); }
  }

  const handleApplyHook = (newHook: string) => {
    const plainText = getPlainTextFromHtml(generatedContent);
    const lines = plainText.split('\n').filter(l => l.trim().length > 0);
    if (lines.length > 0) {
      lines[0] = newHook;
      setGeneratedContent(formatPlainTextToHtml(lines.join('\n')));
    } else {
      setGeneratedContent(formatPlainTextToHtml(newHook + '\n' + plainText));
    }
    setShowHooks(false);
  };

  const handleApplyCTA = (newCTA: string) => {
      const currentHtml = generatedContent;
      setGeneratedContent(currentHtml + `<p><strong>${newCTA}</strong></p>`);
      setShowCtas(false);
  }

  const handleFixGrammar = async () => {
    const plainText = getPlainTextFromHtml(generatedContent);
    if (!plainText) return;
    setRefining(true);
    try {
      const polished = await fixGrammarAndTone(plainText, tone);
      setGeneratedContent(formatPlainTextToHtml(polished));
    } catch (err) { alert("Failed to polish."); } finally { setRefining(false); }
  };

  const handleSchedule = () => {
    alert("Post scheduled successfully! (Simulation)");
    navigate('/calendar');
  };

  const handlePublish = () => {
    alert("Post published to LinkedIn! (Simulation)");
    navigate('/');
  };

  // --- Template Handlers ---

  const handleSaveTemplate = () => {
    const name = prompt("Enter a name for this template:");
    if (!name) return;

    const newTemplate: PostTemplate = {
      id: Date.now().toString(),
      name,
      tone,
      format,
      context,
      content: generatedContent
    };

    const updatedTemplates = [...templates, newTemplate];
    setTemplates(updatedTemplates);
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(updatedTemplates));
  };

  const handleLoadTemplate = (template: PostTemplate) => {
    if (confirm(`Load template "${template.name}"? This will overwrite current content.`)) {
      setTone(template.tone);
      setFormat(template.format);
      setContext(template.context);
      setGeneratedContent(template.content);
    }
  };

  const handleDeleteTemplate = (id: string) => {
    if (confirm("Are you sure you want to delete this template?")) {
      const updatedTemplates = templates.filter(t => t.id !== id);
      setTemplates(updatedTemplates);
      localStorage.setItem(TEMPLATES_KEY, JSON.stringify(updatedTemplates));
    }
  };

  const user = {
    name: "Alex Creator",
    headline: "Senior Content Strategist | AI Enthusiast",
    image: "https://picsum.photos/100/100"
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
      {/* Left Panel: Controls */}
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-full">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 flex items-center">
            <Wand2 className="w-5 h-5 mr-2 text-blue-600" />
            Generator
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
            {/* ... Form Inputs ... */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Topic *</label>
              <textarea
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What's on your mind?..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 text-sm h-28 resize-none text-slate-900 bg-white"
              />
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tone</label>
                <div className="relative bg-white rounded-lg">
                  <select value={tone} onChange={(e) => setTone(e.target.value as PostTone)} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 text-sm appearance-none bg-white text-slate-900">
                    {Object.values(PostTone).map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Format</label>
                <div className="relative bg-white rounded-lg">
                  <select value={format} onChange={(e) => setFormat(e.target.value as PostFormat)} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 text-sm appearance-none bg-white text-slate-900">
                    {Object.values(PostFormat).map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Context</label>
              <input type="text" value={context} onChange={(e) => setContext(e.target.value)} placeholder="Key points..." className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white" />
            </div>

            <button type="button" onClick={() => handleGenerate()} disabled={loading || !topic} className={`w-full py-3 rounded-lg font-semibold text-white shadow-sm flex items-center justify-center mt-4 ${loading || !topic ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>
              {loading ? <><RefreshCw className="w-4 h-4 animate-spin mr-2" /> Creating...</> : <><ArrowRight className="w-4 h-4 mr-2" /> Generate Draft</>}
            </button>

            {/* Automation Buttons (Simulation) */}
            {generatedContent && (
                <div className="pt-4 mt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
                    <button onClick={handleSchedule} className="py-2.5 rounded-lg font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 flex items-center justify-center gap-2 text-sm">
                        <CalendarClock className="w-4 h-4" /> Schedule
                    </button>
                    <button onClick={handlePublish} className="py-2.5 rounded-lg font-medium text-white bg-green-600 hover:bg-green-700 flex items-center justify-center gap-2 text-sm">
                        <SendIcon className="w-4 h-4" /> Publish Now
                    </button>
                </div>
            )}
          </form>
          
          {/* Templates Section */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-700 text-sm flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-purple-500" /> My Templates
              </h3>
              <button 
                onClick={handleSaveTemplate}
                className="text-xs text-blue-600 font-medium hover:bg-blue-50 px-2 py-1 rounded transition-colors flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Save Current
              </button>
            </div>
            
            {templates.length === 0 ? (
              <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-100 border-dashed">
                <p className="text-xs text-slate-400">No templates saved.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {templates.map(template => (
                  <div key={template.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-purple-50 hover:border-purple-100 transition-colors group">
                    <button 
                      onClick={() => handleLoadTemplate(template)}
                      className="flex-1 text-left"
                    >
                      <p className="text-sm font-medium text-slate-700">{template.name}</p>
                      <p className="text-[10px] text-slate-500">{template.tone} • {template.format}</p>
                    </button>
                    <button 
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="text-slate-300 hover:text-red-500 p-1.5 rounded opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Right Panel */}
      <div className="lg:col-span-8 flex flex-col gap-4 h-full overflow-hidden">
         {/* Editor Card */}
         <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden flex-1 relative">
             {/* Toolbar */}
             <div className="p-3 border-b border-slate-100 bg-slate-50 flex flex-wrap gap-2 justify-between items-center shrink-0 z-10">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-1 rounded-lg border border-slate-200 flex shadow-sm">
                    <button onClick={() => setViewMode('edit')} className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 ${viewMode === 'edit' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                    <button onClick={() => setViewMode('preview')} className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 ${viewMode === 'preview' ? 'bg-blue-50 text-blue-700' : 'text-slate-600'}`}><Eye className="w-3.5 h-3.5" /> Preview</button>
                  </div>
                  {lastSaved && <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400"><Cloud className="w-3.5 h-3.5" /><span>Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>}
                </div>

                <div className="flex items-center gap-2">
                   {generatedContent && (
                     <>
                       <button onClick={handleGenerateHooks} disabled={generatingHooks} className="hidden sm:flex px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-indigo-50 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Hooks</button>
                       <button onClick={handleGenerateCTA} disabled={generatingCTAs} className="hidden sm:flex px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-purple-50 flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> CTA</button>
                       <button onClick={handleFixGrammar} disabled={refining} className="hidden sm:flex px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-green-50 flex items-center gap-1.5"><Check className="w-3.5 h-3.5" /> Polish</button>
                     </>
                   )}
                   <div className="h-8 w-px bg-slate-300 mx-1 hidden sm:block"></div>
                   <button onClick={copyForLinkedIn} className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-blue-700 hover:border-blue-200 rounded-lg transition-colors text-xs font-semibold flex items-center gap-1.5 shadow-sm" title="Copy formatted for LinkedIn">
                      <Linkedin className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Copy for LinkedIn</span>
                   </button>
                </div>
             </div>

             {/* Formatting Bar */}
             {viewMode === 'edit' && (
                 <div className="px-3 py-2 border-b border-slate-100 bg-white flex items-center gap-1 overflow-x-auto scrollbar-hide">
                     <button onClick={() => execCmd('bold')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Bold"><Bold className="w-4 h-4" /></button>
                     <button onClick={() => execCmd('italic')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Italic"><Italic className="w-4 h-4" /></button>
                     <button onClick={() => execCmd('underline')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Underline"><UnderlineIcon className="w-4 h-4" /></button>
                     <button onClick={() => execCmd('strikeThrough')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Strikethrough"><Strikethrough className="w-4 h-4" /></button>
                     <div className="h-4 w-px bg-slate-200 mx-1"></div>
                     <button onClick={() => execCmd('insertUnorderedList')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Bullet List"><List className="w-4 h-4" /></button>
                     <button onClick={() => execCmd('insertOrderedList')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded" title="Numbered List"><ListOrdered className="w-4 h-4" /></button>
                     <div className="h-4 w-px bg-slate-200 mx-1"></div>
                     <button onClick={() => execCmd('justifyLeft')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"><AlignLeft className="w-4 h-4" /></button>
                     <button onClick={() => execCmd('justifyCenter')} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"><AlignCenter className="w-4 h-4" /></button>
                 </div>
             )}

             {/* Popups (Hooks/CTA) */}
             {showHooks && (
                <div className="absolute top-[110px] right-4 z-30 w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-2 space-y-1 max-h-64 overflow-y-auto">
                   {hooks.map((hook, i) => <button key={i} onClick={() => handleApplyHook(hook)} className="w-full text-left p-2 text-sm hover:bg-slate-50 rounded">{hook}</button>)}
                </div>
             )}
             {showCtas && (
                <div className="absolute top-[110px] right-16 z-30 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-2 space-y-1 max-h-64 overflow-y-auto">
                   {ctas.map((cta, i) => <button key={i} onClick={() => handleApplyCTA(cta)} className="w-full text-left p-2 text-sm hover:bg-slate-50 rounded">{cta}</button>)}
                </div>
             )}

             {/* Editor Content */}
             <div className="flex-1 relative bg-slate-50/50 overflow-hidden flex flex-col">
                {loading && (
                   <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-20">
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                        <p className="text-base text-slate-700 font-medium">Crafting your post...</p>
                      </div>
                   </div>
                )}
                {viewMode === 'edit' ? (
                     <div 
                        ref={editorRef}
                        contentEditable
                        onInput={(e) => setGeneratedContent(e.currentTarget.innerHTML)}
                        className="w-full h-full p-8 outline-none text-slate-800 leading-relaxed text-base font-normal custom-scrollbar bg-transparent overflow-y-auto prose prose-sm max-w-none"
                     />
                  ) : (
                     <div className="w-full h-full p-8 overflow-y-auto custom-scrollbar bg-slate-100 flex justify-center">
                        <div className="w-full max-w-[550px] bg-white rounded-lg border border-slate-200 shadow-sm h-fit p-4">
                           <div className="flex gap-3 mb-3">
                              <img src={user.image} className="w-12 h-12 rounded-full" />
                              <div><h3 className="text-sm font-semibold">{user.name}</h3><p className="text-xs text-slate-500">{user.headline}</p></div>
                           </div>
                           <div className="text-sm text-slate-800 prose prose-sm" dangerouslySetInnerHTML={{ __html: generatedContent }} />
                           {generatedImage && <img src={generatedImage} className="mt-4 rounded-lg w-full object-cover border border-slate-100" />}
                           {generatedVideo && <video src={generatedVideo} controls className="mt-4 rounded-lg w-full border border-slate-100" />}
                        </div>
                     </div>
                )}
             </div>
             
             {/* Refine Input */}
             {generatedContent && (
                 <div className="p-3 border-t border-slate-100 bg-white shrink-0 flex gap-2">
                     <input type="text" placeholder="Ask AI to rewrite..." className="flex-1 px-4 py-2 rounded-lg border border-slate-300 text-sm" value={refineInstruction} onChange={(e) => setRefineInstruction(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRefine()} />
                     <button onClick={handleRefine} disabled={refining} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800">Refine</button>
                 </div>
             )}
         </div>

         {/* Multimedia Suite */}
         {generatedContent && (
             <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 shrink-0">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2"><ImageIcon className="w-4 h-4 text-pink-500" /> AI Multimedia Suite</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div className="border border-slate-100 rounded-lg p-3 bg-slate-50 flex flex-col items-center text-center">
                        {generatedImage ? (
                            <div className="relative group w-full">
                                <img src={generatedImage} className="w-full h-32 object-cover rounded-lg shadow-sm" />
                                <a href={generatedImage} download="thumbnail.png" className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-lg font-medium text-xs">Download</a>
                            </div>
                        ) : (
                            <div className="h-32 w-full flex items-center justify-center bg-slate-200 rounded-lg mb-2">
                                <ImageIcon className="w-8 h-8 text-slate-400" />
                            </div>
                        )}
                        <button onClick={handleGenerateImage} disabled={loadingImage} className="mt-2 w-full py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100 shadow-sm flex justify-center items-center gap-2">
                            {loadingImage ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-pink-500" />}
                            {generatedImage ? 'Regenerate Thumbnail' : 'Generate 2K Thumbnail'}
                        </button>
                    </div>

                    <div className="border border-slate-100 rounded-lg p-3 bg-slate-50 flex flex-col items-center text-center">
                         {generatedVideo ? (
                             <div className="relative group w-full">
                                 <video src={generatedVideo} className="w-full h-32 object-cover rounded-lg shadow-sm" />
                                 <a href={generatedVideo} download="video.mp4" className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-lg font-medium text-xs">Download</a>
                             </div>
                         ) : (
                             <div className="h-32 w-full flex items-center justify-center bg-slate-200 rounded-lg mb-2">
                                 <Video className="w-8 h-8 text-slate-400" />
                             </div>
                         )}
                         <button onClick={handleGenerateVideo} disabled={loadingVideo} className="mt-2 w-full py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100 shadow-sm flex justify-center items-center gap-2">
                             {loadingVideo ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Video className="w-3 h-3 text-purple-500" />}
                             {generatedVideo ? 'Regenerate Video' : 'Generate Viral Video (1080p)'}
                         </button>
                    </div>
                </div>
             </div>
         )}
      </div>
    </div>
  );
};