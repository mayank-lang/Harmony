import { useState, useEffect } from 'react';
import { Minus, Mic, MicOff, Wand2, Loader2 } from 'lucide-react';
import { globalAI } from '../utils/GlobalAI';
import { audioRecorder } from '../utils/AudioRecorder';

export default function Identity({ identities, setIdentities }) {
  const [newTruth, setNewTruth] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    let needsMigration = false;
    const migrated = identities.map(id => {
      if (typeof id === 'string') {
        needsMigration = true;
        return { id: Date.now() + Math.random(), text: id };
      }
      if (id.title && id.affirmation) {
        needsMigration = true;
        return { id: id.id, text: id.affirmation };
      }
      if (id.title && !id.affirmation && !id.text) {
        needsMigration = true;
        return { id: id.id, text: id.title };
      }
      return id;
    });

    if (needsMigration) {
      setIdentities(migrated);
    }
  }, []);

  const handleAddTruth = (e) => {
    if (e.key === 'Enter' && newTruth.trim()) {
      e.preventDefault();
      setIdentities([...identities, { id: Date.now(), text: newTruth.trim() }]);
      setNewTruth('');
    }
  };

  const toggleListening = async () => {
    if (isListening) {
      setIsListening(false);
      setIsGenerating(true);
      try {
        const audioData = await audioRecorder.stop();
        if (audioData) {
          setNewTruth("Transcribing thought...");
          const text = await globalAI.transcribe(audioData);
          setNewTruth(text);
        } else {
          setNewTruth('');
        }
      } catch (err) {
        console.error('Voice fill error:', err);
        setNewTruth('');
      } finally {
        setIsGenerating(false);
      }
    } else {
      try {
        await audioRecorder.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recording:', err);
      }
    }
  };

  const generateAITruth = async () => {
    setIsGenerating(true);
    setNewTruth("Generating a core truth...");
    try {
      const messages = [
        { role: 'system', content: 'You are an inspiring guide. Respond with a single short, profound affirmation or core truth about personal growth.' },
        { role: 'user', content: 'Give me one core truth.' }
      ];
      const text = await globalAI.generateOnce(messages, { max_new_tokens: 100 });
      setNewTruth(text.trim().replace(/^"|"$/g, ''));
    } catch (err) {
      console.error(err);
      setNewTruth('');
    } finally {
      setIsGenerating(false);
    }
  };

  const removeTruth = (id) => {
    setIdentities(identities.filter(i => i.id !== id));
  };

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '700px', padding: '4rem 2rem' }}>
      
      <div style={{ marginBottom: '4rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 300, color: 'var(--text-main)', marginBottom: '1rem', letterSpacing: '0.5px' }}>
          Core Truths
        </h1>
        <p style={{ fontSize: '1rem', color: 'var(--text-muted)', lineHeight: 1.6, fontWeight: 300 }}>
          This space is not about being perfect. It is about remembering the direction you are walking in. Define the quiet truths that ground you.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '5rem' }}>
        {identities.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', opacity: 0.5 }}>
            No truths defined yet.
          </div>
        ) : (
          identities.map((identity) => (
            <div 
              key={identity.id} 
              className="flex justify-between"
              style={{ alignItems: 'flex-start', padding: '0.5rem 0', borderBottom: '1px solid transparent', transition: 'border-color 0.3s' }}
            >
              <p style={{ fontSize: '1.15rem', color: 'var(--text-main)', fontWeight: 400, lineHeight: 1.5, paddingRight: '2rem' }}>
                {identity.text}
              </p>
              <button 
                onClick={() => removeTruth(identity.id)}
                className=""
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem', opacity: 0.5, transition: 'opacity 0.2s' }}
                title="Remove truth"
              >
                <Minus size={18} />
              </button>
            </div>
          ))
        )}
      </div>

      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={newTruth}
          onChange={(e) => setNewTruth(e.target.value)}
          onKeyDown={handleAddTruth}
          placeholder="I am the type of person who..."
          style={{ 
            width: '100%', 
            background: 'transparent', 
            border: 'none', 
            borderBottom: '1px solid var(--surface-border)', 
            padding: '1rem 4rem 1rem 0',
            fontSize: '1.1rem',
            color: 'var(--text-main)',
            outline: 'none',
            fontWeight: 300
          }}
        />

        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.75rem', opacity: 0.7 }}>
          Press Enter to save.
        </div>
      </div>
    </div>
  );
}
