import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Send, 
  RefreshCw, 
  Layers, 
  Maximize2, 
  Minimize2, 
  Moon, 
  Sun, 
  Camera,
  Image as ImageIcon,
  ChevronRight,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { LuminaService, LuminaResponse } from './services/gemini';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: string;
  followUps?: LuminaResponse['followUps'];
  isSeries?: boolean;
  seriesImages?: string[];
}

export default function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lumina = useRef(new LuminaService());

  const loadingPhrases = [
    "Interpreting your vision...",
    "Setting the stage...",
    "Adjusting the lighting...",
    "Capturing the moment...",
    "Developing the visual narrative...",
    "Refining the textures...",
    "Lumina is visualizing..."
  ];

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        content: "Hello, I'm Lumina. Describe what you'd like to see, and I'll bring it to life."
      }]);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (text: string = input) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    let phraseIndex = 0;
    setLoadingMessage(loadingPhrases[0]);
    const interval = setInterval(() => {
      phraseIndex = (phraseIndex + 1) % loadingPhrases.length;
      setLoadingMessage(loadingPhrases[phraseIndex]);
    }, 2000);

    try {
      const lowerText = text.toLowerCase();
      
      if (lowerText === 'series') {
        // Handle series command
        const lastUserPrompt = [...messages].reverse().find(m => m.role === 'user')?.content || "A beautiful landscape";
        const seriesImages: string[] = [];
        
        for (let i = 0; i < 4; i++) {
          const res = await lumina.current.generateImage(`${lastUserPrompt} - variation ${i + 1}`);
          if (res.imageUrl) seriesImages.push(res.imageUrl);
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "Here is a series of four images exploring that theme with consistent visual language.",
          isSeries: true,
          seriesImages
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else if (lowerText === 'remix') {
        // Handle remix command
        const lastUserPrompt = [...messages].reverse().find(m => m.role === 'user')?.content || "A beautiful landscape";
        const seriesImages: string[] = [];
        
        for (let i = 0; i < 3; i++) {
          const res = await lumina.current.generateImage(`Remix this concept with a major twist: ${lastUserPrompt}`);
          if (res.imageUrl) seriesImages.push(res.imageUrl);
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "I've remixed your last request into three distinct variations.",
          isSeries: true,
          seriesImages
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        // Standard generation
        const response = await lumina.current.generateImage(text);
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.description,
          image: response.imageUrl,
          followUps: response.followUps
        };
        setMessages(prev => [...prev, assistantMessage]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: "I encountered a slight visual static. Could you try describing that again?"
      }]);
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-orange-900/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-900/10 rounded-full blur-[120px]" />
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex justify-between items-center backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Lumina</h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-widest text-white/40">
          <span>Visual Director</span>
          <div className="w-1 h-1 rounded-full bg-orange-500" />
          <span>v2.5</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-4xl mx-auto pt-24 pb-32 px-6">
        <div className="space-y-12">
          <AnimatePresence mode="popLayout">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                {msg.role === 'user' ? (
                  <div className="bg-white/5 border border-white/10 px-6 py-3 rounded-2xl max-w-[80%] text-white/90 shadow-xl">
                    {msg.content}
                  </div>
                ) : (
                  <div className="space-y-6 w-full">
                    <div className="flex items-start gap-4">
                      <div className="w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center mt-1">
                        <Sparkles className="w-3 h-3 text-orange-500" />
                      </div>
                      <p className="text-lg text-white/80 leading-relaxed max-w-2xl">
                        {msg.content}
                      </p>
                    </div>

                    {msg.image && (
                      <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                        className="relative group rounded-3xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50 aspect-square md:aspect-video"
                      >
                        <img 
                          src={msg.image} 
                          alt="Lumina Generation" 
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
                          <button className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 hover:bg-white/20 transition-colors">
                            <Maximize2 className="w-3 h-3" />
                            Expand View
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {msg.isSeries && msg.seriesImages && (
                      <div className="grid grid-cols-2 gap-4">
                        {msg.seriesImages.map((img, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.1 * i, duration: 0.5 }}
                            className="aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-xl"
                          >
                            <img src={img} alt={`Series ${i}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {msg.followUps && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6 }}
                        className="flex flex-wrap gap-3 pt-2"
                      >
                        <button 
                          onClick={() => handleSend(msg.followUps?.style)}
                          className="bg-white/5 border border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 transition-all group"
                        >
                          <span className="text-orange-500">🎨</span>
                          <span className="text-white/60 group-hover:text-white transition-colors">{msg.followUps.style}</span>
                        </button>
                        <button 
                          onClick={() => handleSend(msg.followUps?.lighting)}
                          className="bg-white/5 border border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 transition-all group"
                        >
                          <span className="text-orange-500">💡</span>
                          <span className="text-white/60 group-hover:text-white transition-colors">{msg.followUps.lighting}</span>
                        </button>
                        <button 
                          onClick={() => handleSend(msg.followUps?.scene)}
                          className="bg-white/5 border border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 transition-all group"
                        >
                          <span className="text-orange-500">🔁</span>
                          <span className="text-white/60 group-hover:text-white transition-colors">{msg.followUps.scene}</span>
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 text-white/40"
            >
              <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
              <span className="text-sm font-medium tracking-wide animate-pulse">{loadingMessage}</span>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 z-50 p-6 bg-gradient-to-t from-[#0a0502] via-[#0a0502]/90 to-transparent">
        <div className="max-w-4xl mx-auto relative">
          <div className="relative group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Describe what you'd like to see..."
              className="w-full bg-white/5 border border-white/10 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 rounded-2xl px-6 py-4 pr-16 text-lg placeholder:text-white/20 outline-none transition-all shadow-2xl backdrop-blur-xl"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-orange-500 hover:bg-orange-600 disabled:bg-white/5 disabled:text-white/10 rounded-xl flex items-center justify-center transition-all shadow-lg shadow-orange-500/20"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <div className="flex justify-center gap-6 mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white/20">
            <button onClick={() => handleSend('remix')} className="hover:text-orange-500 transition-colors">Remix</button>
            <button onClick={() => handleSend('series')} className="hover:text-orange-500 transition-colors">Series</button>
            <button onClick={() => handleSend('zoom out')} className="hover:text-orange-500 transition-colors">Zoom Out</button>
            <button onClick={() => handleSend('cinematic style')} className="hover:text-orange-500 transition-colors">Cinematic</button>
          </div>
        </div>
      </div>
    </div>
  );
}
