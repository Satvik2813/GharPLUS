import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Mic, MicOff, Volume2, VolumeX, Loader2, Sparkles } from 'lucide-react';
import { minaniService } from '../services/gemini';
import { toast } from 'sonner';
import { cn } from './UI';

export function MinaniChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user'|'model', text: string}[]>([
    { role: 'model', text: 'Hi! I am MINANI, your personal GharPlus assistant. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);

  const chatRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const handleOpenMinani = (e: any) => {
      setIsOpen(true);
      if (e.detail?.message) {
        handleSend(e.detail.message);
      }
    };
    window.addEventListener('open_minani', handleOpenMinani);
    return () => window.removeEventListener('open_minani', handleOpenMinani);
  }, []);

  useEffect(() => {
    if (!chatRef.current) {
      chatRef.current = minaniService.createChat();
    }
    
    audioRef.current = new Audio();

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSend(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        toast.error('Microphone error. Please try again.');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend: string = input) => {
    if (!textToSend.trim()) return;

    const userMsg = textToSend.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const response = await chatRef.current.sendMessage({ message: userMsg });
      const responseText = response.text;

      setMessages(prev => [...prev, { role: 'model', text: responseText }]);

      if (audioEnabled) {
        const audioBase64 = await minaniService.generateSpeech(responseText);
        if (audioBase64 && audioRef.current) {
          const audioUrl = `data:audio/mp3;base64,${audioBase64}`;
          audioRef.current.src = audioUrl;
          audioRef.current.play();
        }
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to get response from MINANI');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition is not supported in this browser.');
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      // Stop any playing audio before listening
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-24 right-6 w-14 h-14 bg-primary rounded-full flex items-center justify-center shadow-lg shadow-[#E67E22]/20 z-40 transition-transform hover:scale-105",
          isOpen && "hidden"
        )}
      >
        <Sparkles className="text-foreground" size={24} />
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/60 z-50"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 h-[85vh] bg-card rounded-t-[24px] z-50 flex flex-col overflow-hidden border-t border-border"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-border bg-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <Sparkles className="text-primary" size={20} />
                  </div>
                  <div>
                    <h3 className="text-foreground font-bold text-lg">MINANI</h3>
                    <p className="text-muted-foreground text-xs">AI Assistant</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAudioEnabled(!audioEnabled)}
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {audioEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "max-w-[80%] rounded-2xl p-3",
                      msg.role === 'user' 
                        ? "bg-primary text-primary-foreground ml-auto rounded-tr-sm" 
                        : "bg-[#2C2C2E] text-foreground mr-auto rounded-tl-sm"
                    )}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  </div>
                ))}
                {isLoading && (
                  <div className="bg-[#2C2C2E] text-foreground mr-auto rounded-2xl rounded-tl-sm p-4 max-w-[80%]">
                    <Loader2 className="animate-spin text-primary" size={20} />
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 bg-card border-t border-border">
                <div className="flex items-end gap-2">
                  <div className="flex-1 bg-[#2C2C2E] rounded-[20px] border border-border focus-within:border-primary transition-colors overflow-hidden flex items-center min-h-[52px] px-2">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Ask MINANI..."
                      className="flex-1 bg-transparent text-foreground px-3 py-3 outline-none text-sm"
                    />
                    <button
                      onClick={toggleListening}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        isListening ? "bg-secondary text-secondary-foreground animate-pulse" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                  </div>
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isLoading}
                    className="w-[52px] h-[52px] bg-primary rounded-full flex items-center justify-center text-foreground disabled:opacity-50 transition-colors shrink-0"
                  >
                    <Send size={20} className="ml-1" />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
