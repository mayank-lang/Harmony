import { useState, useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { CheckCircle2, Circle, Flame, Trophy, Target, Sparkles, Activity, Play, HeartPulse, Volume2, X } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { soundEngine } from '../utils/SoundEngine';
import { healthyHabits } from '../data/healthyHabits';

export default function Dashboard({ assessmentData, habits, toggleHabit, freezeHabit, goals, xp }) {
  
  // Sound Settings State
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const [volume, setVolume] = useState(() => {
    const v = localStorage.getItem('harmony_volume');
    return v !== null ? parseFloat(v) : 0.5;
  });
  const [selectedSound, setSelectedSound] = useState(() => {
    const s = localStorage.getItem('harmony_sound_idx');
    return s !== null ? parseInt(s, 10) : 0;
  });

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    soundEngine.setVolume(val);
    if (!showSoundSettings) {
       soundEngine.play(selectedSound); // feedback if dragged outside modal
    }
  };

  const handleSoundSelect = (e) => {
    const idx = parseInt(e.target.value, 10);
    setSelectedSound(idx);
    localStorage.setItem('harmony_sound_idx', idx.toString());
    soundEngine.play(idx); // Preview
  };
  
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const xpForNextLevel = Math.pow(level, 2) * 100;
  const progress = (xp / xpForNextLevel) * 100;

  const parsedAssessmentData = (assessmentData && assessmentData.scores) ? assessmentData.scores : (Array.isArray(assessmentData) ? assessmentData : []);
  
  const chartData = parsedAssessmentData
    .filter(d => !['Physical', 'Environmental', 'Relational', 'Emotional', 'Mental'].includes(d.name))
    .map(d => ({
      subject: d.name,
      A: d.score,
      fullMark: 10,
    }));

  const getGoalProgress = (goal) => {
    if (!goal.systems || goal.systems.length === 0) return 0;
    const goalHabits = habits.filter(h => h.goalId === goal.id);
    if (goalHabits.length === 0) return 0;
    const completedCount = goalHabits.filter(h => h.completed).length;
    return Math.round((completedCount / goalHabits.length) * 100);
  };

  const todayDate = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  
  // Calculate 5 daily healthy habits (1 from each category) based on the day of the year
  const dailyHabits = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = (now - start) + ((start.getTimezoneOffset() - now.getTimezoneOffset()) * 60 * 1000);
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    
    const categories = ["Mental", "Physical", "Emotional", "Relational", "Environmental"];
    const selected = [];
    
    categories.forEach((cat, i) => {
      const catHabits = healthyHabits.filter(h => h.category === cat);
      // Pick one based on day of year and category index to keep it stable but varied
      const index = (dayOfYear * 11 + i * 17) % catHabits.length;
      selected.push(catHabits[index]);
    });
    
    return selected;
  }, []);

  // Track checked state locally for these daily habits just for UI feedback
  const [checkedDailyHabits, setCheckedDailyHabits] = useState({});
  const toggleDailyHabit = async (index) => {
    const willBeChecked = !checkedDailyHabits[index];
    setCheckedDailyHabits(prev => ({ ...prev, [index]: willBeChecked }));
    if (willBeChecked) {
      soundEngine.play(selectedSound);
      try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    }
    toggleHabit(`daily_${index}`, willBeChecked, 15, 'daily');
  };

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '1200px' }}>

      {/* Hero Command Center */}
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div>
            <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '0.5rem', fontWeight: 800 }}>
              Command Center
            </h1>
            <p className="text-muted" style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} style={{ color: 'var(--accent-color)' }} /> {todayDate}
            </p>
          </div>
          
          <div className="glass-panel flex items-center gap-4" style={{ padding: '1rem 2rem', background: 'rgba(0,0,0,0.4)', borderColor: 'var(--accent-color)', flexWrap: 'wrap', justifyContent: 'center', position: 'relative' }}>


            <div style={{ textAlign: 'center' }}>
              <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Current Level</div>
              <div className="text-gradient flex items-center" style={{ fontSize: '1.8rem', fontWeight: 'bold', justifyContent: 'center', gap: '0.5rem' }}>
                <Trophy size={24} /> {level}
              </div>
            </div>
            <div style={{ width: '1px', height: '40px', background: 'var(--surface-border)', margin: '0 0.5rem' }}></div>
            <div style={{ width: '180px' }}>
              <div className="flex justify-between text-sm" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 'bold' }}>XP: {xp}</span>
                <span className="text-muted">{xpForNextLevel}</span>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ background: 'var(--accent-color)', height: '100%', width: `${progress}%`, transition: 'width 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="bento-grid">
        
        {/* Healthy Habits of the Day Widget */}
        <div className="bento-item col-span-12" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <HeartPulse size={24} color="var(--primary-color)" />
            <h3 style={{ fontSize: '1.1rem', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 800 }}>
              Healthy Habits of the Day
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {dailyHabits.map((habit, index) => {
              const isChecked = checkedDailyHabits[index];
              return (
                <div 
                  key={index}
                  onClick={() => toggleDailyHabit(index)}
                  style={{ 
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid',
                    borderColor: isChecked ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255,255,255,0.1)',
                    background: isChecked ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.02)',
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                >
                  <div style={{ flexShrink: 0, paddingTop: '2px' }}>
                    {isChecked ? <CheckCircle2 color="var(--success)" size={22} /> : <Circle color="var(--text-muted)" size={22} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ 
                      textDecoration: isChecked ? 'line-through' : 'none',
                      color: isChecked ? 'var(--text-muted)' : 'var(--text-main)',
                      fontSize: '0.95rem',
                      lineHeight: 1.5,
                      fontWeight: 500,
                      wordWrap: 'break-word',
                      overflowWrap: 'break-word'
                    }}>
                      {habit.text}
                    </div>
                    <div style={{ 
                      fontSize: '0.7rem', 
                      textTransform: 'uppercase', 
                      letterSpacing: '1.5px', 
                      color: 'var(--primary-color)', 
                      fontWeight: 700,
                      marginTop: '4px'
                    }}>
                      {habit.category}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Life Balance Radar */}
        <div className="bento-item col-span-4" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3 style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Activity size={18} /> Life Balance
          </h3>
          <div style={{ width: '100%', height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                <Radar name="Score" dataKey="A" stroke="#06b6d4" strokeWidth={2} fill="#6366f1" fillOpacity={0.4} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Systems List */}
        <div className="bento-item col-span-8" style={{ display: 'flex', flexDirection: 'column', minHeight: '400px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Flame size={20} color="#f59e0b" /> Daily Systems
            </h3>
            {habits.length > 0 && (
              <span className="text-sm" style={{ background: 'rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold' }}>
                {habits.filter(h => h.completed).length} / {habits.length} Done
              </span>
            )}
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: '500px', paddingBottom: '1rem' }}>
            {habits.length === 0 ? (
              <div className="glass-panel" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                <Flame size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                <p>No active systems today.</p>
              </div>
            ) : (
              habits.map(habit => (
                <div 
                  key={habit.id} 
                  style={{ 
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid',
                    borderColor: habit.completed ? 'rgba(16, 185, 129, 0.3)' : habit.frozen ? 'rgba(14, 165, 233, 0.4)' : 'rgba(255,255,255,0.1)',
                    background: habit.completed ? 'rgba(16, 185, 129, 0.05)' : habit.frozen ? 'rgba(14, 165, 233, 0.05)' : 'rgba(255,255,255,0.02)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'all 0.3s',
                    opacity: habit.frozen ? 0.7 : 1
                  }}
                >
                  {/* Top row: text + metadata */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ 
                        textDecoration: habit.completed ? 'line-through' : 'none',
                        color: habit.completed ? 'var(--text-muted)' : habit.frozen ? 'var(--info)' : 'var(--text-main)',
                        fontSize: '1rem',
                        fontWeight: 600,
                        lineHeight: 1.4,
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}>
                        {habit.text}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginTop: '6px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>
                          {habit.goalTitle}
                        </span>
                        {habit.duration && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Play size={10} fill="currentColor" /> {habit.duration}m
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className="text-gradient" style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>+{habit.xp} XP</span>
                      <span style={{ fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px' }}>
                        {habit.category}
                      </span>
                    </div>
                  </div>

                  {/* Action buttons row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button 
                      className="btn"
                      style={{ 
                        flex: 1,
                        padding: '0.5rem 1rem',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        fontSize: '0.85rem',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        background: habit.completed ? 'var(--success)' : habit.frozen ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
                        color: habit.completed ? '#fff' : habit.frozen ? 'var(--text-muted)' : '#fff',
                        opacity: habit.frozen ? 0.5 : 1,
                        cursor: habit.frozen ? 'not-allowed' : 'pointer',
                        border: 'none'
                      }}
                      onClick={async () => {
                        if (habit.frozen) return;
                        if (!habit.completed) {
                          soundEngine.play(selectedSound);
                          try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
                        }
                        toggleHabit(habit.id, !habit.completed, habit.xp, habit.source, habit.treeId);
                      }}
                      disabled={habit.frozen}
                    >
                      {habit.completed ? <><CheckCircle2 size={16} /> Done</> : <><Circle size={16} /> Complete</>}
                    </button>
                    
                    {!habit.completed && !habit.frozen && habit.source === 'goal' && (
                      <button 
                        className="btn btn-outline"
                        style={{ 
                          padding: '0.5rem 1rem',
                          borderRadius: '8px',
                          fontWeight: 'bold',
                          fontSize: '0.85rem',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                          borderColor: 'var(--info)',
                          color: 'var(--info)',
                          flexShrink: 0
                        }}
                        onClick={() => freezeHabit(habit.id, habit.goalId)}
                      >
                        ❄️ Freeze
                      </button>
                    )}
                    
                    {habit.frozen && (
                      <div style={{ flex: 1, textAlign: 'center', color: 'var(--info)', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        ❄️ Frozen
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="text-muted text-xs" style={{ marginTop: '1rem', textAlign: 'center', padding: '0 1rem' }}>
            Head to the Goals tab or Skill Trees to create systems.
          </div>
        </div>

      </div>



    </div>
  );
}
