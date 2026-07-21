import { useState } from 'react';
import { Target, Heart, Brain, Users, Lightbulb, Activity, ArrowRight, RotateCcw, ShieldAlert } from 'lucide-react';

const defaultCategories = [
  { id: 'health', name: 'Health', icon: Heart, color: '#ef4444' },
  { id: 'fitness', name: 'Fitness', icon: Activity, color: '#f97316' },
  { id: 'career', name: 'Career', icon: Target, color: '#3b82f6' },
  { id: 'relationships', name: 'Relationships', icon: Users, color: '#ec4899' },
  { id: 'learning', name: 'Learning', icon: Brain, color: '#8b5cf6' },
  { id: 'creativity', name: 'Creativity', icon: Lightbulb, color: '#14b8a6' },
];

export default function Onboarding({ onComplete, questions }) {
  const [currentStep, setCurrentStep] = useState(0); // 0 = Welcome, 1-18 = Qs
  const [answers, setAnswers] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);

  const handleRetake = () => {
    if (window.confirm("Are you sure you want to clear your answers and start over?")) {
      setAnswers({});
      setCurrentStep(1);
      setShowConfirm(false);
    }
  };

  const handleSelectOption = (questionId, weight) => {
    setAnswers(prev => ({ ...prev, [questionId]: weight }));
  };

  const handleNext = () => {
    if (currentStep < questions.length) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowConfirm(true);
    }
  };

  const handleProceed = () => {
    // Calculate final scores
    const categoryScores = {};
    
    // Initialize with 0
    defaultCategories.forEach(cat => categoryScores[cat.id] = 0);

    // Sum weights
    Object.keys(answers).forEach(qId => {
      const q = questions.find(aq => aq.id === qId);
      if (q) {
        categoryScores[q.category] += answers[qId];
      }
    });

    // Map 15-point scale to 1-10 scale
    const finalAssessmentData = defaultCategories.map(cat => {
      const sum = categoryScores[cat.id];
      // Min sum is 3, max is 15. Map to 1-10.
      let finalScore = Math.round((sum / 15) * 10);
      finalScore = Math.max(1, Math.min(10, finalScore)); // Ensure bounds

      return {
        ...cat,
        score: finalScore
      };
    });

    onComplete({
      scores: finalAssessmentData,
      date: Date.now()
    });
  };

  if (currentStep === 0) {
    return (
      <div className="container animate-fade-in" style={{ maxWidth: '800px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: 800 }}>
            Welcome to Harmony
          </h1>
          <p className="text-muted" style={{ lineHeight: 1.6, maxWidth: '600px', margin: '0 auto 1.5rem auto' }}>
            This is an in-depth psychological assessment covering 6 core life attributes. Please answer with radical honesty and self-compassion. This is a safe space for your growth.
          </p>
          <button className="btn btn-primary flex items-center" onClick={() => setCurrentStep(1)} style={{ gap: '0.5rem', margin: '0 auto', padding: '0.75rem 1.5rem' }}>
            Begin Assessment <ArrowRight size={20} />
          </button>
        </div>
      </div>
    );
  }

  const isComplete = currentStep > questions.length;
  const currentQuestion = questions[currentStep - 1];
  const selectedWeight = currentQuestion ? answers[currentQuestion.id] : null;

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '1100px', position: 'relative' }}>
      
      {/* Top Right Retake Button */}
      <div style={{ position: 'absolute', top: 0, right: '1rem', zIndex: 10 }}>
        <button className="btn btn-outline flex items-center" onClick={handleRetake} style={{ gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
          <RotateCcw size={16} /> Retake Test
        </button>
      </div>

      <div className="glass-panel" style={{ position: 'relative', minHeight: '500px', display: 'flex', flexDirection: 'column' }}>
        
        {/* Progress Bar */}
        <div style={{ width: '100%', background: 'rgba(255,255,255,0.05)', height: '4px', position: 'absolute', top: 0, left: 0, borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0' }}>
          <div style={{ 
            height: '100%', 
            width: `${(currentStep / questions.length) * 100}%`, 
            background: 'var(--primary-color)',
            transition: 'width 0.4s ease-out',
            borderRadius: 'var(--radius-lg) 0 0 0'
          }}></div>
        </div>

        <div style={{ padding: '2rem 1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
          
          <div className="text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
            <span>{currentQuestion.category}</span>
            <span>{currentStep} / {questions.length}</span>
          </div>
          
          <h2 className="text-gradient" style={{ fontSize: '1.5rem', marginBottom: '2rem', lineHeight: 1.4 }}>
            {currentQuestion.text}
          </h2>

          <div className="grid" style={{ flex: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedWeight === opt.weight;
              return (
                <div 
                  key={idx}
                  className={`glass-panel ${isSelected ? '' : 'hover-scale'}`}
                  style={{ 
                    display: 'flex',
                    padding: '1.5rem 1rem',
                    cursor: 'pointer',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '1rem',
                    background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'var(--surface-color)',
                    borderColor: isSelected ? 'var(--primary-color)' : 'var(--surface-border)',
                    transition: 'all 0.2s',
                    height: '100%'
                  }}
                  onClick={() => handleSelectOption(currentQuestion.id, opt.weight)}
                >
                  <div style={{ 
                    width: '24px', height: '24px', borderRadius: '50%', 
                    border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--text-muted)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {isSelected && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary-color)' }}></div>}
                  </div>
                  <div style={{ flex: 1, fontSize: '0.84rem', color: isSelected ? 'var(--text-main)' : 'var(--text-muted)', lineHeight: 1.6 }}>
                    {opt.text}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex" style={{ justifyContent: 'flex-end', marginTop: '2rem' }}>
            <button 
              className="btn btn-primary flex items-center"
              disabled={!selectedWeight}
              onClick={handleNext}
              style={{ gap: '0.5rem', opacity: selectedWeight ? 1 : 0.5, cursor: selectedWeight ? 'pointer' : 'not-allowed' }}
            >
              {currentStep === questions.length ? 'Complete Assessment' : 'Next Question'} <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="glass-panel animate-fade-in" style={{ maxWidth: '500px', padding: '2.5rem', textAlign: 'center', border: '1px solid var(--warning)' }}>
            <ShieldAlert size={48} style={{ color: 'var(--warning)', margin: '0 auto 1rem auto', display: 'block' }} />
            <h2 style={{ fontSize: '1.8rem', marginBottom: '1rem', color: 'var(--text-main)' }}>Final Confirmation</h2>
            <p className="text-muted" style={{ marginBottom: '2rem', fontSize: '1.1rem', lineHeight: 1.5 }}>
              Are you sure you are ready to submit? <br/><br/>
              <strong>This baseline assessment cannot be retaken once you proceed.</strong> The results will formulate your permanent starting statistics in Harmony.
            </p>
            <div className="flex gap-4" style={{ justifyContent: 'center' }}>
              <button className="btn btn-outline" onClick={() => setShowConfirm(false)}>
                Go Back
              </button>
              <button className="btn btn-primary" style={{ background: 'var(--warning)', borderColor: 'var(--warning)' }} onClick={handleProceed}>
                Proceed to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
