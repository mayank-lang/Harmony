import { Activity, TrendingUp, Calendar, Zap, Star } from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

export default function Analytics({ habits, assessmentData }) {
  // Trend Data - Empty until historical XP tracking is implemented
  const trendData = [];

  // 2. Map habits to radar categories
  const getRadarData = () => {
    if (!assessmentData) return [];
    
    // Default categories if assessment data doesn't map cleanly
    const baseMap = {
      'Mental': 50,
      'Physical': 50,
      'Emotional': 50,
      'Relational': 50,
      'Environmental': 50
    };

    // Replace with assessment categories if they exist
    const categoriesData = (assessmentData && assessmentData.scores) ? assessmentData.scores : (Array.isArray(assessmentData) ? assessmentData : []);
    
    categoriesData.forEach(cat => {
      baseMap[cat.name] = parseInt(cat.score, 10) * 10; // score out of 100
    });

    // Add +5 for every habit in a category
    habits.forEach(h => {
      if (baseMap[h.category] !== undefined) {
        baseMap[h.category] = Math.min(100, baseMap[h.category] + 5);
      }
    });

    return Object.keys(baseMap)
      .filter(key => !['Physical', 'Environmental', 'Relational', 'Emotional', 'Mental'].includes(key))
      .map(key => ({
        subject: key,
        A: baseMap[key],
        fullMark: 100,
      }));
  };
  const radarData = getRadarData();

  // 3. Heatmap - Empty until historical habit tracking is implemented
  const generateHeatmap = () => {
    const days = [];
    for (let i = 0; i < 35; i++) { // 5 weeks
      days.push({ id: i, completed: false, score: 0 });
    }
    return days;
  };
  const heatmap = generateHeatmap();
  const consistencyScore = 0;

  // Custom Tooltip for Area Chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', padding: '1rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '0.25rem', fontSize: '0.85rem' }}>{label}</p>
          <p style={{ color: '#06b6d4', fontWeight: 'bold', margin: 0 }}>{payload[0].value} Total XP</p>
          {payload[0].payload.daily && <p style={{ color: 'var(--success)', fontSize: '0.75rem', marginTop: '0.25rem' }}>+{payload[0].payload.daily} Daily XP</p>}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '1200px' }}>
      <div className="flex items-center" style={{ gap: '0.75rem', marginBottom: '2rem' }}>
        <Activity size={32} className="text-gradient" />
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2rem' }}>Insights</h1>
          <p className="text-muted">Measure what matters. Visualize your growth and trajectory.</p>
        </div>
      </div>

      {/* Top Stats Bento Grid */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="glass-panel hover-scale delay-100" style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #10b981' }}>
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: '50%', color: '#10b981' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>30-Day Consistency</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-main)' }}>{consistencyScore}%</div>
          </div>
        </div>

        <div className="glass-panel hover-scale delay-200" style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: '1rem', borderRadius: '50%', color: '#f59e0b' }}>
            <Zap size={24} />
          </div>
          <div>
            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>Current Streak</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-main)' }}>7 Days</div>
            <div style={{ fontSize: '0.75rem', color: '#f59e0b' }}>1 Freeze available per goal / month</div>
          </div>
        </div>

        <div className="glass-panel hover-scale delay-300" style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '1rem', borderRadius: '50%', color: '#3b82f6' }}>
            <Calendar size={24} />
          </div>
          <div>
            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>Active Systems</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--text-main)' }}>{habits.length}</div>
          </div>
        </div>

        <div className="glass-panel hover-scale" style={{ display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ background: 'rgba(139, 92, 246, 0.1)', padding: '1rem', borderRadius: '50%', color: '#8b5cf6' }}>
            <Star size={24} />
          </div>
          <div>
            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>Best Day</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-main)', marginTop: '0.25rem' }}>Tuesday</div>
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Main XP Chart */}
        <div className="glass-panel delay-400" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={20} className="text-gradient" /> XP Trajectory (30 Days)
          </h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorXp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="xp" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorXp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Life Balance Radar */}
        <div className="glass-panel delay-500" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
            <Activity size={20} style={{ color: '#8b5cf6' }} /> Life Balance
          </h3>
          <p className="text-muted" style={{ fontSize: '0.75rem', textAlign: 'center', marginBottom: '0.5rem' }}>Category distribution</p>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Balance" dataKey="A" stroke="#8b5cf6" strokeWidth={2} fill="#8b5cf6" fillOpacity={0.4} />
                <Tooltip 
                  contentStyle={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
                  itemStyle={{ color: '#8b5cf6', fontWeight: 'bold' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upgraded Heatmap */}
      <div className="glass-panel delay-600">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} style={{ color: '#10b981' }} /> Consistency Heatmap
          </h3>
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>Last 5 Weeks</span>
        </div>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(7, 1fr)', 
          gap: '0.5rem', 
          width: '100%',
          maxWidth: '500px',
        }}>
          {['M','T','W','T','F','S','S'].map((d, i) => (
            <div key={i} className="text-muted" style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 'bold' }}>{d}</div>
          ))}
          {heatmap.map((day) => {
            let opacity = 0.1;
            if (day.score === 1) opacity = 0.4;
            if (day.score === 2) opacity = 0.7;
            if (day.score >= 3) opacity = 1.0;

            return (
              <div 
                key={day.id}
                className="hover-scale"
                style={{
                  aspectRatio: '1/1',
                  borderRadius: '6px',
                  background: day.completed ? `rgba(16, 185, 129, ${opacity})` : 'rgba(255,255,255,0.03)',
                  border: day.completed ? 'none' : '1px solid rgba(255,255,255,0.05)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                title={day.completed ? `${day.score} tasks completed` : 'No tasks completed'}
              />
            )
          })}
        </div>
      </div>
    </div>
  );
}
