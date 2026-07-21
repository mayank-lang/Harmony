import { useState, useEffect, useRef, useMemo } from 'react';
import { BookOpen, Send, Clock, Sun, Moon, CalendarDays, Zap, X, Mic, MicOff, Book, ChevronLeft, ChevronRight, Download, FileText, ImagePlus } from 'lucide-react';
import { globalAI } from '../utils/GlobalAI';
import { registerPlugin, Capacitor } from '@capacitor/core';

const WhisperPlugin = Capacitor.isNativePlatform() ? registerPlugin('WhisperPlugin') : null;
import { jsPDF } from 'jspdf';
import { Filesystem, Directory } from '@capacitor/filesystem';
import confetti from 'canvas-confetti';

export default function Journal({ onJournalAdded }) {
  const [entry, setEntry] = useState('');
  const [entries, setEntries] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('growthos_journals')) || [];
    } catch (e) {
      console.error("Error loading journal entries:", e);
      return [];
    }
  });
  
  const [attachedImage, setAttachedImage] = useState(null);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 1000;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH || height > MAX_HEIGHT) {
          const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setAttachedImage(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset file input so same file can be uploaded again
  };

  const [isBrainDumpActive, setIsBrainDumpActive] = useState(false);
  const [dumpTimer, setDumpTimer] = useState(300); // 5 mins
  const [dumpText, setDumpText] = useState('');

  // Speech Recognition State
  const [isListening, setIsListening] = useState(false);
  const [activeVoiceTarget, setActiveVoiceTarget] = useState(null);
  const activeVoiceTargetRef = useRef(null);
  const whisperListenersRegistered = useRef(false);

  const [logPage, setLogPage] = useState(0);
  const ENTRIES_PER_PAGE = 2;
  const [isExporting, setIsExporting] = useState(false);



  const exportPDF = async (timeframe) => {
    try {
      setIsExporting(true);
      const doc = new jsPDF('p', 'mm', 'a4');
      let entriesToExport = [];
      
      if (timeframe === 'day') {
         entriesToExport = groupedEntries[showEntriesDay] || [];
      } else if (timeframe === 'month') {
         entriesToExport = entries.filter(e => {
            const d = new Date(e.date.split(',')[0].trim());
            return d.getMonth() === viewMonth && d.getFullYear() === parseInt(viewYear);
         });
      } else if (timeframe === 'year') {
         entriesToExport = entries.filter(e => {
            const d = new Date(e.date.split(',')[0].trim());
            return d.getFullYear() === parseInt(viewYear);
         });
      }

      if (entriesToExport.length === 0) {
        alert("No entries to export for this timeframe.");
        setIsExporting(false);
        return;
      }

      const grouped = {};
      entriesToExport.forEach(e => {
         const d = e.date.split(',')[0].trim();
         if (!grouped[d]) grouped[d] = [];
         grouped[d].push(e);
      });

      const drawNotebookPage = (doc) => {
        // Cream/parchment background
        doc.setFillColor(253, 248, 240);
        doc.rect(0, 0, 210, 297, 'F');
        
        // Left binding gutter shadow (layered to simulate depth)
        doc.setFillColor(235, 225, 210);
        doc.rect(0, 0, 15, 297, 'F');
        doc.setFillColor(220, 205, 185);
        doc.rect(0, 0, 8, 297, 'F');
        
        // Faint sepia horizontal lines (bounded by left and right margins)
        doc.setDrawColor(225, 210, 195);
        doc.setLineWidth(0.3);
        for (let lineY = 30; lineY < 280; lineY += 8) {
          doc.line(20, lineY, 195, lineY);
        }
      };

      drawNotebookPage(doc);
      let y = 30;
      
      const dateKeys = Object.keys(grouped).sort((a,b) => new Date(b) - new Date(a));
      for (const dateStr of dateKeys) {
         if (y > 270) { doc.addPage(); drawNotebookPage(doc); y = 30; }
         
         doc.setFont("times", "bolditalic");
         doc.setFontSize(18);
         doc.setTextColor(40, 40, 120);
         doc.text(new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), 30, y - 2);
         y += 16;
         
         for (const entry of grouped[dateStr]) {
            if (y > 270) { doc.addPage(); drawNotebookPage(doc); y = 30; }
            
            doc.setFont("times", "bold");
            doc.setFontSize(11);
            doc.setTextColor(160, 60, 60);
            const timeStr = entry.date.split(',')[1]?.trim() || entry.date;
            doc.text(timeStr, 30, y - 2);
            y += 8;
            
            doc.setFont("times", "italic");
            doc.setFontSize(14);
            doc.setTextColor(30, 30, 30);
            const lines = doc.splitTextToSize(entry.text, 160);
            for (const line of lines) {
               if (y > 270) { doc.addPage(); drawNotebookPage(doc); y = 30; }
               doc.text(line, 30, y - 2);
               y += 8;
            }
            y += 8;

            if (entry.image) {
              const dims = await new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                  if (!img.width || !img.height) {
                    resolve({ w: 80, h: 80 });
                    return;
                  }
                  const maxW = 120;
                  const maxH = 120;
                  const scale = Math.min(maxW / img.width, maxH / img.height);
                  resolve({ w: img.width * scale, h: img.height * scale });
                };
                img.onerror = () => resolve({ w: 80, h: 80 });
                img.src = entry.image;
              });

              if (y + dims.h > 270) { 
                doc.addPage(); 
                drawNotebookPage(doc); 
                y = 30; 
              }

              doc.addImage(entry.image, 'JPEG', 30, y - 6, dims.w, dims.h, '', 'FAST');
              
              // Align next text to the ruled lines (grid of 8mm)
              const addedHeight = dims.h + 8;
              y += Math.ceil(addedHeight / 8) * 8;
            }
         }
         y += 8;
      }

      const pdfBase64 = doc.output('datauristring').split(',')[1];
      const fileName = `Harmony_Journal_${timeframe}_${Date.now()}.pdf`;

      try {
         await Filesystem.writeFile({
            path: fileName,
            data: pdfBase64,
            directory: Directory.Documents,
         });
         alert(`Saved successfully to Documents/${fileName}`);
      } catch (fsError) {
         console.error("FS Error, falling back to browser download:", fsError);
         doc.save(fileName);
      }
    } catch(e) {
      console.error(e);
      alert("Error generating PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  // Edit State
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editEntryText, setEditEntryText] = useState('');

  // Log Book (Antique Calendar) State
  const [isLogBookOpen, setIsLogBookOpen] = useState(false);
  const [viewYear, setViewYear] = useState(new Date().getFullYear().toString());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  const [touchStartX, setTouchStartX] = useState(null);
  const [showEntriesDay, setShowEntriesDay] = useState(null);
  const [noEntriesToast, setNoEntriesToast] = useState(false);

  useEffect(() => {
     if(showEntriesDay) setLogPage(0);
  }, [showEntriesDay]);

  const handleEditEntry = (entry) => {
    setEditingEntryId(entry.id);
    setEditEntryText(entry.text);
  };

  const handleSaveEdit = (id) => {
    const newEntries = entries.map(e => e.id === id ? { ...e, text: editEntryText } : e);
    setEntries(newEntries);
    localStorage.setItem('growthos_journals', JSON.stringify(newEntries));
    setEditingEntryId(null);
  };

  const handleDeleteEntry = (id) => {
    if (confirm("Are you sure you want to delete this entry?")) {
      const newEntries = entries.filter(e => e.id !== id);
      setEntries(newEntries);
      localStorage.setItem('growthos_journals', JSON.stringify(newEntries));
      
      // Close overlay if no entries left for that day
      const searchStr = showEntriesDay;
      const remainingForDay = newEntries.filter(e => e.type !== 'Brain Dump' && e.date.split(',')[0].trim() === searchStr);
      if (remainingForDay.length === 0) {
        setShowEntriesDay(null);
      }
    }
  };

  const groupedEntries = useMemo(() => {
    const groups = {};
    const validEntries = entries.filter(e => e.type !== 'Brain Dump');
    validEntries.forEach(e => {
      const dateString = e.date ? e.date.split(',')[0].trim() : new Date().toLocaleDateString('en-US');
      if (!groups[dateString]) groups[dateString] = [];
      groups[dateString].push(e);
    });
    return groups;
  }, [entries]);

  // Initialize WhisperPlugin listeners for auto-stop on silence
  useEffect(() => {
    if (!WhisperPlugin) return;

    WhisperPlugin.loadModel().catch(e => console.error("Journal Whisper load error:", e));

    const stateListener = WhisperPlugin.addListener('onStateChange', (data) => {
      if (data.state === 'IDLE') {
        setIsListening(false);
      }
    });

    const transcriptListener = WhisperPlugin.addListener('onTranscription', (data) => {
      const text = data.text?.trim();
      setIsListening(false);
      setActiveVoiceTarget(null);
      if (!text) return;

      const target = activeVoiceTargetRef.current;
      if (target === 'dump') {
        setDumpText(prev => prev + text + " ");
      } else {
        setEntry(prev => prev + text + " ");
      }
      activeVoiceTargetRef.current = null;
    });

    return () => {
      stateListener.then(l => l.remove());
      transcriptListener.then(l => l.remove());
    };
  }, []);

  const toggleListening = async (target) => {
    if (!WhisperPlugin) {
      alert("Voice input is only available on mobile devices.");
      return;
    }

    if (isListening) {
      WhisperPlugin.stopListening();
      setIsListening(false);
      setActiveVoiceTarget(null);
      activeVoiceTargetRef.current = null;
      return;
    }

    try {
      activeVoiceTargetRef.current = target;
      setActiveVoiceTarget(target);
      setIsListening(true);
      await WhisperPlugin.startListening();
    } catch (e) {
      console.error("Whisper recognition failed", e);
      setIsListening(false);
      setActiveVoiceTarget(null);
      activeVoiceTargetRef.current = null;
      alert("Microphone permission denied or not supported.");
    }
  };

  const templates = {
    morning: "🌅 Morning Intention:\nWhat is one thing that would make today great?\n- \n\nHow do I want to feel today?\n- ",
    evening: "🌙 Evening Review:\nWhat went well today?\n- \n\nWhat could I improve tomorrow?\n- \n\nI am grateful for:\n- ",
    weekly: "📅 Weekly Summary:\nSummarize this week in one sentence:\n- \n\nEnergy levels (1-5) and patterns noticed:\n- \n\nKey lesson learned:\n- "
  };

  const handleTemplate = (type) => setEntry(templates[type]);

  const saveEntry = (textToSave, type = 'Reflection') => {
    if (textToSave.trim() || attachedImage) {
      const newEntries = [{ id: Date.now(), type, text: textToSave, image: attachedImage, date: new Date().toLocaleString('en-US') }, ...entries];
      setEntries(newEntries);
      localStorage.setItem('growthos_journals', JSON.stringify(newEntries));
      if (onJournalAdded) onJournalAdded();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveEntry(entry, 'Reflection');
    setEntry('');
    setAttachedImage(null);
  };

  const handleFinishBrainDump = () => {
    setIsBrainDumpActive(false);
    setDumpText('');
    setDumpTimer(300);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  };

  const handleCancelBrainDump = () => {
    setIsBrainDumpActive(false);
    setDumpText('');
    setDumpTimer(300);
  };

  useEffect(() => {
    let interval = null;
    if (isBrainDumpActive && dumpTimer > 0) {
      interval = setInterval(() => setDumpTimer(t => t - 1), 1000);
    } else if (dumpTimer === 0 && isBrainDumpActive) {
      handleFinishBrainDump();
    }
    return () => clearInterval(interval);
  }, [isBrainDumpActive, dumpTimer]);

  const dumpMins = Math.floor(dumpTimer / 60);
  const dumpSecs = dumpTimer % 60;

  // Antique Calendar Logic
  const handleSwipe = (direction) => {
    if (direction === 'left') {
      if (viewMonth === 11) { setViewMonth(0); setViewYear((parseInt(viewYear)+1).toString()); }
      else { setViewMonth(viewMonth + 1); }
    } else {
      if (viewMonth === 0) { setViewMonth(11); setViewYear((parseInt(viewYear)-1).toString()); }
      else { setViewMonth(viewMonth - 1); }
    }
  };

  const generateCalendarDays = () => {
    const y = parseInt(viewYear) || new Date().getFullYear();
    const m = viewMonth;
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    
    const cells = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} />);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const searchStr = `${m + 1}/${d}/${y}`;
      const hasEntry = !!groupedEntries[searchStr];
      
      cells.push(
        <div 
          key={d} 
          onClick={() => {
            if (hasEntry) {
              setShowEntriesDay(searchStr);
            } else {
              setNoEntriesToast(true);
              setTimeout(() => setNoEntriesToast(false), 2000);
            }
          }}
          style={{
            padding: '10px 0', cursor: 'pointer', borderRadius: '4px',
            background: hasEntry ? 'rgba(139, 90, 43, 0.2)' : 'transparent',
            border: hasEntry ? '1px solid #8B5A2B' : '1px solid transparent',
            color: '#4a3b32', fontWeight: hasEntry ? 'bold' : 'normal',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = 'rgba(139, 90, 43, 0.3)'}
          onMouseLeave={(e) => e.target.style.background = hasEntry ? 'rgba(139, 90, 43, 0.2)' : 'transparent'}
        >
          {d}
        </div>
      );
    }
    return cells;
  };

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '800px' }}>
      
      {/* Immersive Brain Dump Modal */}
      {isBrainDumpActive && (
        <div className="animate-fade-in" style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(11, 15, 25, 0.9)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="glass-panel" style={{
            width: '90vw', height: '80vh', display: 'flex', flexDirection: 'column',
            background: 'var(--surface-color)', padding: 0, overflow: 'hidden',
            border: '1px solid var(--warning)', boxShadow: '0 0 30px rgba(234, 179, 8, 0.1)'
          }}>
            <div style={{ padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--surface-border)' }}>
              <div className="flex items-center gap-4">
              <Zap size={28} style={{ color: 'var(--warning)' }} />
              <div>
                <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Brain Dump Mode</h2>
                <div className="text-muted" style={{ fontFamily: 'monospace', fontSize: '1rem' }}>
                  {dumpMins}:{dumpSecs.toString().padStart(2, '0')} remaining
                </div>
              </div>
            </div>
            <div className="flex items-center" style={{ gap: '0.75rem' }}>
              <span style={{ fontStyle: 'italic', marginRight: '1rem', fontSize: '0.75rem', color: 'var(--warning)' }}>
                Note: This dump is completely ephemeral. It will NOT be saved.
              </span>
              <button className="btn btn-primary text-sm" onClick={handleFinishBrainDump} style={{ padding: '0.5rem 1rem' }}>
                Finish & Discard
              </button>
                <button className="btn btn-outline text-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)', padding: '0.5rem 1rem' }} onClick={handleCancelBrainDump}>
                  <X size={16} /> Cancel
                </button>
              </div>
            </div>
            <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <textarea
                autoFocus
                value={dumpText}
                onChange={(e) => setDumpText(e.target.value)}
                placeholder="Just start typing or speaking. Don't edit, don't stop. Get everything out of your head..."
                style={{ 
                  flex: 1, padding: '2rem', fontSize: '1.2rem', lineHeight: 1.6, 
                  border: 'none', background: 'transparent', resize: 'none', outline: 'none',
                  fontFamily: 'var(--font-main)'
                }}
              />
              <button 
                onClick={() => toggleListening('dump')}
                className="hover-scale"
                style={{ 
                  position: 'absolute', bottom: '2rem', right: '2rem',
                  background: isListening && activeVoiceTarget === 'dump' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255,255,255,0.05)',
                  border: isListening && activeVoiceTarget === 'dump' ? '1px solid var(--danger)' : '1px solid var(--surface-border)',
                  color: isListening && activeVoiceTarget === 'dump' ? 'var(--danger)' : 'var(--text-muted)',
                  borderRadius: '50%', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: isListening && activeVoiceTarget === 'dump' ? '0 0 20px rgba(239, 68, 68, 0.4)' : 'none',
                  cursor: 'pointer', transition: 'all 0.3s ease'
                }}
              >
                {isListening && activeVoiceTarget === 'dump' ? <Mic size={28} className="pulse-anim" /> : <MicOff size={28} />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Journal View */}
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <div className="flex items-center" style={{ gap: '0.75rem' }}>
          <BookOpen size={32} className="text-gradient" />
          <h1 className="text-gradient" style={{ fontSize: '2rem' }}>Guided Reflection</h1>
        </div>
        <button 
          className="btn flex items-center" 
          style={{ background: 'rgba(234, 179, 8, 0.15)', color: 'var(--warning)', border: '1px solid var(--warning)', gap: '0.5rem' }}
          onClick={() => { setDumpTimer(300); setIsBrainDumpActive(true); }}
        >
          <Zap size={18} fill="currentColor" /> 5-Min Brain Dump
        </button>
      </div>

      <div className="flex" style={{ gap: '0.15rem', marginBottom: '1.5rem' }}>
        <button className="btn btn-outline" style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleTemplate('morning')}>
          <Sun size={14} style={{ color: 'var(--warning)', marginRight: '4px' }} /> Morning
        </button>
        <button className="btn btn-outline" style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleTemplate('evening')}>
          <Moon size={14} style={{ color: 'var(--primary-color)', marginRight: '4px' }} /> Evening
        </button>
        <button className="btn btn-outline" style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleTemplate('weekly')}>
          <CalendarDays size={14} style={{ color: 'var(--success)', marginRight: '4px' }} /> Weekly
        </button>
      </div>

      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSubmit}>
          <div style={{ position: 'relative' }}>
            <textarea
              value={entry}
              onChange={(e) => setEntry(e.target.value)}
              placeholder="Select a template above, or free-write/dictate your thoughts here..."
              rows="8"
              style={{ marginBottom: '1rem', resize: 'vertical', width: '100%', paddingRight: '4rem' }}
            />
            {attachedImage && (
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
                <img src={attachedImage} alt="Attached" style={{ maxHeight: '150px', borderRadius: '8px', border: '2px solid var(--surface-border)' }} />
                <button type="button" onClick={() => setAttachedImage(null)} style={{ position: 'absolute', top: '-10px', right: '-10px', background: 'var(--danger)', color: '#fff', borderRadius: '50%', padding: '4px', border: 'none', cursor: 'pointer' }}><X size={14} /></button>
              </div>
            )}
            
            <label className="hover-scale" style={{ 
                position: 'absolute', bottom: '2rem', right: '4rem',
                color: 'var(--text-muted)',
                borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all 0.3s ease'
              }}>
              <ImagePlus size={20} />
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </label>

            <button 
              type="button"
              onClick={() => toggleListening('entry')}
              className="hover-scale"
              style={{ 
                position: 'absolute', bottom: '2rem', right: '1rem',
                background: isListening && activeVoiceTarget === 'entry' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
                border: 'none',
                color: isListening && activeVoiceTarget === 'entry' ? 'var(--danger)' : 'var(--text-muted)',
                borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all 0.3s ease'
              }}
            >
              {isListening && activeVoiceTarget === 'entry' ? <Mic size={20} className="pulse-anim" /> : <MicOff size={20} />}
            </button>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted text-sm">Consistent reflection builds self-awareness.</span>
            <button type="submit" className="btn btn-primary" disabled={!entry.trim() && !attachedImage}>
              <Send size={18} /> Save Entry
            </button>
          </div>
        </form>
      </div>

      {/* Log Book Trigger Button */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '3rem' }}>
        <button 
          onClick={() => setIsLogBookOpen(true)}
          className="btn hover-scale"
          style={{ 
            background: 'linear-gradient(135deg, #8B5A2B 0%, #6B4226 100%)', 
            color: '#f4e4bc', border: '2px solid #5A351D', borderRadius: '12px',
            padding: '1.5rem 3rem', display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: '0.75rem', boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold',
            position: 'relative', overflow: 'hidden'
          }}
        >
          <div style={{ position: 'absolute', left: '15px', top: 0, bottom: 0, width: '3px', background: 'rgba(0,0,0,0.3)' }} />
          <Book size={36} color="#f4e4bc" />
          <span>Open Log Book</span>
          <span style={{ fontSize: '0.7rem', color: 'rgba(244, 228, 188, 0.6)', letterSpacing: '1px', textTransform: 'none' }}>
            View Past Reflections
          </span>
        </button>
      </div>

      {/* Antique Library Log Book Modal */}
      {isLogBookOpen && (
        <div 
          className="animate-fade-in" 
          style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundImage: 'url(/library-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center',
            zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
          }}
        >
          <button 
            onClick={() => setIsLogBookOpen(false)}
            style={{ position: 'absolute', top: '30px', right: '30px', background: 'rgba(0,0,0,0.6)', border: '1px solid #d4c8b8', borderRadius: '50%', padding: '10px', cursor: 'pointer', zIndex: 10, color: '#f4e4bc' }}
          >
            <X size={32} />
          </button>

          {noEntriesToast && (
             <div className="animate-fade-in" style={{ position: 'absolute', top: '100px', background: 'rgba(0,0,0,0.85)', color: '#f4e4bc', padding: '1rem 2rem', borderRadius: '8px', border: '1px solid #d4c8b8', fontSize: '1.2rem', fontFamily: "'Georgia', serif", zIndex: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                No entries this day!
             </div>
          )}

          {/* Calendar Container */}
          <div 
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const touchEndX = e.changedTouches[0].clientX;
              const diff = touchStartX - touchEndX;
              if (diff > 50) handleSwipe('left');
              else if (diff < -50) handleSwipe('right');
              setTouchStartX(null);
            }}
            onWheel={(e) => {
               if (e.deltaX > 20) handleSwipe('left');
               else if (e.deltaX < -20) handleSwipe('right');
            }}
            style={{
              width: '90vw', maxWidth: '500px', 
              background: 'rgba(253, 251, 247, 0.95)', // parchment feel
              border: '4px solid #5A351D',
              boxShadow: '0 30px 60px rgba(0,0,0,0.8)',
              borderRadius: '8px', padding: '2.5rem',
              fontFamily: "'Georgia', serif", userSelect: 'none',
              position: 'relative'
            }}
          >
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '2px solid #d4c8b8', paddingBottom: '1rem' }}>
                <span style={{ fontSize: '2rem', color: '#4a3b32', fontWeight: 'bold' }}>
                  {new Date(parseInt(viewYear) || new Date().getFullYear(), viewMonth).toLocaleString('default', { month: 'long' })}
                </span>
                <input 
                   type="text" 
                   value={viewYear} 
                   onChange={(e) => setViewYear(e.target.value)}
                   style={{ fontSize: '2rem', color: '#4a3b32', fontWeight: 'bold', width: '100px', background: 'transparent', border: 'none', borderBottom: '1px dashed #d4c8b8', textAlign: 'right', outline: 'none', fontFamily: "'Georgia', serif" }}
                />
             </div>
             
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', textAlign: 'center', marginBottom: '1rem', fontSize: '80%' }}>
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} style={{ color: '#8B5A2B', fontWeight: 'bold' }}>{d}</div>)}
             </div>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', textAlign: 'center', fontSize: '1.2rem' }}>
                {generateCalendarDays()}
             </div>
             <div style={{ textAlign: 'center', marginTop: '3rem', color: '#8B5A2B', fontSize: '1rem', opacity: 0.8, fontStyle: 'italic' }}>
                ❧ Swipe left or right to turn the page ❧
             </div>
             <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                <button onClick={() => exportPDF('month')} disabled={isExporting} className="btn btn-outline" style={{ borderColor: '#8B5A2B', color: '#8B5A2B', padding: '0.5rem 1rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent' }}>
                   <Download size={16} /> Export Month
                </button>
                <button onClick={() => exportPDF('year')} disabled={isExporting} className="btn btn-outline" style={{ borderColor: '#8B5A2B', color: '#8B5A2B', padding: '0.5rem 1rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent' }}>
                   <FileText size={16} /> Export Year
                </button>
             </div>
          </div>

          {/* Entries Overlay */}
          {showEntriesDay && (
            <div className="animate-fade-in" style={{
              position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
              background: 'rgba(0,0,0,0.85)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <button onClick={() => exportPDF('day')} disabled={isExporting} className="btn btn-primary" style={{ background: '#fdfbf7', color: '#4a3b32', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Download size={18} /> Export Day
                  </button>
                  <button onClick={() => setShowEntriesDay(null)} className="btn btn-outline" style={{ borderColor: '#fdfbf7', color: '#fdfbf7' }}>Close</button>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <button 
                    onClick={() => setLogPage(p => Math.max(0, p - 1))} 
                    disabled={logPage === 0}
                    style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', padding: '1rem', borderRadius: '50%', cursor: logPage === 0 ? 'not-allowed' : 'pointer', opacity: logPage === 0 ? 0.3 : 1 }}
                  >
                    <ChevronLeft size={32} />
                  </button>

                  <div style={{
                    width: '90vw', maxWidth: '600px', aspectRatio: '1 / 1.414',
                    background: '#fdfbf7', padding: '3rem',
                    overflow: 'hidden', position: 'relative',
                    fontFamily: "'Georgia', serif", color: '#222',
                    boxShadow: '0 0 50px rgba(0,0,0,0.8)',
                    border: '1px solid #d4c8b8', display: 'flex', flexDirection: 'column'
                  }}>
                    <h2 style={{ fontSize: '1.8rem', color: '#4a3b32', marginBottom: '1.5rem', textAlign: 'center', borderBottom: '1px solid #4a3b32', paddingBottom: '1rem', flexShrink: 0 }}>
                      {new Date(showEntriesDay).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </h2>
                    
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem', overflow: 'hidden' }}>
                      {(groupedEntries[showEntriesDay] || []).slice(logPage * ENTRIES_PER_PAGE, (logPage + 1) * ENTRIES_PER_PAGE).map((entry, index) => (
                        <div key={entry.id} style={{ flexShrink: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <div style={{ fontSize: '0.9rem', color: '#888', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Clock size={16} /> {entry.date.split(',')[1]?.trim() || entry.date}
                            </div>
                            {editingEntryId !== entry.id && (
                              <div style={{ display: 'flex', gap: '1rem' }}>
                                <button onClick={() => handleEditEntry(entry)} style={{ background: 'none', border: 'none', color: '#8B5A2B', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}>Edit</button>
                                <button onClick={() => handleDeleteEntry(entry.id)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}>Delete</button>
                              </div>
                            )}
                          </div>
                          
                          {editingEntryId === entry.id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              <textarea 
                                value={editEntryText}
                                onChange={(e) => setEditEntryText(e.target.value)}
                                style={{ width: '100%', minHeight: '150px', padding: '1rem', fontFamily: "'Georgia', serif", fontSize: '1.1rem', lineHeight: 1.6, color: '#222', border: '1px solid #d4c8b8', background: 'rgba(255,255,255,0.5)', borderRadius: '4px', resize: 'vertical' }}
                              />
                              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                                <button onClick={() => setEditingEntryId(null)} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '1rem' }}>Cancel</button>
                                <button onClick={() => handleSaveEdit(entry.id)} style={{ background: '#8B5A2B', color: '#fff', border: 'none', padding: '0.5rem 1.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '1rem' }}>Save</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p style={{ fontSize: '1.1rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: '#222', margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 15, WebkitBoxOrient: 'vertical' }}>
                                {entry.text}
                              </p>
                              {entry.image && (
                                <img src={entry.image} alt="Log Book attachment" style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px', marginTop: '1rem', border: '1px solid #d4c8b8', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} />
                              )}
                            </>
                          )}
                          {index < Math.min(ENTRIES_PER_PAGE, (groupedEntries[showEntriesDay] || []).length - logPage * ENTRIES_PER_PAGE) - 1 && (
                            <div style={{ textAlign: 'center', margin: '1rem 0', color: '#d4c8b8', fontSize: '1.2rem' }}>❧ ❧ ❧</div>
                          )}
                        </div>
                      ))}
                      {(!groupedEntries[showEntriesDay] || groupedEntries[showEntriesDay].length === 0) && (
                        <div style={{ textAlign: 'center', color: '#888', fontStyle: 'italic', fontSize: '1.2rem', marginTop: '2rem' }}>No entries this day!</div>
                      )}
                    </div>
                    
                    {groupedEntries[showEntriesDay]?.length > 0 && (
                      <div style={{ position: 'absolute', bottom: '1.5rem', width: '100%', left: 0, textAlign: 'center', color: '#888', fontSize: '0.9rem', fontStyle: 'italic' }}>
                        - Page {logPage + 1} of {Math.ceil((groupedEntries[showEntriesDay]?.length || 1) / ENTRIES_PER_PAGE)} -
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={() => setLogPage(p => Math.min(Math.ceil((groupedEntries[showEntriesDay]?.length || 1) / ENTRIES_PER_PAGE) - 1, p + 1))} 
                    disabled={logPage >= Math.ceil((groupedEntries[showEntriesDay]?.length || 1) / ENTRIES_PER_PAGE) - 1}
                    style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', padding: '1rem', borderRadius: '50%', cursor: logPage >= Math.ceil((groupedEntries[showEntriesDay]?.length || 1) / ENTRIES_PER_PAGE) - 1 ? 'not-allowed' : 'pointer', opacity: logPage >= Math.ceil((groupedEntries[showEntriesDay]?.length || 1) / ENTRIES_PER_PAGE) - 1 ? 0.3 : 1 }}
                  >
                    <ChevronRight size={32} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
