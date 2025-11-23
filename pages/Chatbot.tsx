import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Trash2, Info, ExternalLink } from 'lucide-react';
import { createChatSession } from '../services/geminiService';
import { Chat, GenerateContentResponse } from '@google/genai';

interface Message {
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  sources?: { title?: string; uri: string }[];
}

export const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hello! I'm your AI Assistant. I can browse the internet to help you with up-to-date LinkedIn strategy. Ask me anything!" }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Chat Session
  useEffect(() => {
    chatSessionRef.current = createChatSession(useThinking);
    if (messages.length > 1) {
       setMessages([{ role: 'model', text: "I've switched modes. Starting a new conversation context." }]);
    }
  }, [useThinking]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue.trim();
    setInputValue('');
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);

    try {
      if (!chatSessionRef.current) {
         chatSessionRef.current = createChatSession(useThinking);
      }

      const result = await chatSessionRef.current.sendMessageStream({ message: userText });
      
      setMessages(prev => [...prev, { role: 'model', text: '', isThinking: useThinking, sources: [] }]);
      
      let fullText = '';
      let allSources: { title?: string; uri: string }[] = [];

      for await (const chunk of result) {
        const c = chunk as GenerateContentResponse;
        const chunkText = c.text;
        
        // Collect sources from grounding metadata
        if (c.candidates?.[0]?.groundingMetadata?.groundingChunks) {
            const newSources = c.candidates[0].groundingMetadata.groundingChunks
                .filter((gc: any) => gc.web?.uri)
                .map((gc: any) => ({ title: gc.web.title, uri: gc.web.uri }));
            allSources = [...allSources, ...newSources];
        }

        if (chunkText) {
          fullText += chunkText;
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage.role === 'model') {
              lastMessage.text = fullText;
              // Deduplicate sources
              const uniqueUris = new Set();
              lastMessage.sources = allSources.filter(s => {
                  if (uniqueUris.has(s.uri)) return false;
                  uniqueUris.add(s.uri);
                  return true;
              });
            }
            return newMessages;
          });
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
      setMessages([{ role: 'model', text: "Chat cleared. How can I help you?" }]);
      chatSessionRef.current = createChatSession(useThinking);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Bot className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">AI Assistant</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1">
               Powered by Gemini
               {useThinking ? <span className="text-amber-600 font-medium ml-1">• Thinking Mode</span> : <span className="text-green-600 font-medium ml-1">• Search Enabled</span>}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
                <Sparkles className={`w-4 h-4 ${useThinking ? 'text-amber-500' : 'text-slate-400'}`} />
                <label className="text-sm font-medium text-slate-700 cursor-pointer select-none flex items-center gap-2">
                    Thinking Mode
                    <input 
                        type="checkbox" 
                        checked={useThinking} 
                        onChange={(e) => setUseThinking(e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                    />
                </label>
                <div className="group relative">
                   <Info className="w-4 h-4 text-slate-400 cursor-help" />
                   <div className="absolute right-0 top-6 w-64 bg-slate-800 text-white text-xs p-2 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      Enables deep reasoning. May increase response time.
                   </div>
                </div>
            </div>
            <button 
                onClick={handleClearChat} 
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Clear Chat"
            >
                <Trash2 className="w-5 h-5" />
            </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50/50">
        {messages.map((msg, index) => (
          <div key={index} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`
                w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-blue-600'}
            `}>
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            
            <div className="flex flex-col max-w-[80%]">
                <div className={`
                    rounded-2xl px-5 py-3 text-sm leading-relaxed shadow-sm
                    ${msg.role === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-none' 
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'}
                `}>
                    <div className="whitespace-pre-wrap font-normal">
                        {msg.text}
                    </div>
                    {msg.role === 'model' && msg.text === '' && isLoading && (
                        <div className="flex gap-1 h-5 items-center">
                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                    )}
                </div>
                
                {/* Sources Display */}
                {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                        {msg.sources.map((source, i) => (
                            <a 
                                key={i}
                                href={source.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] bg-white border border-slate-200 px-2 py-1 rounded-full text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-colors"
                            >
                                <ExternalLink className="w-3 h-3" />
                                {source.title || 'Source'}
                            </a>
                        ))}
                    </div>
                )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleSendMessage} className="relative">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={useThinking ? "Ask a complex question..." : "Type your message..."}
            disabled={isLoading}
            className="w-full pl-4 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm text-slate-800 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className={`
                absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all
                ${!inputValue.trim() || isLoading 
                    ? 'text-slate-300 cursor-not-allowed' 
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'}
            `}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="text-center mt-2">
            <p className="text-[10px] text-slate-400">
                AI uses Google Search to find latest info. Double check facts.
            </p>
        </div>
      </div>
    </div>
  );
};