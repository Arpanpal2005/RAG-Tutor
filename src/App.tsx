import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Send, 
  BookOpen, 
  FileText, 
  BrainCircuit, 
  HelpCircle,
  Loader2,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  related?: string[];
  contextUsed?: boolean;
}

export default function App() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setUploading(true);
    const formData = new FormData();
    for (let i = 0; i < e.target.files.length; i++) {
      formData.append('files', e.target.files[i]);
    }

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: `Successfully uploaded and indexed ${e.target.files?.length} materials. You can now ask questions about them!` 
        }]);
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleQuery = async () => {
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: query };
    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      
      if (!res.ok || data.error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `⚠️ Error: ${data.error || 'Something went wrong. Please try again.'}`
        }]);
      } else {
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: data.answer,
          intent: data.intent,
          related: data.related,
          contextUsed: data.contextUsed
        };
        setMessages(prev => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Network error: Could not reach the server. Please check if it is running.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 selection:bg-indigo-500/30">
      {/* Header */}
       <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">

            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">AI Tutor</h1>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Multi-Modal RAG</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="h-6 w-px bg-slate-800" />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="group flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-all hover:border-indigo-500 hover:bg-slate-800 disabled:opacity-50"
            >
            {uploading ? <Loader2 size={18} className="animate-spin text-indigo-400" /> : <Upload size={18} className="text-indigo-400 transition-transform group-hover:-translate-y-0.5" />}
            Upload Materials
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              multiple 
              accept=".pdf,image/*,audio/*" 
              onChange={handleUpload}
            />
          </button>
        </div>
      </div>
    </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <>
          <div className="mb-12 text-center">
              <h2 className="mb-3 text-4xl font-extrabold tracking-tight text-white lg:text-5xl">
                Just <span className="text-indigo-400">ASK</span>
              </h2>
              <p className="text-lg text-slate-400 leading-relaxed">
                Upload notes, diagrams or generate MCQ
              </p>
            </div>

            {/* Chat Area */}
            <div className="mb-32 space-y-8">
          <AnimatePresence initial={false}>


            {messages.map((msg, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] rounded-3xl px-6 py-4 shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-tl-none'
                }`}>
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </div>
                  
                  {msg.related && msg.related.length > 0 && (
                    <div className="mt-4 border-t border-slate-800 pt-3">
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Related from Knowledge Graph</div>
                      <div className="flex flex-wrap gap-2">
                        {msg.related.map((concept, i) => (
                          <button 
                            key={i} 
                            onClick={() => setQuery(`Tell me more about ${concept}`)}
                            className="flex items-center gap-1 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-400 transition-colors hover:bg-indigo-500/20"
                          >
                            {concept}
                            <ChevronRight size={12} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.intent && (
                    <div className="mt-3 flex items-center justify-between text-[10px] font-medium text-slate-500">
                      <div className="flex items-center gap-1 uppercase tracking-tighter">
                        <Sparkles size={10} />
                        Mode: {msg.intent}
                      </div>
                      {msg.contextUsed && (
                        <div className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-400">RAG-Optimized</div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 border border-slate-800 shadow-sm">
                <Loader2 size={18} className="animate-spin text-indigo-400" />
                <span className="text-sm font-medium text-slate-400">Agent thinking...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Dock */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent">
          <div className="mx-auto max-w-3xl">
            <div className="relative flex items-center gap-2 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-2 shadow-2xl shadow-black/50 ring-1 ring-slate-800">
              <input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
                placeholder="Ask about Neural Networks, CNNs, or your files..."
                className="w-full bg-transparent px-4 py-3 text-white focus:outline-none placeholder:text-slate-500"
              />
              <button 
                onClick={handleQuery}
                disabled={loading || !query.trim()}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-900/20 transition-all hover:bg-indigo-700 hover:scale-105 active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 disabled:shadow-none"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </>
    </main>
  </div>
);
}
