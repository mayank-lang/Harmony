import React, { useState, useEffect } from 'react';
import './ThemeEffects.css';

const ThemeEffects = () => {
  const [theme, setTheme] = useState('default');

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          setTheme(document.documentElement.getAttribute('data-theme') || 'default');
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });
    setTheme(document.documentElement.getAttribute('data-theme') || 'default');

    return () => observer.disconnect();
  }, []);

  if (theme === 'cherry') {
    return (
      <div className="theme-effects cherry-blossoms">
        {Array.from({ length: 25 }).map((_, i) => (
          <div key={i} className="petal" style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${6 + Math.random() * 6}s`
          }}></div>
        ))}
      </div>
    );
  }

  if (theme === 'emerald' || theme === 'autumn') {
    return (
      <div className="theme-effects fireflies">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className={`firefly ${theme === 'autumn' ? 'amber' : 'green'}`} style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 4}s`,
            animationDuration: `${3 + Math.random() * 4}s`
          }}></div>
        ))}
      </div>
    );
  }

  if (theme === 'seaglass') {
    return (
      <div className="theme-effects bubbles">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="bubble" style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 4}s`,
            animationDuration: `${5 + Math.random() * 7}s`,
            width: `${5 + Math.random() * 20}px`,
            height: `${5 + Math.random() * 20}px`
          }}></div>
        ))}
      </div>
    );
  }
  
  if (theme === 'cosmic' || theme === 'endless-sky') {
    return (
      <div className="theme-effects stars">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="star" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${2 + Math.random() * 4}s`
          }}></div>
        ))}
      </div>
    );
  }

  if (theme === 'lavender') {
    return (
      <div className="theme-effects lavender-dust">
        {Array.from({ length: 30 }).map((_, i) => (
          <div key={i} className="dust-mote" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 6}s`,
            animationDuration: `${6 + Math.random() * 6}s`,
            opacity: Math.random() * 0.5 + 0.2,
            transform: `scale(${Math.random() * 0.8 + 0.5})`
          }}></div>
        ))}
      </div>
    );
  }

  return null;
};

export default ThemeEffects;
