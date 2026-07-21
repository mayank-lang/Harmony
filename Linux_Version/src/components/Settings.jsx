import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Download, Upload, Trash2, Bell, Play, Palette, Info, Settings as SettingsIcon, Shield, Moon } from 'lucide-react';
import { soundEngine } from '../utils/SoundEngine';

export default function Settings({ exportData, importData, popupsEnabled, setPopupsEnabled }) {
  const [activeTab, setActiveTab] = useState('general');
  const [volume, setVolume] = useState(soundEngine.getVolume());
  const [selectedSound, setSelectedSound] = useState(() => {
    const sId = localStorage.getItem('harmony_sound_idx');
    return sId !== null ? parseInt(sId, 10) : 8; // Sound 9 default
  });
  
  const [theme, setTheme] = useState(() => localStorage.getItem('harmony_theme') || 'default');
  const [dndEnabled, setDndEnabled] = useState(() => localStorage.getItem('harmony_dnd') === 'true');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('harmony_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('harmony_dnd', dndEnabled.toString());
  }, [dndEnabled]);

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    soundEngine.setVolume(val);
  };

  const handleSoundSelect = (idx) => {
    setSelectedSound(idx);
    localStorage.setItem('harmony_sound_idx', idx.toString());
  };

  const playPreview = (idx) => {
    soundEngine.play(idx);
  };

  const handleResetData = () => {
    if (window.confirm("WARNING: This will delete ALL your goals, habits, XP, and journal entries. This action cannot be undone. Are you absolutely sure?")) {
      if (window.confirm("Final Confirmation: Erase all Harmony data?")) {
        localStorage.clear();
        window.location.reload();
      }
    }
  };

  const soundCategories = [
    { title: 'Chimes', range: [0, 4] },
    { title: 'Singing Bowls', range: [5, 9] },
    { title: 'Soft Marimbas', range: [10, 14] },
    { title: 'Ambient Pads', range: [15, 19] }
  ];

  const themes = [
    { id: 'default', name: 'Indigo Core' },
    { id: 'emerald', name: 'Emerald Forest' },
    { id: 'seaglass', name: 'Sea Glass' },
    { id: 'cherry', name: 'Cherry Blossom' },
    { id: 'lavender', name: 'Lavender Field' },
    { id: 'autumn', name: 'Autumn Vibes' },
    { id: 'endless-sky', name: 'Endless Sky' },
    { id: 'cosmic', name: 'Cosmic Night' }
  ];

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '2rem' }}>
      <h1 className="text-gradient" style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Settings</h1>

      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        {/* Sidebar Navigation */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '0.5rem', 
          minWidth: '200px',
          flex: '1 1 200px',
          maxWidth: '300px'
        }}>
          <button 
            onClick={() => setActiveTab('general')}
            className="btn"
            style={{
              justifyContent: 'flex-start',
              background: activeTab === 'general' ? 'var(--primary-color)' : 'transparent',
              color: activeTab === 'general' ? 'white' : 'var(--text-main)',
              border: activeTab === 'general' ? 'none' : '1px solid var(--surface-border)'
            }}
          >
            <SettingsIcon size={18} /> General
          </button>
          
          <button 
            onClick={() => setActiveTab('audio')}
            className="btn"
            style={{
              justifyContent: 'flex-start',
              background: activeTab === 'audio' ? 'var(--primary-color)' : 'transparent',
              color: activeTab === 'audio' ? 'white' : 'var(--text-main)',
              border: activeTab === 'audio' ? 'none' : '1px solid var(--surface-border)'
            }}
          >
            <Volume2 size={18} /> Audio
          </button>

          <button 
            onClick={() => setActiveTab('data')}
            className="btn"
            style={{
              justifyContent: 'flex-start',
              background: activeTab === 'data' ? 'var(--primary-color)' : 'transparent',
              color: activeTab === 'data' ? 'white' : 'var(--text-main)',
              border: activeTab === 'data' ? 'none' : '1px solid var(--surface-border)'
            }}
          >
            <Shield size={18} /> Data & Privacy
          </button>

          <button 
            onClick={() => setActiveTab('about')}
            className="btn"
            style={{
              justifyContent: 'flex-start',
              background: activeTab === 'about' ? 'var(--primary-color)' : 'transparent',
              color: activeTab === 'about' ? 'white' : 'var(--text-main)',
              border: activeTab === 'about' ? 'none' : '1px solid var(--surface-border)'
            }}
          >
            <Info size={18} /> About Harmony
          </button>
        </div>

        {/* Content Area */}
        <div className="glass-panel" style={{ flex: '3 1 400px', minHeight: '400px' }}>
          
          {/* GENERAL TAB */}
          {activeTab === 'general' && (
            <div className="animate-fade-in">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Palette size={24} color="var(--primary-color)" /> Appearance & Preferences
              </h2>
              
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>App Theme</h3>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {themes.map(t => (
                    <div 
                      key={t.id}
                      onClick={() => setTheme(t.id)}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: theme === t.id ? '2px solid var(--primary-color)' : '1px solid var(--surface-border)',
                        background: theme === t.id ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.2)',
                        cursor: 'pointer',
                        transition: 'var(--transition)'
                      }}
                    >
                      {t.name}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Moon size={20} /> Do Not Disturb
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>Silence all alerts</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Mutes background notifications and audio chimes</div>
                  </div>
                  <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px' }}>
                    <input 
                      type="checkbox" 
                      checked={dndEnabled} 
                      onChange={(e) => setDndEnabled(e.target.checked)} 
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span style={{ 
                      position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                      backgroundColor: dndEnabled ? 'var(--primary-color)' : 'rgba(255,255,255,0.2)',
                      transition: '0.4s', borderRadius: '34px'
                    }}>
                      <span style={{
                        position: 'absolute', content: '""', height: '20px', width: '20px', left: '4px', bottom: '4px',
                        backgroundColor: 'white', transition: '0.4s', borderRadius: '50%',
                        transform: dndEnabled ? 'translateX(22px)' : 'none'
                      }}></span>
                    </span>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Bell size={20} /> Achievement Popups
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>Enable Popups</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Show toasts when you unlock new badges</div>
                  </div>
                  <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px' }}>
                    <input 
                      type="checkbox" 
                      checked={popupsEnabled} 
                      onChange={(e) => setPopupsEnabled(e.target.checked)} 
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span style={{ 
                      position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                      backgroundColor: popupsEnabled ? 'var(--primary-color)' : 'rgba(255,255,255,0.2)',
                      transition: '0.4s', borderRadius: '34px'
                    }}>
                      <span style={{
                        position: 'absolute', content: '""', height: '20px', width: '20px', left: '4px', bottom: '4px',
                        backgroundColor: 'white', transition: '0.4s', borderRadius: '50%',
                        transform: popupsEnabled ? 'translateX(22px)' : 'none'
                      }}></span>
                    </span>
                  </label>
                </div>
              </div>

            </div>
          )}

          {/* AUDIO TAB */}
          {activeTab === 'audio' && (
            <div className="animate-fade-in">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Volume2 size={24} color="var(--primary-color)" /> Audio Settings
              </h2>
              
              <div style={{ marginBottom: '2.5rem' }}>
                <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Master Volume: {Math.round(volume * 100)}%
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <VolumeX size={20} color="var(--text-muted)" />
                  <input 
                    type="range" 
                    min="0" max="1" step="0.05" 
                    value={volume} 
                    onChange={handleVolumeChange}
                    style={{ flex: 1, accentColor: 'var(--primary-color)' }}
                  />
                  <Volume2 size={20} color="var(--text-muted)" />
                </div>
              </div>

              <div>
                <h3 style={{ marginBottom: '1.5rem' }}>Notification Sound</h3>
                {soundCategories.map(cat => (
                  <div key={cat.title} style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ color: 'var(--text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' }}>{cat.title}</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {Array.from({ length: cat.range[1] - cat.range[0] + 1 }, (_, i) => i + cat.range[0]).map(idx => (
                        <div 
                          key={idx} 
                          onClick={() => handleSoundSelect(idx)}
                          style={{ 
                            border: selectedSound === idx ? '2px solid var(--primary-color)' : '1px solid rgba(255,255,255,0.1)',
                            background: selectedSound === idx ? 'rgba(96, 165, 250, 0.1)' : 'rgba(255,255,255,0.05)',
                            padding: '0.5rem 1rem',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <span>Sound {idx + 1}</span>
                          <button 
                            className="btn btn-outline" 
                            style={{ padding: '0.25rem', border: 'none', background: 'transparent' }}
                            onClick={(e) => { e.stopPropagation(); playPreview(idx); }}
                            title="Preview"
                          >
                            <Play size={16} color="var(--accent-color)" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DATA TAB */}
          {activeTab === 'data' && (
            <div className="animate-fade-in">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Shield size={24} color="var(--primary-color)" /> Data & Privacy
              </h2>
              
              <div style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem' }}>
                <h3 style={{ color: '#10b981', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Shield size={20} /> 100% Offline Promise
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                  Harmony does not connect to the cloud. All your goals, journals, and progress are stored entirely locally on this device. We cannot see your data, and we cannot recover it if you lose it. Please use the backup tools below.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <button className="btn btn-outline" onClick={exportData} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flex: 1, minHeight: '42px' }}>
                  <Download size={18} /> Export Backup
                </button>
                <button className="btn btn-outline" onClick={() => document.getElementById('harmony-import-file').click()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flex: 1, minHeight: '42px' }}>
                  <Upload size={18} /> Import Backup
                </button>
                <input id="harmony-import-file" type="file" accept=".json" style={{ display: 'none' }} onChange={importData} />
              </div>

              <div style={{ paddingTop: '1.5rem', borderTop: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <h3 style={{ color: '#ef4444', marginBottom: '0.5rem' }}>Danger Zone</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  Permanently erase all data on this device. This cannot be undone unless you have a backup.
                </p>
                <button 
                  className="btn" 
                  onClick={handleResetData}
                  style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.5)' }}
                >
                  <Trash2 size={18} style={{ marginRight: '0.5rem' }} /> Reset All Data
                </button>
              </div>
            </div>
          )}

          {/* ABOUT TAB */}
          {activeTab === 'about' && (
            <div className="animate-fade-in" style={{ textAlign: 'center', paddingTop: '2rem' }}>
              <div style={{ 
                width: '80px', height: '80px', 
                background: 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 1.5rem',
                boxShadow: '0 8px 32px var(--primary-glow)'
              }}>
                <SettingsIcon size={40} color="white" />
              </div>
              
              <h2 style={{ marginBottom: '0.5rem' }}>Harmony</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Version 1.0.0 (Local Edition)</p>
              
              <div style={{ 
                background: 'rgba(255,255,255,0.02)', 
                padding: '2rem', 
                borderRadius: '12px',
                textAlign: 'left',
                border: '1px solid var(--surface-border)'
              }}>
                <h3 style={{ marginBottom: '1rem' }}>About This App</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.6' }}>
                  Harmony was created with a single purpose: to provide an uninterrupted, completely private space for personal growth. 
                </p>
                <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>
                  In a world full of distractions, your goals and reflections belong to you alone. There are no algorithms, no trackers, and no mandatory cloud accounts. Just you and your potential.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
