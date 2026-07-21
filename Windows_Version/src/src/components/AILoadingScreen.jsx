import React, { useEffect, useState, useRef } from 'react';
import { Bot, DownloadCloud, ChevronRight } from 'lucide-react';
import { globalAI } from '../utils/GlobalAI';

export default function AILoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Initializing Engine...");
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let isMounted = true;

    globalAI.loadLLM({
      onProgress: (prog) => {
        if (!isMounted) return;
        if (prog.status === 'downloading') {
          // prog.loaded / prog.total
          if (prog.total) {
            const pct = Math.round((prog.loaded / prog.total) * 100);
            setProgress(pct);
            setStatusText(`Loading Model Weights (${pct}%)...`);
          }
        }
      },
      onReady: () => {
        if (!isMounted) return;
        setProgress(100);
        setStatusText("AI Engine Ready!");
        setTimeout(() => {
          if (onCompleteRef.current) onCompleteRef.current();
        }, 1000);
      },
      onError: (err) => {
        if (!isMounted) return;
        setStatusText("Error: " + (err?.message || err || "Unknown"));
        console.error("AI loading screen error state reached:", err);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (showLogs) {
      setLogs([...(window.debugLogs || [])]);
      const interval = setInterval(() => {
        setLogs([...(window.debugLogs || [])]);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [showLogs]);

  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', padding: '2rem', textAlign: 'center' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '500px', width: '100%', padding: '3rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', background: 'rgba(99, 102, 241, 0.05)', borderColor: 'var(--primary-color)' }}>
        
        <div style={{ position: 'relative', width: '80px', height: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'rgba(99,102,241,0.1)', borderRadius: '50%', marginBottom: '1rem' }}>
          <Bot size={40} color="var(--primary-color)" className={progress < 100 ? "pulse-anim" : ""} />
          {progress < 100 && (
            <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              <circle cx="40" cy="40" r="38" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle cx="40" cy="40" r="38" fill="none" stroke="var(--primary-color)" strokeWidth="4" strokeDasharray="238" strokeDashoffset={238 - (238 * progress) / 100} style={{ transition: 'stroke-dashoffset 0.2s' }} />
            </svg>
          )}
        </div>

        <div>
          <h2 className="text-gradient" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Loading Local AI Engine</h2>
          <p className="text-muted" style={{ lineHeight: '1.6' }}>
            This is a <strong>one-time process</strong> to load the AI into your device's secure environment. 
            Once loaded, the AI runs <strong>100% offline</strong> with zero privacy risks.
          </p>
        </div>

        <div style={{ width: '100%', margin: '1rem 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><DownloadCloud size={16} /> {statusText}</span>
            <span>{progress}%</span>
          </div>
          <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.max(5, progress)}%`, background: 'linear-gradient(90deg, var(--primary-color), var(--accent-color))', transition: 'width 0.3s ease' }}></div>
          </div>
        </div>

        <button 
          className="btn btn-outline" 
          onClick={onComplete}
          style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          Skip for now <ChevronRight size={18} />
        </button>

        <div style={{ marginTop: '1rem', width: '100%' }}>
          <button 
            className="btn btn-outline"
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', opacity: 0.7 }}
            onClick={() => setShowLogs(!showLogs)}
          >
            {showLogs ? "Hide Diagnostics" : "Show Diagnostics"}
          </button>
          
          {showLogs && (
            <div style={{ 
              marginTop: '1rem', 
              background: 'rgba(0,0,0,0.5)', 
              borderRadius: '8px', 
              padding: '1rem', 
              textAlign: 'left', 
              fontSize: '0.75rem', 
              fontFamily: 'monospace',
              maxHeight: '200px', 
              overflowY: 'auto',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#34d399'
            }}>
              {logs.length === 0 ? (
                <div style={{ color: '#9ca3af' }}>No logs recorded yet.</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} style={{ 
                    marginBottom: '0.4rem', 
                    color: log.type === 'error' ? '#f87171' : log.type === 'warn' ? '#fbbf24' : '#34d399',
                    wordBreak: 'break-all',
                    whiteSpace: 'pre-wrap'
                  }}>
                    [{log.time}] [{log.type.toUpperCase()}] {log.text}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
