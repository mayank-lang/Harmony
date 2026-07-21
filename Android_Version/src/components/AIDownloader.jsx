import React, { useState, useEffect } from 'react';
import { globalAI } from '../utils/GlobalAI';
import { DownloadCloud, CheckCircle2, ChevronRight, HardDrive } from 'lucide-react';

export default function AIDownloader({ onComplete }) {
  const [llmProgress, setLlmProgress] = useState({});
  const [whisperProgress, setWhisperProgress] = useState({});
  const [status, setStatus] = useState('init'); // init, downloading_llm, downloading_whisper, complete
  const [error, setError] = useState(null);

  useEffect(() => {
    startDownload();
  }, []);

  const startDownload = () => {
    setStatus('downloading_llm');
    setError(null);
    
    globalAI.loadLLM({
      onProgress: (progress) => {
        if (progress.status === 'downloading' || progress.status === 'fetch_progress') {
          setLlmProgress(prev => ({ ...prev, [progress.file]: progress }));
        } else if (progress.status === 'done') {
          setLlmProgress(prev => {
            const next = { ...prev };
            delete next[progress.file];
            return next;
          });
        } else if (progress.status === 'native_progress') {
          setLlmProgress(prev => ({ 
            ...prev, 
            ['native_model']: {
              file: progress.message || 'Loading model...',
              loaded: progress.percent || 0,
              total: 100
            }
          }));
        }
      },
      onReady: () => {
        setStatus('downloading_whisper');
        globalAI.loadWhisper((wProg) => {
          if (wProg.status === 'downloading') {
            setWhisperProgress(prev => ({ ...prev, [wProg.file]: wProg }));
          } else if (wProg.status === 'done') {
            setWhisperProgress(prev => {
              const next = { ...prev };
              delete next[wProg.file];
              return next;
            });
          }
        }, () => {
          setStatus('complete');
          setTimeout(onComplete, 1500);
        }, (err) => {
          setError(err?.message || err || 'Whisper download failed');
        });
      },
      onError: (err) => {
        setError(err.message || 'Download failed');
      }
    });
  };

  const getActiveDownloads = () => {
    const combined = { ...llmProgress, ...whisperProgress };
    return Object.values(combined);
  };

  const activeDownloads = getActiveDownloads();
  const isDownloading = status === 'downloading_llm' || status === 'downloading_whisper';

  return (
    <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ 
          width: '80px', height: '80px', 
          borderRadius: '50%', 
          background: 'rgba(255,255,255,0.05)', 
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.5rem',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          {status === 'complete' ? (
            <CheckCircle2 size={40} color="var(--success)" />
          ) : (
            <DownloadCloud size={40} color="var(--primary-color)" className={isDownloading ? 'pulse-anim' : ''} />
          )}
        </div>
        <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Local AI Setup</h1>
        <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
          Harmony runs entirely on your device. We are downloading the secure, offline AI models (Gemma & Whisper) directly to your local storage.
        </p>
      </div>

      <div className="glass-panel" style={{ width: '100%', marginBottom: '2rem', textAlign: 'left', minHeight: '200px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <HardDrive size={18} /> 
          {status === 'complete' ? 'Setup Complete' : 'Downloading (~800MB)...'}
        </h3>
        
        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
            {error}
            <button className="btn" onClick={startDownload} style={{ marginTop: '1rem', width: '100%' }}>Retry</button>
          </div>
        )}

        {!error && status === 'complete' && (
          <div style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={16} /> Models cached locally. You're ready to go!
          </div>
        )}

        {!error && isDownloading && activeDownloads.length === 0 && (
          <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="spin-anim" style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid', borderTopColor: 'transparent', borderRadius: '50%' }}></span>
            Initializing download...
          </div>
        )}

        {!error && isDownloading && activeDownloads.map(file => {
          const percent = file.total > 0 ? ((file.loaded / file.total) * 100).toFixed(0) : "0";
          return (
            <div key={file.file} style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                <span style={{ color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }}>{file.file}</span>
                <span className="text-muted">{percent}%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${percent}%`, height: '100%', background: 'var(--primary-color)', transition: 'width 0.2s' }}></div>
              </div>
            </div>
          );
        })}
      </div>

      <button 
        className="btn btn-outline" 
        onClick={onComplete}
        style={{ width: '100%', padding: '1rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
      >
        Skip for now <ChevronRight size={18} />
      </button>

      <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: '1rem' }}>
        If you skip, the AI will download in the background when you first use the Coach or Magic Fill.
      </p>

    </div>
  );
}
