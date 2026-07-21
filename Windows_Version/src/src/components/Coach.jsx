import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Bot, User, AlertTriangle, RefreshCw, DownloadCloud, Square } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { globalAI } from '../utils/GlobalAI';
import { registerPlugin, Capacitor } from '@capacitor/core';

const WhisperPlugin = Capacitor.isNativePlatform() ? registerPlugin('WhisperPlugin') : null;
const crisisText = `If you're struggling or feeling overwhelmed, reaching out for support can make a difference. Suicide and crisis helplines are available to listen without judgment and help you through difficult moments. If you're concerned about a friend or loved one, encourage them to seek support as well.

Worldwide
If you're outside the United States, you can find crisis support resources for your country through Befrienders Worldwide (https://www.befrienders.org). You can also contact the Samaritans by emailing jo@samaritans.org or through their online contact options to connect with someone who will listen.

United States
Call or text the 988 Suicide & Crisis Lifeline by dialing 988.

Canada
You can find a local crisis centre through the Canadian Association for Suicide Prevention (https://suicideprevention.ca).
Youth under 18 can contact Kids Help Phone at 1-800-668-6868.

India
Reach out to AASRA, available 24 hours a day, at +91-22-27546669 or +91-22-27546667.
You can also email aasrahelpline@yahoo.com.

United Kingdom
Contact the Samaritans by calling 116 123.

France
Call SOS Help at (33) 01 46 21 46 46.

Australia
Contact Lifeline Australia at 13 11 14.

You don't have to face difficult thoughts or feelings alone. Support is available, and reaching out is a courageous first step.`;

