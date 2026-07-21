// Global debug log accumulator for diagnostics
window.debugLogs = [];
const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;

const formatLogMessage = (args) => {
  return args.map(arg => {
    if (arg === null) return 'null';
    if (arg === undefined) return 'undefined';
    if (arg instanceof Error) return arg.message + '\n' + arg.stack;
    if (typeof arg === 'object') {
      try {
        return JSON.stringify(arg);
      } catch (e) {
        return String(arg);
      }
    }
    return String(arg);
  }).join(' ');
};

console.log = (...args) => {
  window.debugLogs.push({ type: 'log', time: new Date().toLocaleTimeString(), text: formatLogMessage(args) });
  originalLog.apply(console, args);
};
console.warn = (...args) => {
  window.debugLogs.push({ type: 'warn', time: new Date().toLocaleTimeString(), text: formatLogMessage(args) });
  originalWarn.apply(console, args);
};
console.error = (...args) => {
  window.debugLogs.push({ type: 'error', time: new Date().toLocaleTimeString(), text: formatLogMessage(args) });
  originalError.apply(console, args);
};

window.addEventListener('error', (e) => {
  window.debugLogs.push({ 
    type: 'error', 
    time: new Date().toLocaleTimeString(), 
    text: `Uncaught Error: ${e.message} at ${e.filename}:${e.lineno}:${e.colno}` 
  });
});
window.addEventListener('unhandledrejection', (e) => {
  window.debugLogs.push({ 
    type: 'error', 
    time: new Date().toLocaleTimeString(), 
    text: `Unhandled Rejection: ${e.reason}` 
  });
});

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

