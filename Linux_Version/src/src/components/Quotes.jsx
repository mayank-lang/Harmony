import { useState, useEffect } from 'react';
import { Quote, Sparkles, ShieldCheck, Heart, BookOpen, RefreshCw, Wind, Sun, Gift, Lightbulb, Compass } from 'lucide-react';
import { quotesData } from '../data/quotes';

export default function Quotes() {
  const [category, setCategory] = useState('discipline');
  const [currentQuote, setCurrentQuote] = useState(null);
  const [fade, setFade] = useState(false);

  // Pick a random quote from the selected category
  const getRandomQuote = (cat) => {
    const quotes = quotesData[cat];
    if (!quotes || quotes.length === 0) {
      return { text: "Keep moving forward.", author: "Harmony" };
    }
    const randomIndex = Math.floor(Math.random() * quotes.length);
    return quotes[randomIndex];
  };

  useEffect(() => {
    handleNewQuote(category);
  }, [category]);

  const handleNewQuote = (cat) => {
    setFade(true);
    setTimeout(() => {
      setCurrentQuote(getRandomQuote(cat || category));
      setFade(false);
    }, 300);
  };

  const categories = [
    { id: 'discipline', label: 'Discipline', subtitle: 'The bridge between goals and accomplishment.', icon: ShieldCheck, color: 'var(--primary-color)' },
    { id: 'resilience', label: 'Resilience', subtitle: 'Strength to overcome adversity and bounce back.', icon: Sparkles, color: 'var(--warning)' },
    { id: 'peace', label: 'Inner Peace', subtitle: 'Calmness and clarity in the midst of chaos.', icon: Wind, color: 'var(--success)' },
    { id: 'family', label: 'Family & Kinship', subtitle: 'The unbreakable bonds that hold us together.', icon: Heart, color: '#ec4899' },
    { id: 'learning', label: 'Learning', subtitle: 'Continuous growth and the pursuit of knowledge.', icon: BookOpen, color: 'var(--accent-color)' },
    { id: 'relationships', label: 'Love & Connection', subtitle: 'Deep relationships and the power of love.', icon: Heart, color: '#f43f5e' },
    { id: 'gratitude', label: 'Gratitude', subtitle: 'Turning what we have into enough.', icon: Gift, color: '#34d399' },
    { id: 'happiness_joy', label: 'Happiness & Joy', subtitle: 'Finding joy in the ordinary.', icon: Sun, color: '#fbbf24' },
    { id: 'wisdom', label: 'Wisdom', subtitle: 'True knowledge and profound understanding.', icon: Lightbulb, color: '#fcd34d' },
    { id: 'purpose_meaning', label: 'Purpose', subtitle: 'Finding your why in the universe.', icon: Compass, color: '#c084fc' },
  ];

  const currentCategoryObj = categories.find(c => c.id === category) || categories[0];

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginBottom: '3rem' }}>
        <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1.5rem', borderRadius: '50%' }}>
          <currentCategoryObj.icon size={40} style={{ color: currentCategoryObj.color }} />
        </div>
        <h1 style={{ fontSize: '2.5rem', color: currentCategoryObj.color, margin: 0 }}>
          {currentCategoryObj.label}
        </h1>
        <p className="text-muted" style={{ margin: 0, fontSize: '1.1rem' }}>
          {currentCategoryObj.subtitle}
        </p>
      </div>

      <div className="flex" style={{ justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '4rem' }}>
        {categories.map(c => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`btn ${category === c.id ? '' : 'btn-outline'}`}
            style={{ 
              borderColor: category === c.id ? c.color : 'var(--surface-border)',
              background: category === c.id ? `rgba(255,255,255,0.1)` : 'transparent',
              color: category === c.id ? c.color : 'var(--text-muted)'
            }}
          >
            <c.icon size={18} style={{ marginRight: '0.5rem' }} /> {c.label}
          </button>
        ))}
      </div>

      <div className="glass-panel" style={{ 
        padding: '4rem 2rem', 
        position: 'relative',
        minHeight: '300px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <Quote 
          size={120} 
          style={{ 
            position: 'absolute', 
            top: '20px', 
            left: '20px', 
            opacity: 0.05, 
            color: categories.find(c => c.id === category)?.color 
          }} 
        />
        
        <div style={{ 
          transition: 'opacity 0.3s ease-in-out', 
          opacity: fade ? 0 : 1,
          maxWidth: '600px'
        }}>
          {currentQuote && (
            <>
              <p style={{ 
                fontSize: '1.8rem', 
                fontFamily: 'var(--font-heading)',
                lineHeight: '1.5',
                marginBottom: '2rem',
                color: 'var(--text-main)'
              }}>
                "{currentQuote.text}"
              </p>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '1rem' 
              }}>
                <div style={{ width: '40px', height: '2px', background: categories.find(c => c.id === category)?.color }}></div>
                <span className="text-muted" style={{ fontSize: '1.2rem', letterSpacing: '1px' }}>
                  {currentQuote.author}
                </span>
                <div style={{ width: '40px', height: '2px', background: categories.find(c => c.id === category)?.color }}></div>
              </div>
            </>
          )}
        </div>

        <button 
          className="btn btn-outline" 
          onClick={() => handleNewQuote()} 
          style={{ position: 'absolute', bottom: '20px', right: '20px', borderRadius: '50%', padding: '0.75rem' }}
          title="New Quote"
        >
          <RefreshCw size={20} />
        </button>
      </div>
    </div>
  );
}
