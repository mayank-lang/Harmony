import { Medal, Lock, Sparkles, CheckCircle, Bell, BellOff } from 'lucide-react';
import { allBadges } from '../data/achievements';
import { useState } from 'react';

export default function Achievements({ achievements, popupsEnabled, setPopupsEnabled }) {
  const [hoveredBadge, setHoveredBadge] = useState(null);

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '1000px' }}>
      <div className="flex justify-between" style={{ alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1.5rem' }}>
        <div className="flex items-center" style={{ gap: '0.75rem' }}>
          <Medal size={32} className="text-gradient" />
          <div>
            <h1 className="text-gradient" style={{ fontSize: '2rem' }}>Achievements</h1>
            <p className="text-muted">Badges earned through consistency and growth.</p>
          </div>
        </div>
        <div style={{ maxWidth: '400px', width: '100%', flexShrink: 1, marginBottom: '1rem' }}>
          <div className="flex justify-between items-center text-sm" style={{ marginBottom: '0.5rem' }}>
            <span className="text-muted" style={{ textAlign: 'left' }}>Completion</span>
            <span className="text-gradient" style={{ fontWeight: 'bold', textAlign: 'right' }}>{achievements.length} / {allBadges.length}</span>
          </div>
          <div style={{ width: '100%', height: '8px', background: 'var(--surface-color)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${(achievements.length / allBadges.length) * 100}%`, 
              height: '100%', 
              background: 'var(--primary-color)',
              transition: 'width 0.5s ease'
            }}></div>
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {allBadges.map(badge => {
          const isUnlocked = achievements.includes(badge.id);
          const Icon = isUnlocked ? badge.icon : Lock;
          const isHovered = hoveredBadge === badge.id;
          
          return (
            <div 
              key={badge.id} 
              onMouseEnter={() => setHoveredBadge(badge.id)}
              onMouseLeave={() => setHoveredBadge(null)}
              className={`glass-panel delay-100 ${isUnlocked ? 'hover-scale' : ''}`}
              style={{ 
                display: 'flex',
                padding: '1.5rem 1rem',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                opacity: isUnlocked ? 1 : 0.6,
                borderColor: isUnlocked ? badge.color : 'var(--surface-border)',
                background: isUnlocked ? `rgba(${hexToRgb(badge.color)}, 0.1)` : 'var(--surface-color)',
                position: 'relative',
                cursor: !isUnlocked ? 'help' : 'default'
              }}
            >
              {/* Right-aligned Status */}
              <div style={{ position: 'absolute', top: '12px', right: '16px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '1px', color: isUnlocked ? badge.color : 'var(--text-muted)', fontWeight: 600 }}>
                {isUnlocked ? 'Unlocked' : 'Locked'}
              </div>

              <div style={{ 
                background: isUnlocked ? `rgba(${hexToRgb(badge.color)}, 0.2)` : 'rgba(255,255,255,0.05)',
                padding: '0.75rem',
                borderRadius: '50%',
                marginBottom: '1rem',
                color: isUnlocked ? badge.color : 'var(--text-muted)'
              }}>
                <Icon size={32} />
              </div>
              <div style={{ minHeight: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
                {isHovered ? (
                  <span className="text-sm" style={{ color: 'var(--text-main)', lineHeight: '1.4' }}>
                    {!isUnlocked ? 'Unlock: ' : ''}{badge.description}
                  </span>
                ) : (
                  <h3 style={{ margin: 0, color: isUnlocked ? 'var(--text-main)' : 'var(--text-muted)' }}>
                    {badge.name}
                  </h3>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? 
    `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` 
    : '255, 255, 255';
}
