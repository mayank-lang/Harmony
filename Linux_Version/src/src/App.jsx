import { useState, useEffect } from 'react';
import './App.css';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Journal from './components/Journal';
import Identity from './components/Identity';
import Goals from './components/Goals';
import Achievements from './components/Achievements';
import SkillTrees, { predefinedTrees } from './components/SkillTrees';
import Analytics from './components/Analytics';
import Quotes from './components/Quotes';
import Coach from './components/Coach';
import AppSettings from './components/Settings';
import AILoadingScreen from './components/AILoadingScreen';
import ThemeEffects from './components/ThemeEffects';
import ErrorBoundary from './components/ErrorBoundary';
import { assessments } from './data/assessmentQuestions';
import { LayoutDashboard, BookOpen, Target, UserCircle, Medal, GitMerge, BarChart2, Quote, Settings, Bot, Menu as MenuIcon } from 'lucide-react';
import confetti from 'canvas-confetti';
import logoUrl from './assets/logo.png';
import { soundEngine } from './utils/SoundEngine';

function App() {
  // Try to load initial state from localStorage
  const loadState = (key, defaultVal) => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : defaultVal;
    } catch (e) {
      console.error(`Error loading state for key ${key}:`, e);
      return defaultVal;
    }
  };

  const [assessmentData, setAssessmentData] = useState(() => loadState('growthos_assessment', null));
  const [assessmentCount, setAssessmentCount] = useState(() => loadState('growthos_assessment_count', 0));
  const [hasCompletedAILoading, setHasCompletedAILoading] = useState(() => loadState('growthos_ai_loaded', false));
  const [identities, setIdentities] = useState(() => loadState('growthos_identities', []));
  const [goals, setGoals] = useState(() => loadState('growthos_goals', []));
  const [achievements, setAchievements] = useState(() => loadState('growthos_achievements', []));
  const [xp, setXp] = useState(() => loadState('growthos_xp', 0));
  
  // Phase 4 & 6: Skill Trees State
  const [enrolledTrees, setEnrolledTrees] = useState(() => loadState('growthos_enrolled_trees', []));
  const [nodeProgress, setNodeProgress] = useState(() => loadState('growthos_node_progress', {}));
  const [customTrees, setCustomTrees] = useState(() => loadState('growthos_custom_trees', []));
  const [deletedTreeIds, setDeletedTreeIds] = useState(() => loadState('growthos_deleted_trees', []));
  const [popupsEnabled, setPopupsEnabled] = useState(() => loadState('growthos_achievement_popups', true));

  const [currentView, setCurrentView] = useState('dashboard');
  const [habits, setHabits] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 5000); // 5 seconds
    
    // Request persistent storage for AI models
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().then(persistent => {
        if (persistent) console.log("Storage will not be cleared except by explicit user action.");
        else console.log("Storage may be cleared by the OS under storage pressure.");
      });
    }
    
    return () => clearTimeout(timer);
  }, []);

  const exportData = () => {
    const data = {
      assessment: localStorage.getItem('growthos_assessment'),
      assessmentCount: localStorage.getItem('growthos_assessment_count'),
      identities: localStorage.getItem('growthos_identities'),
      goals: localStorage.getItem('growthos_goals'),
      achievements: localStorage.getItem('growthos_achievements'),
      xp: localStorage.getItem('growthos_xp'),
      enrolledTrees: localStorage.getItem('growthos_enrolled_trees'),
      nodeProgress: localStorage.getItem('growthos_node_progress'),
      customTrees: localStorage.getItem('growthos_custom_trees'),
      deletedTreeIds: localStorage.getItem('growthos_deleted_trees'),
      popupsEnabled: localStorage.getItem('growthos_achievement_popups')
    };
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `harmony_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast("Backup downloaded successfully.");
  };

  const importData = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.assessment) localStorage.setItem('growthos_assessment', data.assessment);
        if (data.assessmentCount !== undefined) localStorage.setItem('growthos_assessment_count', data.assessmentCount);
        if (data.identities) localStorage.setItem('growthos_identities', data.identities);
        if (data.goals) localStorage.setItem('growthos_goals', data.goals);
        if (data.achievements) localStorage.setItem('growthos_achievements', data.achievements);
        if (data.xp) localStorage.setItem('growthos_xp', data.xp);
        if (data.enrolledTrees) localStorage.setItem('growthos_enrolled_trees', data.enrolledTrees);
        if (data.nodeProgress) localStorage.setItem('growthos_node_progress', data.nodeProgress);
        if (data.customTrees) localStorage.setItem('growthos_custom_trees', data.customTrees);
        if (data.deletedTreeIds) localStorage.setItem('growthos_deleted_trees', data.deletedTreeIds);
        if (data.popupsEnabled) localStorage.setItem('growthos_achievement_popups', data.popupsEnabled);
        
        addToast("Data restored successfully. Reloading...");
        setTimeout(() => window.location.reload(), 1500);
      } catch (err) {
        addToast("Error importing data. Invalid file format.");
      }
    };
    reader.readAsText(file);
  };

  // Toast Notification System
  const addToast = (message) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3750);
  };

  // Persist state changes
  useEffect(() => { if (assessmentData) localStorage.setItem('growthos_assessment', JSON.stringify(assessmentData)); }, [assessmentData]);
  useEffect(() => { localStorage.setItem('growthos_assessment_count', JSON.stringify(assessmentCount)); }, [assessmentCount]);
  useEffect(() => { localStorage.setItem('growthos_identities', JSON.stringify(identities)); }, [identities]);
  useEffect(() => { localStorage.setItem('growthos_goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('growthos_achievements', JSON.stringify(achievements)); }, [achievements]);
  useEffect(() => { localStorage.setItem('growthos_xp', JSON.stringify(xp)); }, [xp]);
  useEffect(() => { localStorage.setItem('growthos_enrolled_trees', JSON.stringify(enrolledTrees)); }, [enrolledTrees]);
  useEffect(() => { localStorage.setItem('growthos_node_progress', JSON.stringify(nodeProgress)); }, [nodeProgress]);
  useEffect(() => { localStorage.setItem('growthos_custom_trees', JSON.stringify(customTrees)); }, [customTrees]);
  useEffect(() => { localStorage.setItem('growthos_deleted_trees', JSON.stringify(deletedTreeIds)); }, [deletedTreeIds]);
  useEffect(() => { localStorage.setItem('growthos_achievement_popups', JSON.stringify(popupsEnabled)); }, [popupsEnabled]);

  // Soothing Notification System & Time Checker
  useEffect(() => {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = new Date();
      const currentHours = now.getHours().toString().padStart(2, '0');
      const currentMinutes = now.getMinutes().toString().padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMinutes}`;
      
      const todayName = now.toLocaleDateString('en-US', { weekday: 'long' });
      const todayDate = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, '0') + "-" + String(now.getDate()).padStart(2, '0');
      
      // Keep track of notified systems to avoid spamming within the exact same minute
      const triggeredKeys = window._notifiedTimes || new Set();
      
      // Clean up old keys that don't match the current time to prevent memory leak
      triggeredKeys.forEach(k => {
        if (!k.includes(`-${currentTimeStr}-`)) {
          triggeredKeys.delete(k);
        }
      });

      goals.forEach(goal => {
        goal.systems.forEach(sys => {
          if (!sys.time || sys.completed) return;

          // Date matching
          let dateMatches = false;
          if (sys.date && sys.date === todayDate) {
            dateMatches = true;
          } else if (!sys.date && sys.recurringDays && sys.recurringDays.includes(todayName)) {
            dateMatches = true;
          }

          if (!dateMatches) return;

          // Calculate reminder offset time
          const [sysHours, sysMinutes] = sys.time.split(':').map(Number);
          const sysTimeDate = new Date();
          sysTimeDate.setHours(sysHours, sysMinutes, 0, 0);

          const reminderOffset = sys.reminder !== undefined ? sys.reminder : 10;
          const reminderTimeDate = new Date(sysTimeDate.getTime() - reminderOffset * 60000);
          
          const reminderTimeStr = `${reminderTimeDate.getHours().toString().padStart(2, '0')}:${reminderTimeDate.getMinutes().toString().padStart(2, '0')}`;

          const triggers = [];
          if (sys.time === currentTimeStr) triggers.push({ type: 'alarm', title: 'Time to begin' });
          if (reminderOffset > 0 && reminderTimeStr === currentTimeStr) triggers.push({ type: 'reminder', title: `Upcoming in ${reminderOffset} mins` });

          triggers.forEach(trigger => {
            const key = `${sys.id}-${currentTimeStr}-${trigger.type}`;
            if (!triggeredKeys.has(key)) {
              triggeredKeys.add(key);
              window._notifiedTimes = triggeredKeys;

              // 1. Play crisp double-tap modern chime (Web Audio API)
              const dndEnabled = localStorage.getItem('harmony_dnd') === 'true';

              if (!dndEnabled) {
                try {
                  const sId = localStorage.getItem('harmony_sound_idx');
                  const soundIdx = sId !== null ? parseInt(sId, 10) : 8;
                  soundEngine.play(soundIdx);
                } catch (e) {
                  console.error("Audio play failed", e);
                }
              }

              // 2. Visual Toast in App
              addToast(`🔔 ${trigger.title}: "${sys.text}"`);

              // 3. OS Level Notification (For background / .exe app)
              if (!dndEnabled && 'Notification' in window && Notification.permission === 'granted') {
                new Notification(`Harmony: ${trigger.title}`, {
                  body: `${sys.text} \nGoal: ${goal.title}`,
                  icon: '/vite.svg',
                  silent: true // App handles the audio chime
                });
              }
            }
          });
        });
      });
    }, 15000); // Check every 15 seconds

    return () => clearInterval(intervalId);
  }, [goals]);

  // Derived habits from goals AND skill trees
  useEffect(() => {
    let derivedHabits = [];
    
    // 1. Habits from Goals
    goals.forEach(goal => {
      goal.systems.forEach(system => {
        derivedHabits.push({
          id: system.id,
          text: system.text,
          completed: system.completed || false,
          frozen: system.frozen && system.frozenDate === new Date().toLocaleDateString('en-US'),
          goalId: goal.id,
          goalTitle: goal.title,
          category: ((assessmentData && assessmentData.scores) ? assessmentData.scores : (Array.isArray(assessmentData) ? assessmentData : [])).find(c => c.id === goal.categoryId)?.name || 'General',
          xp: system.xp,
          source: 'goal',
          duration: system.duration || null
        });
      });
    });

    // 2. Active nodes from Enrolled Skill Trees
    const allTrees = [...predefinedTrees, ...customTrees].filter(t => !deletedTreeIds.includes(t.id));
    const today = new Date().toLocaleDateString('en-US');

    allTrees.forEach(tree => {
      if (enrolledTrees.includes(tree.id)) {
        tree.nodes.forEach(node => {
          // Check if node is unlocked
          const isUnlocked = node.prerequisites.length === 0 || node.prerequisites.every(reqId => nodeProgress[reqId] === 'completed');
          const isCompleted = nodeProgress[node.id] === 'completed';
          const doneToday = nodeProgress[`${node.id}_last_done`] === today;
          
          // Only show unlocked nodes that aren't permanently completed (unless done today)
          if (isUnlocked && (!isCompleted || doneToday)) {
            derivedHabits.push({
              id: node.id,
              text: node.title,
              completed: doneToday,
              frozen: false,
              goalId: tree.id,
              goalTitle: tree.title,
              category: tree.category || 'Skill',
              xp: node.xp,
              source: 'skill_tree',
              treeId: tree.id,
              nodeId: node.id
            });
          }
        });
      }
    });

    setHabits(derivedHabits);
  }, [goals, assessmentData, enrolledTrees, nodeProgress, customTrees, xp, deletedTreeIds]);

  const logHistoryEvent = (xpChange, id, isCompleted) => {
    try {
      const today = new Date().toLocaleDateString('en-US');
      const saved = localStorage.getItem('growthos_history');
      const history = saved ? JSON.parse(saved) : {};
      
      if (!history[today]) {
        history[today] = { xp: 0, completions: [] };
      }
      
      if (isCompleted) {
        history[today].xp += xpChange;
        if (!history[today].completions.includes(id)) {
          history[today].completions.push(id);
        }
      } else {
        history[today].xp = Math.max(0, history[today].xp - xpChange);
        history[today].completions = history[today].completions.filter(cId => cId !== id);
      }
      
      const sixtyDaysAgo = Date.now() - 60 * 24 * 60 * 60 * 1000;
      Object.keys(history).forEach(key => {
        if (new Date(key).getTime() < sixtyDaysAgo) {
          delete history[key];
        }
      });
      
      localStorage.setItem('growthos_history', JSON.stringify(history));
    } catch (e) {
      console.error("Failed to log history event:", e);
    }
  };

  // Handle checking off a habit (from either Goals or Skill Trees)
  const toggleHabit = (systemId, isCompleted, systemXp, source, treeId) => {
    
    if (source === 'skill_tree') {
      if (isCompleted) {
        toggleSkillNode(systemId, treeId, systemXp);
      }
      return;
    }
    
    if (source === 'goal') {
      const newGoals = goals.map(goal => ({
        ...goal,
        systems: goal.systems.map(sys => 
          sys.id === systemId ? { ...sys, completed: isCompleted } : sys
        )
      }));
      setGoals(newGoals);
      
      if (isCompleted) {
        setXp(prev => prev + systemXp);
        addToast(`+${systemXp} XP! Consistent action builds identity.`);
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 }, colors: ['#06b6d4', '#6366f1'] }); // Small confetti for daily habit
        checkAchievements('habit', newGoals, xp + systemXp);
      } else {
        setXp(prev => Math.max(0, prev - systemXp));
      }
      logHistoryEvent(systemXp, systemId, isCompleted);
    } 
    else if (source === 'daily') {
      if (isCompleted) {
        setXp(prev => prev + systemXp);
        addToast(`+${systemXp} XP! Healthy daily habit completed.`);
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 }, colors: ['#10b981', '#34d399'] });
      } else {
        setXp(prev => Math.max(0, prev - systemXp));
      }
      logHistoryEvent(systemXp, systemId, isCompleted);
    }
  };

  const toggleSkillNode = (nodeId, treeId, nodeXp) => {
    setNodeProgress(prev => ({ 
      ...prev, 
      [nodeId]: 'completed',
      [`${nodeId}_last_done`]: new Date().toLocaleDateString('en-US')
    }));
    setXp(prev => prev + nodeXp);
    addToast(`+${nodeXp} XP! Skill action completed.`);
    confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 }, zIndex: 1000 });
    checkAchievements('skill', goals, xp + nodeXp);
    logHistoryEvent(nodeXp, nodeId, true);
  };

  const freezeHabit = (systemId, goalId) => {
    const currentMonth = new Date().toISOString().slice(0, 7); // e.g., "2026-06"
    let freezeApplied = false;

    const newGoals = goals.map(goal => {
      if (goal.id === goalId) {
        // Allow 1 freeze per month per goal
        if (goal.lastFreezeMonth !== currentMonth) {
          freezeApplied = true;
          return {
            ...goal,
            lastFreezeMonth: currentMonth,
            systems: goal.systems.map(sys => 
              sys.id === systemId ? { ...sys, frozen: true, frozenDate: new Date().toLocaleDateString('en-US') } : sys
            )
          };
        } else {
          addToast("❌ You've already used your freeze for this goal this month.");
          return goal;
        }
      }
      return goal;
    });

    if (freezeApplied) {
      setGoals(newGoals);
      addToast("❄️ Habit frozen for today! Streak protected.");
    }
  };

  // Achievement Engine
  const unlockBadge = (badgeId, badgeName) => {
    setAchievements(prev => {
      // Prevent duplicate processing if already unlocked
      if (prev.includes(badgeId)) return prev;
      
      if (popupsEnabled) {
        addToast(`🏆 Achievement Unlocked: ${badgeName}`);
      }
      confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 }, zIndex: 1000, colors: ['#f59e0b', '#ef4444', '#10b981'] });
      
      return [...prev, badgeId];
    });
  };

  const checkAchievements = (trigger, currentGoals, currentXp) => {
    // Habits (only tracks current active dashboard habits for now)
    const totalCompleted = currentGoals.flatMap(g => g.systems).filter(s => s.completed).length;
    if (totalCompleted >= 1) unlockBadge('first_step', 'First Step');
    if (totalCompleted >= 3) unlockBadge('consistency', 'Consistency');
    
    // Goals
    const gCount = currentGoals.length;
    if (gCount >= 1) unlockBadge('goal_setter', 'Goal Setter');
    if (gCount >= 2) unlockBadge('goal_2', 'Visionary');
    if (gCount >= 3) unlockBadge('goal_3', 'Ambitious');
    if (gCount >= 5) unlockBadge('goal_5', 'Strategist');

    // Levels
    const level = Math.floor(Math.sqrt(currentXp / 100)) + 1;
    if (level >= 2) unlockBadge('level_2', 'Apprentice');
    if (level >= 5) unlockBadge('level_5', 'Level 5 Achieved');
    if (level >= 10) unlockBadge('level_10', 'Adept');
    if (level >= 15) unlockBadge('level_15', 'Rising Star');
    if (level >= 20) unlockBadge('level_20', 'Expert');

    // XP
    if (currentXp >= 100) unlockBadge('xp_100', 'First Hundred');
    if (currentXp >= 500) unlockBadge('xp_500', 'Rising Power');
    if (currentXp >= 1000) unlockBadge('xp_1000', 'Kilowatt');
    
    // Skills
    const sCount = Object.keys(nodeProgress).filter(key => !key.endsWith('_last_done')).length;
    if (sCount >= 1) unlockBadge('scholar', 'Scholar');
    if (sCount >= 3) unlockBadge('skill_3', 'Learner');
    if (sCount >= 5) unlockBadge('skill_5', 'Student');
  };

  const handleJournalAdded = () => {
    unlockBadge('journalist', 'Journalist');
  };

  const handleAssessmentComplete = (data) => {
    // If they skipped, data is null. Just reset the timer by updating the date.
    if (data === null && assessmentData) {
      setAssessmentData({ ...assessmentData, date: Date.now() });
      setAssessmentCount(prev => prev + 1);
      addToast('Assessment skipped. We will check in again later!');
      return;
    }

    if (data) {
      setAssessmentData(data);
      setAssessmentCount(prev => prev + 1);
      addToast('Life assessment saved. Keep growing!');
    }
  };

  const isAssessmentDue = () => {
    if (assessmentCount >= 6) return false;
    if (!assessmentData) return true;
    if (assessmentData && !assessmentData.date) return false; // Legacy fallback
    const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    return (Date.now() - assessmentData.date) >= FOURTEEN_DAYS_MS;
  };

  if (isLoading) {
    return (
      <div style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'var(--bg-color)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        color: 'var(--text-main)',
        fontFamily: 'var(--font-body)',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <div style={{
          width: '60px', height: '60px',
          border: '4px solid rgba(255,255,255,0.1)',
          borderTop: '4px solid var(--primary-color)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          marginBottom: '2rem'
        }}></div>
        <h2 style={{ marginBottom: '1rem', fontFamily: 'var(--font-heading)' }}>Loading...</h2>
        <p style={{ fontSize: '1.2rem', maxWidth: '600px', lineHeight: '1.6', opacity: 0.9 }}>
          You need not use all the tools in this app. Use per your convenience.
        </p>
        <button 
          onClick={() => setIsLoading(false)}
          style={{
            position: 'absolute',
            bottom: '2rem',
            right: '2rem',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: 'white',
            padding: '0.5rem 1.5rem',
            borderRadius: 'var(--radius-full)',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            transition: 'background 0.3s ease'
          }}
          onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
          onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.1)'}
        >
          Skip
        </button>
        <style>
          {`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}
        </style>
      </div>
    );
  }

  const shouldShowAssessment = (assessmentCount < 6) && (!assessmentData || isAssessmentDue());

  if (shouldShowAssessment) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Onboarding onComplete={handleAssessmentComplete} questions={assessments[assessmentCount] || assessments[0]} />
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className="toast">
              <Medal size={20} style={{ color: 'var(--accent-color)' }} />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!hasCompletedAILoading) {
    return (
      <AILoadingScreen 
        onComplete={() => {
          setHasCompletedAILoading(true);
          localStorage.setItem('growthos_ai_loaded', 'true');
        }} 
      />
    );
  }

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'identity', icon: UserCircle, label: 'Identity' },
    { id: 'goals', icon: Target, label: 'Goals' },
    { id: 'skills', icon: GitMerge, label: 'Skill Trees' },
    { id: 'analytics', icon: BarChart2, label: 'Insights' },
    { id: 'journal', icon: BookOpen, label: 'Reflection' },
    { id: 'coach', icon: Bot, label: 'Chat' },
    { id: 'quotes', icon: Quote, label: 'Quotes' },
    { id: 'achievements', icon: Medal, label: 'Achievements' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="app-container">
      <ThemeEffects />
      <header className="header animate-fade-in">
        <div className="container" style={{ position: 'relative' }}>
          <div className="logo">
            <img src={logoUrl} alt="Harmony" className="logo-icon" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
            <span>Harmony</span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ 
              fontWeight: 600, 
              color: 'var(--primary-color)',
              background: 'rgba(99, 102, 241, 0.1)',
              padding: '0.25rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.9rem'
            }}>
              {navItems.find(i => i.id === currentView)?.label}
            </span>
            
            <button className="menu-btn" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              <MenuIcon size={24} />
            </button>
          </div>

          {isMenuOpen && (
            <>
              <div className="menu-overlay" onClick={() => setIsMenuOpen(false)}></div>
              <div className="dropdown-menu">
                {navItems.map(item => (
                  <button 
                    key={item.id}
                    className={`dropdown-item ${currentView === item.id ? 'active' : ''}`}
                    onClick={() => {
                      setCurrentView(item.id);
                      setIsMenuOpen(false);
                    }}
                  >
                    <item.icon size={18} /> {item.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      <main className="main-content">
        <ErrorBoundary key={currentView}>
          {currentView === 'dashboard' && 
            <Dashboard 
              assessmentData={assessmentData} 
              habits={habits} 
              toggleHabit={toggleHabit} 
              freezeHabit={freezeHabit}
              goals={goals} 
              xp={xp} 
            />
          }
          {currentView === 'identity' && <Identity identities={identities} setIdentities={setIdentities} />}
          {currentView === 'goals' && (
            <Goals 
              goals={goals} 
              setGoals={(newGoals) => {
                setGoals(newGoals);
                if (newGoals.length > goals.length) checkAchievements('goal', newGoals, xp);
              }} 
              identities={identities} 
              assessmentData={assessmentData} 
            />
          )}
          {currentView === 'skills' && (
            <SkillTrees 
              enrolledTrees={enrolledTrees} setEnrolledTrees={(v) => { setEnrolledTrees(v); localStorage.setItem('growthos_enrolled_trees', JSON.stringify(v)) }}
              nodeProgress={nodeProgress} setNodeProgress={(v) => { setNodeProgress(v); localStorage.setItem('growthos_node_progress', JSON.stringify(v)) }}
              customTrees={customTrees} setCustomTrees={(v) => { setCustomTrees(v); localStorage.setItem('growthos_custom_trees', JSON.stringify(v)) }}
              deletedTreeIds={deletedTreeIds} setDeletedTreeIds={(v) => { setDeletedTreeIds(v); localStorage.setItem('growthos_deleted_trees', JSON.stringify(v)) }}
              userLevel={Math.floor(Math.sqrt(xp / 100)) + 1}
              addToast={addToast}
              toggleSkillNode={toggleSkillNode}
            />
          )}
          {currentView === 'analytics' && <Analytics habits={habits} assessmentData={assessmentData} xp={xp} />}
          {currentView === 'journal' && <Journal onJournalAdded={handleJournalAdded} />}
          {currentView === 'coach' && <Coach xp={xp} />}
          {currentView === 'quotes' && <Quotes />}
          {currentView === 'achievements' && <Achievements achievements={achievements} popupsEnabled={popupsEnabled} setPopupsEnabled={setPopupsEnabled} />}
          {currentView === 'settings' && <AppSettings exportData={exportData} importData={importData} popupsEnabled={popupsEnabled} setPopupsEnabled={setPopupsEnabled} />}
        </ErrorBoundary>
      </main>

      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className="toast">
            <Medal size={20} style={{ color: 'var(--accent-color)' }} />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
