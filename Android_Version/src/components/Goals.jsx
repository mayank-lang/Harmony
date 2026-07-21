import { useState } from 'react';
import { Target, Flag, Calendar, Plus, ChevronRight, ChevronDown, Activity, X, Clock, Snowflake, Mic, MicOff, Sparkles } from 'lucide-react';
import { audioRecorder } from '../utils/AudioRecorder';
import { globalAI } from '../utils/GlobalAI';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

import confetti from 'canvas-confetti';

export default function Goals({ goals, setGoals, identities, assessmentData }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [expandedGoalId, setExpandedGoalId] = useState(null);
  const [newGoal, setNewGoal] = useState({
    title: '',
    identityId: '',
    categoryId: '',
    deadline: '',
    systems: [{ text: '', duration: '', time: '', date: '', reminder: 10 }]
  });

  const [smartInput, setSmartInput] = useState('');
  const [isListening, setIsListening] = useState(false);

  const handleSmartParse = async () => {
    if (!smartInput.trim()) return;
    
    const oldInput = smartInput;
    setSmartInput("Parsing with AI...");

    try {
      const today = new Date().toISOString().split('T')[0];
      
      const availableIdentities = identities.map(i => `{id: "${i.id}", title: "${i.title}"}`).join(', ');
      const parsedData = (assessmentData && assessmentData.scores) ? assessmentData.scores : (Array.isArray(assessmentData) ? assessmentData : []);
      const availableCategories = parsedData.map(c => `{id: "${c.id}", name: "${c.name}"}`).join(', ');

      const messages = [
        { role: 'system', content: `You are an intelligent goal parser. Today's date is ${today}.
Extract the following from the user's text and respond STRICTLY in valid JSON format:
{
  "goalTitle": "Overarching goal name (e.g. 'Run a marathon' or 'Read more')",
  "systemText": "Specific actionable system/habit (e.g. 'Run for 30 minutes' or 'Read 10 pages')",
  "duration": "duration in minutes (string number or null)",
  "time": "start time in 24-hour HH:mm format (e.g. '18:30') or null",
  "date": "start date (YYYY-MM-DD) or null",
  "deadline": "goal target deadline (YYYY-MM-DD) or null",
  "categoryId": "match best category id from [${availableCategories}] or null",
  "identityId": "match best identity id from [${availableIdentities}] or null"
}` },
        { role: 'user', content: oldInput }
      ];
      
      const jsonStr = await globalAI.generateOnce(messages, { max_new_tokens: 300 });
      
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("Invalid JSON from LLM");
      
      const parsed = JSON.parse(jsonMatch[0]);

      const updatedSystems = [...newGoal.systems];
      updatedSystems[0] = {
        ...updatedSystems[0],
        text: parsed.systemText || updatedSystems[0].text,
        date: parsed.date || updatedSystems[0].date,
        time: parsed.time || updatedSystems[0].time,
        duration: parsed.duration || updatedSystems[0].duration,
        reminder: 10
      };

      setNewGoal({
        ...newGoal,
        title: parsed.goalTitle || newGoal.title,
        deadline: parsed.deadline || newGoal.deadline,
        categoryId: parsed.categoryId || newGoal.categoryId,
        identityId: parsed.identityId || newGoal.identityId,
        systems: updatedSystems
      });
      
      try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
      setSmartInput(''); 
    } catch (e) {
      console.error(e);
      alert("AI parsing failed. Please try again or enter manually.");
      setSmartInput(oldInput);
    }
  };

  const toggleVoiceTyping = async () => {
    if (isListening) {
      const audioFloat32Array = await audioRecorder.stop();
      setIsListening(false);
      
      if (audioFloat32Array) {
        try {
          setSmartInput(prev => prev + " [Transcribing...] ");
          const text = await globalAI.transcribe(audioFloat32Array);
          setSmartInput(prev => prev.replace(" [Transcribing...] ", "") + text + " ");
        } catch(e) {
          console.error(e);
          setSmartInput(prev => prev.replace(" [Transcribing...] ", ""));
        }
      }
      return;
    }

    try {
      await audioRecorder.start();
      setIsListening(true);
    } catch (e) {
      alert("Microphone permission denied or not supported.");
    }
  };

  const getGoalProgress = (goal) => {
    if (!goal.systems || goal.systems.length === 0) return 0;
    const completed = goal.systems.filter(s => s.completed).length;
    return Math.round((completed / goal.systems.length) * 100);
  };

  const handleAddSystem = () => {
    setNewGoal({ ...newGoal, systems: [...newGoal.systems, { text: '', duration: '', time: '' }] });
  };

  const updateSystem = (index, fieldOrFields, value) => {
    setNewGoal(prev => {
      const updated = [...prev.systems];
      if (typeof fieldOrFields === 'object') {
        updated[index] = { ...updated[index], ...fieldOrFields };
      } else {
        updated[index] = { ...updated[index], [fieldOrFields]: value };
      }
      return { ...prev, systems: updated };
    });
  };

  const removeSystem = (index) => {
    const updated = newGoal.systems.filter((_, i) => i !== index);
    setNewGoal({ ...newGoal, systems: updated });
  };

  const startEditing = (goal) => {
    setEditingGoalId(goal.id);
    setNewGoal({ ...goal });
    setIsAdding(true);
    setExpandedGoalId(null);
  };

  const handleCancel = () => {
    setNewGoal({ title: '', identityId: '', categoryId: '', deadline: '', systems: [{ text: '', duration: '', time: '', date: '', reminder: 10 }] });
    setEditingGoalId(null);
    setIsAdding(false);
  };

  const scheduleSystemNotifications = async (systems, goalTitle) => {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        perm = await LocalNotifications.requestPermissions();
        if (perm.display !== 'granted') return;
      }
      
      const notifications = [];
      systems.forEach((s) => {
        if (s.time && s.reminder) {
           const [hr, min] = s.time.split(':').map(Number);
           const d = s.date ? new Date(s.date) : new Date();
           d.setHours(hr, min - s.reminder, 0, 0);
           
           if (d.getTime() < Date.now()) {
             if (!s.date) d.setDate(d.getDate() + 1);
           }
           
           if (d.getTime() > Date.now()) {
             notifications.push({
               title: "Habit Reminder",
               body: `Time for: ${s.text} (${goalTitle}). Due in ${s.reminder} mins!`,
               id: Math.floor(Math.random() * 1000000),
               schedule: { at: d }
             });
           }
        }
      });

      if (notifications.length > 0) {
        await LocalNotifications.schedule({ notifications });
      }
    } catch(e) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newGoal.title.trim()) {
      const formattedSystems = newGoal.systems
        .filter(s => s.text.trim())
        .map(s => ({
          id: s.id || (Date.now() + Math.random()),
          text: s.text,
          duration: s.duration ? parseInt(s.duration, 10) : null,
          time: s.time || null,
          date: s.date || null,
          recurringDays: s.recurringDays || [],
          reminder: s.reminder !== undefined ? s.reminder : 10,
          completed: s.completed || false,
          xp: s.xp || 15
        }));

      if (editingGoalId) {
        setGoals(goals.map(g => g.id === editingGoalId ? {
          ...g,
          title: newGoal.title,
          identityId: newGoal.identityId,
          categoryId: newGoal.categoryId,
          deadline: newGoal.deadline,
          systems: formattedSystems
        } : g));
      } else {
        setGoals([
          ...goals,
          {
            id: Date.now(),
            title: newGoal.title,
            identityId: newGoal.identityId,
            categoryId: newGoal.categoryId,
            deadline: newGoal.deadline,
            systems: formattedSystems,
            progress: 0
          }
        ]);
      }
      
      scheduleSystemNotifications(formattedSystems, newGoal.title);
      
      try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
      handleCancel();
    }
  };

  const removeGoal = (id) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '900px' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Target size={32} color="var(--primary-color)" />
          <div>
            <h1 className="text-gradient" style={{ fontSize: '2rem' }}>Goals & Systems</h1>
            <p className="text-muted">Turn your identity into actionable milestones and daily systems.</p>
          </div>
        </div>
        {!isAdding && (
          <button className="btn btn-primary" onClick={() => setIsAdding(true)}>
            <Plus size={18} /> New Goal
          </button>
        )}
      </div>

      {/* Active Goals Overview (Progress Rings) */}
      {goals.length > 0 && !isAdding && (
        <div className="glass-panel" style={{ marginBottom: '2rem' }}>
          <h3 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <Activity size={18} /> Active Goals Overview
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '1.5rem' }}>
            {goals.map((goal, i) => {
              const prog = getGoalProgress(goal);
              const colors = ['#06b6d4', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b'];
              const color = colors[i % colors.length];
              return (
                <div key={goal.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0.5rem' }}>
                  <ProgressRing radius={40} stroke={5} progress={prog} color={color} />
                  <div className="text-sm" style={{ marginTop: '0.75rem', fontWeight: 'bold', lineHeight: 1.3, wordWrap: 'break-word', overflowWrap: 'break-word', maxWidth: '110px' }}>
                    {goal.title}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add/Edit Goal Form */}
      {isAdding && (
        <div className="glass-panel animate-fade-in" style={{ marginBottom: '2rem', border: '1px solid var(--primary-color)' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Flag size={20} color="var(--primary-color)" /> {editingGoalId ? 'Edit Goal' : 'Create New Goal'}
          </h3>



          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* Goal Title */}
            <div>
              <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Goal Title</label>
              <input
                type="text"
                required
                value={newGoal.title}
                onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                placeholder="e.g., Run a half-marathon"
              />
            </div>
            
            {/* Identity & Category */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Link to Identity (Optional)</label>
                <select 
                  value={newGoal.identityId} 
                  onChange={(e) => setNewGoal({ ...newGoal, identityId: e.target.value })}
                  style={{ background: 'var(--bg-color)' }}
                >
                  <option value="">None</option>
                  {identities.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Link to Life Category</label>
                <select 
                  value={newGoal.categoryId} 
                  onChange={(e) => setNewGoal({ ...newGoal, categoryId: e.target.value })}
                  style={{ background: 'var(--bg-color)' }}
                >
                  <option value="">None</option>
                  {(() => {
                    const parsedData = (assessmentData && assessmentData.scores) ? assessmentData.scores : (Array.isArray(assessmentData) ? assessmentData : []);
                    return parsedData.map(c => <option key={c.id} value={c.id}>{c.name}</option>);
                  })()}
                </select>
              </div>
            </div>

            {/* Deadline */}
            <div>
              <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Target Deadline</label>
              <input
                type="date"
                value={newGoal.deadline}
                onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                style={{ colorScheme: 'dark' }}
              />
            </div>

            {/* Systems / Tasks */}
            <div>
              <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '0.75rem' }}>Attached Systems / Tasks</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {newGoal.systems.map((system, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '1rem', position: 'relative' }}>
                    {newGoal.systems.length > 1 && (
                      <button type="button" className="btn" style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', padding: '4px', background: 'transparent', color: 'var(--text-muted)' }} onClick={() => removeSystem(idx)}>
                        <X size={16} />
                      </button>
                    )}
                    
                    {/* Task Description */}
                    <div style={{ marginBottom: '0.75rem' }}>
                      <label className="text-muted" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Task Description</label>
                      <input type="text" value={system.text} onChange={(e) => updateSystem(idx, 'text', e.target.value)} placeholder="e.g., Read 10 pages" />
                    </div>

                    {/* Duration & Time */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <div style={{ flex: 1 }}>
                        <label className="text-muted" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Duration (min)</label>
                        <input type="number" value={system.duration} onChange={(e) => updateSystem(idx, 'duration', e.target.value)} placeholder="e.g. 15" min="1" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label className="text-muted" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Alarm Time</label>
                        <input type="time" value={system.time} onChange={(e) => updateSystem(idx, 'time', e.target.value)} style={{ colorScheme: 'dark' }} />
                      </div>
                    </div>

                    {/* Date & Reminder */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      <div>
                        <label className="text-muted" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Specific Date (One-Time)</label>
                        <input type="date" value={system.date || ''} onChange={(e) => {
                          updateSystem(idx, { date: e.target.value, recurringDays: [] });
                        }} style={{ colorScheme: 'dark' }} />
                      </div>
                      <div>
                        <label className="text-muted" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.75rem' }}>Reminder Offset</label>
                        <select value={system.reminder !== undefined ? system.reminder : 10} onChange={(e) => updateSystem(idx, 'reminder', parseInt(e.target.value))} style={{ background: 'var(--bg-color)' }}>
                          <option value={0}>At time of event</option>
                          <option value={5}>5 minutes before</option>
                          <option value={10}>10 minutes before</option>
                          <option value={15}>15 minutes before</option>
                          <option value={30}>30 minutes before</option>
                          <option value={60}>1 hour before</option>
                        </select>
                      </div>
                    </div>

                    {/* Repeating Days */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <label className="text-muted" style={{ fontSize: '0.75rem' }}>Or Repeating Days</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                           <button type="button" onClick={() => updateSystem(idx, { recurringDays: DAYS, date: '' })} style={{ fontSize: '0.7rem', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>Daily</button>
                           <button type="button" onClick={() => updateSystem(idx, { recurringDays: DAYS.slice(0,5), date: '' })} style={{ fontSize: '0.7rem', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>Weekdays</button>
                           <button type="button" onClick={() => updateSystem(idx, { recurringDays: DAYS.slice(5), date: '' })} style={{ fontSize: '0.7rem', padding: '2px 6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>Weekends</button>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {DAYS.map(day => {
                          const isSelected = system.recurringDays && system.recurringDays.includes(day);
                          return (
                            <button 
                              type="button" 
                              key={day}
                              onClick={() => {
                                const current = system.recurringDays || [];
                                const updated = isSelected ? current.filter(d => d !== day) : [...current, day];
                                updateSystem(idx, { recurringDays: updated, date: '' });
                              }}
                              style={{ 
                                fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px',
                                background: isSelected ? 'var(--primary-color)' : 'rgba(255,255,255,0.05)',
                                color: isSelected ? '#fff' : 'var(--text-muted)',
                                border: isSelected ? 'none' : '1px solid rgba(255,255,255,0.1)',
                                cursor: 'pointer'
                              }}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-outline text-sm" onClick={handleAddSystem} style={{ marginTop: '0.75rem' }}>
                <Plus size={14} /> Add System
              </button>
            </div>

            {/* Form Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-outline" onClick={handleCancel}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingGoalId ? 'Update Goal' : 'Save Goal'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Goals List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {goals.length === 0 && !isAdding ? (
          <div className="glass-panel" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 1.5rem' }}>
            <Target size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
            <p style={{ fontSize: '1.1rem' }}>You haven't set any goals yet.</p>
            <p className="text-sm" style={{ marginTop: '0.5rem' }}>Click 'New Goal' to begin translating your identity into action.</p>
          </div>
        ) : (
          goals.map(goal => {
            const isExpanded = expandedGoalId === goal.id;
            const currentMonth = new Date().toISOString().slice(0, 7);
            const freezeAvailable = goal.lastFreezeMonth !== currentMonth;

            return (
              <div key={goal.id} className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
                
                {/* Collapsed Header */}
                <div 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    padding: '1.25rem 1.5rem', 
                    cursor: 'pointer',
                    gap: '1rem'
                  }}
                  onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ 
                      fontSize: '1.1rem', 
                      fontWeight: 700, 
                      marginBottom: '0.4rem',
                      wordWrap: 'break-word', 
                      overflowWrap: 'break-word',
                      lineHeight: 1.3
                    }}>
                      {goal.title}
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                      <span style={{ 
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                        fontSize: '0.8rem', color: 'var(--info)', fontWeight: 600
                      }}>
                        <Snowflake size={13} /> Freezes: {freezeAvailable ? '1/1' : '0/1'}
                      </span>
                      {goal.deadline && (
                        <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}>
                          <Calendar size={13} /> {goal.deadline}
                        </span>
                      )}
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                        {goal.systems.length} system{goal.systems.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                  <div style={{ flexShrink: 0, color: 'var(--text-muted)' }}>
                    {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                  </div>
                </div>

                {/* Expanded Body */}
                {isExpanded && (
                  <div className="animate-fade-in" style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    
                    {/* Action Buttons */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
                      <h4 className="text-muted" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 'bold' }}>
                        Attached Systems
                      </h4>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-outline" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }} onClick={(e) => { e.stopPropagation(); startEditing(goal); }}>
                          Edit
                        </button>
                        <button className="btn btn-outline" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderColor: 'var(--danger)', color: 'var(--danger)' }} onClick={(e) => { e.stopPropagation(); removeGoal(goal.id); }}>
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* Systems List */}
                    {goal.systems.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {goal.systems.map(sys => (
                          <div key={sys.id} style={{ 
                            padding: '0.75rem 1rem', 
                            borderRadius: '8px', 
                            background: 'rgba(255,255,255,0.02)', 
                            border: '1px solid rgba(255,255,255,0.08)'
                          }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ 
                                display: 'block', 
                                fontSize: '0.95rem', 
                                fontWeight: 500, 
                                lineHeight: 1.5,
                                wordWrap: 'break-word',
                                overflowWrap: 'break-word'
                              }}>
                                {sys.text}
                              </span>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '6px' }}>
                                {sys.time && (
                                  <span style={{ 
                                    display: 'inline-flex', alignItems: 'center', gap: '4px', 
                                    fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary-color)',
                                    background: 'rgba(99, 102, 241, 0.1)', padding: '2px 8px', borderRadius: '4px' 
                                  }}>
                                    <Clock size={12} /> {sys.time}
                                  </span>
                                )}
                                {sys.duration && (
                                  <span style={{ 
                                    display: 'inline-flex', alignItems: 'center', gap: '4px', 
                                    fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-color)',
                                    background: 'rgba(6, 182, 212, 0.1)', padding: '2px 8px', borderRadius: '4px' 
                                  }}>
                                    {sys.duration} min
                                  </span>
                                )}
                                {sys.recurringDays && sys.recurringDays.length > 0 && (
                                  <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                                    {sys.recurringDays.length === 7 ? 'Daily' : sys.recurringDays.map(d => d.slice(0,3)).join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-muted text-sm" style={{ textAlign: 'center', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
                        No systems attached.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// Progress Ring Component
function ProgressRing({ radius, stroke, progress, color }) {
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: radius * 2, height: radius * 2 }}>
      <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
        <circle 
          stroke="rgba(255,255,255,0.05)" 
          fill="transparent" 
          strokeWidth={stroke} 
          r={normalizedRadius} 
          cx={radius} 
          cy={radius} 
        />
        <circle 
          stroke={color} 
          fill="transparent" 
          strokeWidth={stroke} 
          strokeDasharray={circumference + ' ' + circumference} 
          style={{ 
            strokeDashoffset, 
            transition: 'stroke-dashoffset 1s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            filter: `drop-shadow(0 0 4px ${color}80)` 
          }} 
          strokeLinecap="round"
          r={normalizedRadius} 
          cx={radius} 
          cy={radius} 
        />
      </svg>
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: radius * 0.45, fontWeight: 'bold', color: 'var(--text-main)'
      }}>
        {progress}%
      </div>
    </div>
  );
}