export default function Coach({ xp }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [chatMode, setChatMode] = useState('normal'); // 'quick', 'normal', 'deep'
  
  const [interimText, setInterimText] = useState('');
  const messagesEndRef = useRef(null);
  const activeMsgIdRef = useRef(null);

  const messagesRef = useRef(messages);
  const chatModeRef = useRef(chatMode);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    chatModeRef.current = chatMode;
  }, [chatMode]);

  const getModeConfig = (mode) => {
    switch (mode) {
      case 'quick': 
        return { 
          params: { max_new_tokens: 200, temperature: 0.6 },
          prompt: "You are a helpful and cheerful AI assistant. Be extremely concise and answer in 1-3 sentences."
        };
      case 'deep':  
        return { 
          params: { max_new_tokens: 1500, temperature: 0.2 },
          prompt: "You are a helpful and cheerful AI assistant. Provide a highly detailed, comprehensive analysis. You must write 3-5 long paragraphs explaining the concepts in depth."
        };
      case 'normal':
      default:      
        return { 
          params: { max_new_tokens: 500, temperature: 0.7 },
          prompt: "You are a helpful and cheerful AI assistant. Explain things in the normal fashion in 1-2 paragraphs."
        };
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, downloadProgress]);

  useEffect(() => {
    const unsubscribe = globalAI.loadLLM({
      onProgress: (progress) => {
        if (progress.status === 'downloading') {
          setDownloadProgress(prev => ({ ...prev, [progress.file]: progress }));
        } else if (progress.status === 'done') {
          setDownloadProgress(prev => {
            if (!prev) return prev;
            const newProgress = { ...prev };
            delete newProgress[progress.file];
            return Object.keys(newProgress).length === 0 ? null : newProgress;
          });
        }
      },
      onReady: () => {
        setIsModelLoaded(true);
        setDownloadProgress(null);
        setAiError('');
      },
      onUpdate: (text) => {
        if (activeMsgIdRef.current) {
          setMessages(prev => prev.map(m => 
            m.id === activeMsgIdRef.current ? { ...m, text: text } : m
          ));
        }
      },
      onComplete: () => {
        setIsGenerating(false);
        activeMsgIdRef.current = null;
      },
      onError: (error) => {
        console.error("AI Error:", error);
        setAiError(error?.message || error || 'Offline AI failed to initialize.');
        setIsGenerating(false);
        if (activeMsgIdRef.current) {
          setMessages(prev => prev.map(m => 
            m.id === activeMsgIdRef.current ? { ...m, text: "I encountered an offline processing error. Please try again." } : m
          ));
        }
        activeMsgIdRef.current = null;
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Initialize Whisper Plugin and set up native listeners
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !WhisperPlugin) return;

    WhisperPlugin.loadModel().catch(e => console.error("Whisper load error", e));

    const stateListener = WhisperPlugin.addListener('onStateChange', (data) => {
      if (data.state === 'IDLE') {
        setIsListening(false);
      } else {
        setInterimText(data.state + '...');
      }
    });

    const transcriptListener = WhisperPlugin.addListener('onTranscription', (data) => {
      stopListeningAndProcess(data.text);
    });

    return () => {
      stateListener.then(l => l.remove());
      transcriptListener.then(l => l.remove());
    };
  }, []);

  const handleSend = () => {
    if (!input.trim() || isGenerating) return;
    
    const userText = input.trim();
    setInput('');
    
    const userMsg = { id: Date.now(), sender: 'user', type: 'text', text: userText };
    setMessages(prev => [...prev, userMsg]);

    const { params: modeParams, prompt: systemPrompt } = getModeConfig(chatMode);

    const crisisRegex = /\b(suicide|kill myself|depress(ed|ion|ing)?|hopeless|meaningless|end it all|self-harm|self harm|hurt myself|die)\b/i;
    if (crisisRegex.test(userText)) {
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          id: Date.now() + 1, 
          sender: 'coach', 
          type: 'crisis', 
          text: crisisText 
        }]);
        try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
      }, 500);
      return; 
    }

    const aiMsgId = Date.now() + 1;
    activeMsgIdRef.current = aiMsgId;
    setMessages(prev => [...prev, { id: aiMsgId, sender: 'coach', type: 'advice', text: "..." }]);
    setIsGenerating(true);

    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}

    const historyMessages = messages.filter(m => m.type !== 'crisis');

    const chatHistory = [
      { role: 'system', content: systemPrompt },
      ...historyMessages.map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text })),
      { role: 'user', content: userText }
    ];

    try {
      globalAI.generate(chatHistory, modeParams);
    } catch (error) {
      console.error("AI Error:", error);
      setAiError(error?.message || error || 'Offline AI is not ready.');
      setIsGenerating(false);
      activeMsgIdRef.current = null;
      setMessages(prev => prev.map(m =>
        m.id === aiMsgId ? { ...m, text: "The offline AI is not ready yet. Please wait a moment and try again." } : m
      ));
    }
  };

  const handleRefresh = () => {
    try { globalAI.stopGeneration(); } catch(e){}
    setIsGenerating(false);
    activeMsgIdRef.current = null;
    setMessages([{ id: Date.now(), sender: 'coach', type: 'advice', text: "Session refreshed! How can I help you grow today?" }]);
    setInput('');
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
  };

  const stopListeningAndProcess = async (finalText) => {
    if (Capacitor.isNativePlatform() && WhisperPlugin) {
      WhisperPlugin.stopListening();
    }
    setIsListening(false);
    setInterimText('');
    
    if (!finalText || !finalText.trim()) return;
    
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    
    const userMsgId = Date.now();
    const aiMsgId = Date.now() + 1;
    
    const trimmed = finalText.trim();
    
    setMessages(prev => [
      ...prev,
      { id: userMsgId, sender: 'user', type: 'text', text: trimmed },
      { id: aiMsgId, sender: 'coach', type: 'advice', text: "..." }
    ]);
    
    activeMsgIdRef.current = aiMsgId;
    setIsGenerating(true);

    const { params: modeParams, prompt: systemPrompt } = getModeConfig(chatModeRef.current);

    const crisisRegex = /\b(suicide|kill myself|depress(ed|ion|ing)?|hopeless|meaningless|end it all|self-harm|self harm|hurt myself|die)\b/i;
    if (crisisRegex.test(trimmed)) {
      setMessages(prev => prev.map(m => 
        m.id === aiMsgId ? { id: aiMsgId, sender: 'coach', type: 'crisis', text: crisisText } : m
      ));
      setIsGenerating(false);
      activeMsgIdRef.current = null;
      try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
      return;
    }

    const historyMessages = messagesRef.current.filter(m => m.type !== 'crisis');

    const chatHistory = [
      { role: 'system', content: systemPrompt },
      ...historyMessages.map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }))
    ];

    // Keep some delay before using Gemma 3 1B to ensure Whisper threads have completely yielded
    setTimeout(() => {
      globalAI.generate([...chatHistory, { role: 'user', content: trimmed }], modeParams);
    }, 800);
  };

  const toggleVoice = async () => {
    if (!Capacitor.isNativePlatform() || !WhisperPlugin) {
      alert("Voice input is only available on native platforms.");
      return;
    }
    if (isListening) {
      WhisperPlugin.stopListening();
      setIsListening(false);
      return;
    }

    try {
      setInterimText('Starting mic...');
      setIsListening(true);
      try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}

      await WhisperPlugin.startListening();
    } catch (e) {
      console.error("Whisper recognition failed", e);
      setIsListening(false);
      setInterimText('');
      alert("Microphone permission denied or failed to start.");
    }
  };

  const userMessageCount = messages.filter(m => m.sender === 'user').length;
  const isLimitReached = userMessageCount >= 10;

  let progressText = "";
  if (downloadProgress) {
    const files = Object.values(downloadProgress);
    if (files.length > 0) {
      const total = files.reduce((acc, f) => acc + (f.total || 0), 0);
      const loaded = files.reduce((acc, f) => acc + (f.loaded || 0), 0);
      if (total > 0) {
        progressText = `Downloading Offline AI: ${Math.round((loaded / total) * 100)}%`;
      } else {
        progressText = `Downloading Offline AI...`;
      }
    }
  }

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '800px', height: '80vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Bot size={20} color="var(--primary-color)" style={{ flexShrink: 0 }} />
          <div>
            <h1 className="text-gradient" style={{ fontSize: '1.2rem', margin: 0, lineHeight: 1.2 }}>Offline Chat</h1>
            <p className="text-muted" style={{ fontSize: '0.7rem', margin: 0 }}>100% private, offline chat. Discuss anything on your mind!</p>
          </div>
        </div>
        <button 
          className="btn btn-outline" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.6rem', fontSize: '0.7rem' }} 
          onClick={handleRefresh}
          title="Refresh Session"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <button className={`btn ${chatMode === 'quick' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChatMode('quick')} style={{flex: 1, padding: '0.3rem', fontSize: '0.65rem'}}>Quick</button>
        <button className={`btn ${chatMode === 'normal' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChatMode('normal')} style={{flex: 1, padding: '0.3rem', fontSize: '0.65rem'}}>Normal</button>
        <button className={`btn ${chatMode === 'deep' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChatMode('deep')} style={{flex: 1, padding: '0.3rem', fontSize: '0.65rem'}}>Deep Dive</button>
      </div>
      <div style={{ fontSize: '0.65rem', color: 'var(--text-main)', opacity: 0.8, marginBottom: '0.5rem', textAlign: 'center' }}>
        {chatMode === 'quick' && 'Quick mode provides fast, bite-sized answers.'}
        {chatMode === 'normal' && 'Normal mode provides balanced, standard-length advice.'}
        {chatMode === 'deep' && 'Deep Dive mode provides extensive, highly detailed explanations.'}
      </div>

      {(downloadProgress || !isModelLoaded) && (
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.1)', borderColor: 'var(--primary-color)', marginBottom: '0.5rem', padding: '0.5rem' }}>
          <DownloadCloud size={18} className="pulse-anim" color="var(--primary-color)" />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 'bold', marginBottom: '0.15rem', fontSize: '0.7rem' }}>{progressText || "Initializing Local AI..."}</div>
            <div style={{ background: 'rgba(255,255,255,0.1)', height: '3px', borderRadius: '1.5px', overflow: 'hidden' }}>
               <div style={{ background: 'var(--primary-color)', height: '100%', width: progressText.includes('%') ? progressText.split(': ')[1] : '0%', transition: 'width 0.2s' }}></div>
            </div>
          </div>
        </div>
      )}

      {aiError && (
        <div className="glass-panel" style={{ marginBottom: '0.5rem', borderColor: 'var(--danger)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-main)', padding: '0.5rem' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '0.15rem', color: 'var(--danger)', fontSize: '0.7rem' }}>Offline AI Error</div>
          <div style={{ fontSize: '0.75rem' }}>{aiError}</div>
        </div>
      )}

      <div className="glass-panel" style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.5rem' }}>
        {messages.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: '0.3rem' }}>
            {msg.sender === 'coach' && <Bot size={16} color="var(--primary-color)" style={{ flexShrink: 0 }} />}
            <div style={{ 
              maxWidth: '75%', padding: '0.4rem 0.6rem', borderRadius: '12px',
              borderBottomLeftRadius: msg.sender === 'coach' ? '3px' : '12px', borderBottomRightRadius: msg.sender === 'user' ? '3px' : '12px',
              background: msg.sender === 'user' ? 'linear-gradient(135deg, var(--primary-color), var(--accent-color))' : msg.type === 'crisis' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255, 255, 255, 0.05)',
              border: msg.type === 'crisis' ? '1px solid rgba(239, 68, 68, 0.5)' : '1px solid rgba(255,255,255,0.1)', color: msg.sender === 'user' ? '#fff' : 'var(--text-main)', lineHeight: 1.4, fontSize: '0.55rem'
            }}>
              {msg.type === 'crisis' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#ef4444', fontWeight: 'bold', marginBottom: '0.3rem', fontSize: '0.55rem' }}>
                  <AlertTriangle size={12} /> Safety Alert
                </div>
              )}
              <div style={{ whiteSpace: 'pre-wrap' }}>
                {msg.text.split(/(https?:\/\/[^\s]+|[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}|1-800-668-6868|\+91-22-2754666[97]|116 123|\(33\) 01 46 21 46 46|13 11 14|988)/g).map((part, i) => {
                  if (!part) return null;
                  if (part.match(/^https?:\/\//)) return <a key={i} href={part} target="_blank" rel="noopener noreferrer" style={{color: '#60a5fa', textDecoration: 'underline'}}>{part}</a>;
                  if (part.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/)) return <a key={i} href={`mailto:${part}`} style={{color: '#60a5fa', textDecoration: 'underline'}}>{part}</a>;
                  if (part.match(/^(1-800-668-6868|\+91-22-2754666[97]|116 123|\(33\) 01 46 21 46 46|13 11 14|988)$/)) return <a key={i} href={`tel:${part.replace(/[^\d+]/g, '')}`} style={{color: '#60a5fa', textDecoration: 'underline'}}>{part}</a>;
                  return <span key={i}>{part}</span>;
                })}
              </div>
            </div>
            {msg.sender === 'user' && <User size={16} color="var(--accent-color)" style={{ flexShrink: 0 }} />}
          </div>
        ))}
        {isGenerating && activeMsgIdRef.current === null && (
           <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: '0.3rem', color: 'var(--primary-color)' }}>
             <Bot size={14} className="pulse-anim" /> <span style={{ fontSize: '0.45rem', fontStyle: 'italic' }}>Thinking...</span>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {isListening && (
        <div className="glass-panel pulse-anim" style={{ 
          marginBottom: '0.5rem', padding: '0.75rem', 
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15))',
          borderColor: 'var(--primary-color)' 
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem', color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '0.65rem' }}>
            <Mic size={14} className="animate-pulse" /> Listening...
          </div>
          <div style={{ fontSize: '0.85rem', color: '#fff', fontStyle: 'italic', minHeight: '1.2rem' }}>
            {interimText}
          </div>
        </div>
      )}

      {isLimitReached ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '0.75rem', borderColor: 'var(--warning)', background: 'rgba(234, 179, 8, 0.05)', marginBottom: '0.25rem' }}>
          <h3 style={{ color: 'var(--warning)', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Session Limit Reached (10/10)</h3>
          <p className="text-muted text-sm" style={{ marginBottom: '0.5rem', fontSize: '0.65rem' }}>To maintain context boundaries and save memory, please refresh the session.</p>
          <button className="btn btn-primary" onClick={handleRefresh} style={{ background: 'var(--warning)', color: '#000', margin: '0 auto', padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}>Refresh Session</button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
          <button 
            className={`btn ${isListening ? 'btn-primary' : 'btn-outline'}`}
            onClick={toggleVoice}
            disabled={isGenerating || !isModelLoaded}
            style={{ padding: '0.4rem', borderRadius: '8px' }}
          >
            {isListening ? <Mic size={14} className="animate-pulse" /> : <MicOff size={14} />}
          </button>
          <input 
            type="text"
            className="input-field"
            placeholder={!isModelLoaded ? "Initializing local AI engine..." : "Ask for advice on sleep, focus, habits..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={isGenerating || !isModelLoaded || isListening}
            style={{ flex: 1, marginBottom: 0, padding: '0.4rem 0.6rem', fontSize: '0.75rem', height: 'auto', minHeight: 0 }}
          />
          {isGenerating ? (
            <button 
              className="btn btn-outline"
              onClick={() => globalAI.stopGeneration()}
              style={{ padding: '0.4rem', borderRadius: '8px', color: 'var(--danger)', borderColor: 'var(--danger)' }}
              title="Stop Generation"
            >
              <Square fill="currentColor" size={14} />
            </button>
          ) : (
            <button 
              className="btn btn-primary"
              onClick={handleSend}
              disabled={!input.trim() || !isModelLoaded || isListening}
              style={{ padding: '0.4rem', borderRadius: '8px' }}
            >
              <Send size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
