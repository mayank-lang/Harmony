import { useState } from 'react';
import { GitMerge, Check, Lock, Play, Plus, X, Save, Edit, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
export const predefinedTrees = [
  {
    id: 'healing',
    title: 'Healing Journey',
    category: 'Healing',
    description: 'A path to emotional and physical restoration.',
    color: '#10b981',
    nodes: [
      { id: 'h1', title: 'Acknowledge', description: 'Write down what needs healing.', xp: 20, prerequisites: [] },
      { id: 'h2', title: 'Self-Compassion', description: 'Practice speaking kindly to yourself.', xp: 30, prerequisites: ['h1'] },
      { id: 'h3', title: 'Digital Detox', description: '1 hour without screens before bed.', xp: 30, prerequisites: ['h1'] },
      { id: 'h4', title: 'Hydration', description: 'Drink 8 glasses of water today.', xp: 20, prerequisites: ['h2', 'h3'] },
      { id: 'h5', title: 'Forgiveness', description: 'Write a letter of forgiveness.', xp: 50, prerequisites: ['h4'] },
      { id: 'h6', title: 'Nature Walk', description: 'Spend 20 minutes walking in nature.', xp: 40, prerequisites: ['h5'] },
      { id: 'h7', title: 'Breath Release', description: 'Practice sighing exhalations.', xp: 30, prerequisites: ['h6'] },
      { id: 'h8', title: 'Somatic Check-in', description: 'Notice where you hold stress.', xp: 40, prerequisites: ['h6'] },
      { id: 'h9', title: 'Gentle Stretching', description: '10 minutes of intuitive movement.', xp: 30, prerequisites: ['h7', 'h8'] },
      { id: 'h10', title: 'Nourish', description: 'Cook a healthy meal.', xp: 40, prerequisites: ['h9'] },
      { id: 'h11', title: 'Boundary Setting', description: 'Say no to something that drains you.', xp: 50, prerequisites: ['h10'] },
      { id: 'h12', title: 'Journal Release', description: 'Tear up negative thoughts.', xp: 50, prerequisites: ['h11'] },
      { id: 'h13', title: 'Sleep Hygiene', description: 'Get 8 hours of rest.', xp: 60, prerequisites: ['h12'] },
      { id: 'h14', title: 'Wholeness', description: 'Reflect on your progress.', xp: 100, prerequisites: ['h13'] }
    ]
  },
  {
    id: 'meditation',
    title: 'Meditation Mastery',
    category: 'Meditation',
    description: 'Cultivate a deep, unshakable presence.',
    color: '#8b5cf6',
    nodes: [
      { id: 'm1', title: 'The Breath', description: 'Focus on your breath for 3 minutes.', xp: 20, prerequisites: [] },
      { id: 'm2', title: 'Counting', description: 'Count 10 consecutive breaths.', xp: 30, prerequisites: ['m1'] },
      { id: 'm3', title: 'Body Scan', description: '5-minute guided body scan.', xp: 30, prerequisites: ['m2'] },
      { id: 'm4', title: 'Sound Awareness', description: 'Listen to ambient sounds.', xp: 40, prerequisites: ['m3'] },
      { id: 'm5', title: 'Thought Labeling', description: 'Label thoughts and let them go.', xp: 40, prerequisites: ['m4'] },
      { id: 'm6', title: 'Open Monitoring', description: 'Sit in choiceless awareness.', xp: 50, prerequisites: ['m5'] },
      { id: 'm7', title: 'Loving-Kindness', description: 'Direct well-wishes to yourself.', xp: 50, prerequisites: ['m6'] },
      { id: 'm8', title: 'Mantra', description: 'Repeat a calming phrase.', xp: 40, prerequisites: ['m6'] },
      { id: 'm9', title: 'Walking Meditation', description: 'Meditate while walking.', xp: 60, prerequisites: ['m7', 'm8'] },
      { id: 'm10', title: 'Vipassana', description: 'Observe sensations arising.', xp: 60, prerequisites: ['m9'] },
      { id: 'm11', title: 'Extended Sit', description: 'Meditate for 20 minutes.', xp: 70, prerequisites: ['m10'] },
      { id: 'm12', title: 'Eyes Open', description: 'Meditate with eyes open.', xp: 50, prerequisites: ['m11'] },
      { id: 'm13', title: 'Integration', description: 'Mindfulness in a mundane chore.', xp: 60, prerequisites: ['m12'] },
      { id: 'm14', title: 'Zen Mind', description: 'Sit in silence for 30 minutes.', xp: 100, prerequisites: ['m13'] }
    ]
  },
  {
    id: 'yoga',
    title: 'Yoga Practice',
    category: 'Yoga',
    description: 'Unite mind, body, and spirit through movement.',
    color: '#f59e0b',
    nodes: [
      { id: 'y1', title: 'Child\'s Pose', description: 'Rest in Balasana.', xp: 20, prerequisites: [] },
      { id: 'y2', title: 'Cat-Cow', description: 'Warm up the spine.', xp: 20, prerequisites: ['y1'] },
      { id: 'y3', title: 'Downward Dog', description: 'Hold Adho Mukha Svanasana.', xp: 30, prerequisites: ['y2'] },
      { id: 'y4', title: 'Sun Salutation A', description: '3 rounds of Surya Namaskar A.', xp: 50, prerequisites: ['y3'] },
      { id: 'y5', title: 'Warrior I', description: 'Strength in Virabhadrasana I.', xp: 40, prerequisites: ['y4'] },
      { id: 'y6', title: 'Warrior II', description: 'Open hips in Virabhadrasana II.', xp: 40, prerequisites: ['y5'] },
      { id: 'y7', title: 'Tree Pose', description: 'Balance in Vrksasana.', xp: 50, prerequisites: ['y6'] },
      { id: 'y8', title: 'Triangle Pose', description: 'Stretch in Trikonasana.', xp: 40, prerequisites: ['y7'] },
      { id: 'y9', title: 'Seated Fold', description: 'Calm the nervous system.', xp: 40, prerequisites: ['y8'] },
      { id: 'y10', title: 'Bridge Pose', description: 'Open the chest.', xp: 50, prerequisites: ['y9'] },
      { id: 'y11', title: 'Pigeon Pose', description: 'Release hip tension.', xp: 60, prerequisites: ['y10'] },
      { id: 'y12', title: 'Supine Twist', description: 'Wring out tension.', xp: 40, prerequisites: ['y11'] },
      { id: 'y13', title: 'Savasana', description: '5 minutes of total relaxation.', xp: 50, prerequisites: ['y12'] },
      { id: 'y14', title: 'Flow State', description: 'Full 30-minute Vinyasa flow.', xp: 100, prerequisites: ['y13'] }
    ]
  },
  {
    id: 'peace',
    title: 'Inner Peace',
    category: 'Peace',
    description: 'Find serenity amidst the chaos of daily life.',
    color: '#0ea5e9',
    nodes: [
      { id: 'p1', title: 'Pause', description: 'Take 3 deep breaths before responding.', xp: 20, prerequisites: [] },
      { id: 'p2', title: 'Morning Quiet', description: 'First 10 minutes in silence.', xp: 30, prerequisites: ['p1'] },
      { id: 'p3', title: 'News Fast', description: 'No news for 24 hours.', xp: 40, prerequisites: ['p2'] },
      { id: 'p4', title: 'Declutter', description: 'Clear one physical surface.', xp: 40, prerequisites: ['p2'] },
      { id: 'p5', title: 'Gratitude List', description: 'Write down 5 things.', xp: 30, prerequisites: ['p3', 'p4'] },
      { id: 'p6', title: 'Acceptance', description: 'Acknowledge what you cannot change.', xp: 50, prerequisites: ['p5'] },
      { id: 'p7', title: 'Slow Eating', description: 'Eat mindfully without screens.', xp: 40, prerequisites: ['p6'] },
      { id: 'p8', title: 'Single-tasking', description: 'Only one thing at a time for an hour.', xp: 50, prerequisites: ['p7'] },
      { id: 'p9', title: 'Letting Go', description: 'Give away an item.', xp: 40, prerequisites: ['p8'] },
      { id: 'p10', title: 'Active Listening', description: 'Listen without planning a response.', xp: 50, prerequisites: ['p9'] },
      { id: 'p11', title: 'Evening Wind-down', description: 'Dim lights 1 hour before bed.', xp: 40, prerequisites: ['p10'] },
      { id: 'p12', title: 'Optimism', description: 'Reframe a negative thought.', xp: 50, prerequisites: ['p11'] },
      { id: 'p13', title: 'Service', description: 'A small act of kindness.', xp: 60, prerequisites: ['p12'] },
      { id: 'p14', title: 'Equanimity', description: 'Maintain peace during stress.', xp: 100, prerequisites: ['p13'] }
    ]
  },
  {
    id: 'eco',
    title: 'Eco-Warrior Path',
    category: 'Environment',
    description: 'Transform your lifestyle to protect and regenerate the planet.',
    color: '#22c55e',
    nodes: [
      { id: 'e1', title: 'Reusable Habits', description: 'Switch to a reusable water bottle and bags.', xp: 20, prerequisites: [] },
      { id: 'e2', title: 'Energy Audit', description: 'Turn off all unnecessary lights and unplug devices.', xp: 20, prerequisites: ['e1'] },
      { id: 'e3', title: 'Water Saver', description: 'Take a 5-minute shower.', xp: 30, prerequisites: ['e1'] },
      { id: 'e4', title: 'Meatless Day', description: 'Eat entirely plant-based for one full day.', xp: 40, prerequisites: ['e2', 'e3'] },
      { id: 'e5', title: 'Conscious Consumer', description: 'Avoid buying any non-essential plastic packaging today.', xp: 40, prerequisites: ['e4'] },
      { id: 'e6', title: 'Composting Start', description: 'Set up a small compost bin or freeze your scraps.', xp: 50, prerequisites: ['e5'] },
      { id: 'e7', title: 'Green Transport', description: 'Walk, bike, or take public transit instead of driving.', xp: 50, prerequisites: ['e4'] },
      { id: 'e8', title: 'Local Cleanup', description: 'Spend 20 minutes picking up trash in your neighborhood.', xp: 60, prerequisites: ['e6', 'e7'] },
      { id: 'e9', title: 'Advocacy', description: 'Sign an environmental petition or email a representative.', xp: 50, prerequisites: ['e8'] },
      { id: 'e10', title: 'Plant a Seed', description: 'Plant a tree, garden, or donate to a reforestation project.', xp: 80, prerequisites: ['e9'] },
      { id: 'e11', title: 'Zero Waste Challenge', description: 'Produce zero trash (only compost/recycling) for 24 hours.', xp: 100, prerequisites: ['e10'] }
    ]
  }
];


export default function SkillTrees({ 
  enrolledTrees, 
  setEnrolledTrees, 
  nodeProgress, 
  setNodeProgress, 
  customTrees,
  setCustomTrees,
  userLevel,
  addToast,
  toggleSkillNode,
  deletedTreeIds = [],
  setDeletedTreeIds = () => {}
}) {
  const [isBuilderMode, setIsBuilderMode] = useState(false);
  const [editingTreeId, setEditingTreeId] = useState(null);
  const [openTreeId, setOpenTreeId] = useState(null);

  const [newTree, setNewTree] = useState({
    title: '',
    category: '',
    description: '',
    color: '#3b82f6',
    levelRequired: 1,
    nodes: []
  });
  
  const [newNode, setNewNode] = useState({
    title: '',
    description: '',
    xp: 20,
    prerequisiteId: ''
  });

  const enrollInTree = (treeId, levelRequired) => {
    if (levelRequired && userLevel < levelRequired) {
      addToast(`Level ${levelRequired} required to unlock this path.`);
      return;
    }
    if (!enrolledTrees.includes(treeId)) {
      setEnrolledTrees([...enrolledTrees, treeId]);
      addToast(`Enrolled in new Skill Path! Check your dashboard for active tasks.`);
    }
  };

  const isNodeUnlocked = (node) => {
    if (node.prerequisites.length === 0) return true;
    return node.prerequisites.every(reqId => nodeProgress[reqId] === 'completed');
  };

  const handleAddNode = () => {
    if (!newNode.title || !newNode.description) return;
    
    const node = {
      id: `custom_node_${Date.now()}`,
      title: newNode.title,
      description: newNode.description,
      xp: parseInt(newNode.xp) || 20,
      prerequisites: newNode.prerequisiteId ? [newNode.prerequisiteId] : []
    };
    
    setNewTree({ ...newTree, nodes: [...newTree.nodes, node] });
    setNewNode({ title: '', description: '', xp: 20, prerequisiteId: '' });
  };

  const handleRemoveNode = (nodeId) => {
    setNewTree(prev => ({ ...prev, nodes: prev.nodes.filter(n => n.id !== nodeId) }));
  };

  const handleSaveTree = () => {
    if (!newTree.title || newTree.nodes.length === 0) {
      addToast("Please add a title and at least one node.");
      return;
    }

    if (editingTreeId) {
      const updatedTrees = customTrees.map(t => t.id === editingTreeId ? { ...newTree } : t);
      setCustomTrees(updatedTrees);
      addToast("Custom Skill Tree updated!");
    } else {
      const treeToSave = {
        ...newTree,
        id: `custom_tree_${Date.now()}`
      };
      setCustomTrees([...customTrees, treeToSave]);
      addToast("Custom Skill Tree created!");
    }

    setIsBuilderMode(false);
    setEditingTreeId(null);
    setNewTree({ title: '', category: '', description: '', color: '#3b82f6', levelRequired: 1, nodes: [] });
  };

  const handleEditTreeClick = (tree) => {
    setEditingTreeId(tree.id);
    setNewTree({ ...tree });
    setIsBuilderMode(true);
    setOpenTreeId(null);
  };

  const handleDeleteTree = (treeId, isCustom) => {
    if (!confirm("Are you sure you want to delete this skill tree?")) return;
    
    if (isCustom) {
      setCustomTrees(customTrees.filter(t => t.id !== treeId));
    } else {
      setDeletedTreeIds([...deletedTreeIds, treeId]);
    }
    setEnrolledTrees(enrolledTrees.filter(id => id !== treeId));
    addToast("Skill Tree deleted.");
  };



  const allTrees = [...predefinedTrees.filter(t => !deletedTreeIds.includes(t.id)), ...customTrees];

  return (
    <div className="container animate-fade-in" style={{ maxWidth: '1000px' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="flex items-center" style={{ gap: '0.75rem', flex: '1 1 auto', minWidth: '300px' }}>
          <GitMerge size={32} className="text-gradient" />
          <div>
            <h1 className="text-gradient" style={{ fontSize: '2rem', margin: 0 }}>Skill Trees</h1>
            <p className="text-muted" style={{ margin: 0 }}>Follow guided paths or build your own to unlock higher levels.</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }} onClick={() => {
            setIsBuilderMode(!isBuilderMode);
            setEditingTreeId(null);
            setNewTree({ title: '', category: '', description: '', color: '#3b82f6', levelRequired: 1, nodes: [] });
          }}>
            {isBuilderMode ? <X size={18} /> : <Plus size={18} />}
            {isBuilderMode ? "Cancel" : "Build Custom Tree"}
          </button>
        </div>
      </div>



      {isBuilderMode && (
        <div className="glass-panel animate-fade-in" style={{ marginBottom: '3rem', border: '1px solid var(--primary-color)' }}>
          <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary-color)' }}>{editingTreeId ? 'Edit Custom Tree' : 'Create Custom Tree'}</h2>
          
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
            <div>
              <label className="text-sm text-muted">Tree Title</label>
              <input type="text" value={newTree.title} onChange={e => setNewTree({...newTree, title: e.target.value})} placeholder="e.g. Learn Guitar" />
            </div>
            <div>
              <label className="text-sm text-muted">Category</label>
              <input type="text" value={newTree.category} onChange={e => setNewTree({...newTree, category: e.target.value})} placeholder="e.g. Music" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="text-sm text-muted">Description</label>
              <input type="text" value={newTree.description} onChange={e => setNewTree({...newTree, description: e.target.value})} placeholder="Describe this journey..." />
            </div>
            <div>
              <label className="text-sm text-muted">Theme Color</label>
              <input type="color" value={newTree.color} onChange={e => setNewTree({...newTree, color: e.target.value})} style={{ width: '100%', height: '40px', borderRadius: '4px', cursor: 'pointer' }} />
            </div>
            <div>
              <label className="text-sm text-muted">Minimum User Level Required</label>
              <input type="number" value={newTree.levelRequired} onChange={e => setNewTree({...newTree, levelRequired: parseInt(e.target.value) || 1})} min="1" />
            </div>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Manage Nodes ({newTree.nodes.length})</h3>
            
            {/* List existing nodes with delete button */}
            {newTree.nodes.length > 0 && (
              <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {newTree.nodes.map(n => (
                  <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '0.5rem 1rem', borderRadius: '4px' }}>
                    <div>
                      <strong style={{ display: 'block' }}>{n.title}</strong>
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>{n.description}</span>
                    </div>
                    <button onClick={() => handleRemoveNode(n.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <h4 style={{ marginBottom: '0.5rem', color: 'var(--primary-color)' }}>Add a New Node</h4>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <input type="text" value={newNode.title} onChange={e => setNewNode({...newNode, title: e.target.value})} placeholder="Node Title (e.g. Buy a guitar)" />
              </div>
              <div>
                <input type="number" value={newNode.xp} onChange={e => setNewNode({...newNode, xp: e.target.value})} placeholder="XP Reward (e.g. 20)" />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <input type="text" value={newNode.description} onChange={e => setNewNode({...newNode, description: e.target.value})} placeholder="Short description..." />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="text-sm text-muted">Prerequisite (Node that must be completed first)</label>
                <select value={newNode.prerequisiteId} onChange={e => setNewNode({...newNode, prerequisiteId: e.target.value})}>
                  <option value="">None (Start immediately)</option>
                  {newTree.nodes.map(n => (
                    <option key={n.id} value={n.id}>{n.title}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn-outline" style={{ marginTop: '1rem' }} onClick={handleAddNode}>
              <Plus size={16} /> Add Node to Tree
            </button>
          </div>

          <button className="btn btn-primary" onClick={handleSaveTree} style={{ width: '100%' }}>
            <Save size={18} /> {editingTreeId ? 'Update Custom Tree' : 'Save Custom Tree'}
          </button>
        </div>
      )}

      <div className="grid" style={{ gap: '1rem' }}>
        {allTrees.map(tree => {
          const isEnrolled = enrolledTrees.includes(tree.id);
          const isLockedByLevel = tree.levelRequired && userLevel < tree.levelRequired;
          const isOpen = openTreeId === tree.id;
          const isCustom = customTrees.some(t => t.id === tree.id);
          
          const today = new Date().toLocaleDateString();
          const dailyCompletions = tree.nodes.filter(n => nodeProgress[`${n.id}_last_done`] === today).length;
          const reachedDailyLimit = dailyCompletions >= 3;
          
          return (
            <div key={tree.id} className="glass-panel" style={{ borderLeft: `4px solid ${tree.color}`, opacity: isLockedByLevel ? 0.7 : 1, padding: 0, overflow: 'hidden' }}>
              
              {/* Accordion Header */}
              <div 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', cursor: 'pointer', background: isOpen ? 'rgba(0,0,0,0.1)' : 'transparent' }}
                onClick={() => setOpenTreeId(isOpen ? null : tree.id)}
              >
                <div>
                  <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {tree.title}
                    {isEnrolled && <span style={{ fontSize: '0.75rem', background: 'var(--success)', color: '#fff', padding: '2px 8px', borderRadius: '12px' }}>Enrolled</span>}
                    {isLockedByLevel && <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '12px' }}><Lock size={12} style={{ display: 'inline', marginRight: '0.25rem' }} /> Lvl {tree.levelRequired} Req</span>}
                  </h2>
                  <p className="text-muted" style={{ margin: 0 }}>{tree.description}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteTree(tree.id, isCustom); }}
                    style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                    title="Delete Tree"
                  >
                    <Trash2 size={16} />
                  </button>
                  {isCustom && !isLockedByLevel && (
                    <button 
                      className="btn btn-outline" 
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                      onClick={(e) => { e.stopPropagation(); handleEditTreeClick(tree); }}
                    >
                      <Edit size={14} /> Edit
                    </button>
                  )}
                  {!isEnrolled && (
                    <button 
                      className="btn btn-primary" 
                      onClick={(e) => { e.stopPropagation(); enrollInTree(tree.id, tree.levelRequired); }} 
                      style={{ background: isLockedByLevel ? 'var(--surface-color)' : tree.color, cursor: isLockedByLevel ? 'not-allowed' : 'pointer', padding: '0.4rem 1rem' }}
                    >
                      {isLockedByLevel ? `Lvl ${tree.levelRequired}` : 'Enroll'}
                    </button>
                  )}
                  {isOpen ? <ChevronUp size={24} color="var(--text-muted)" /> : <ChevronDown size={24} color="var(--text-muted)" />}
                </div>
              </div>

              {/* Accordion Body (Tree Visualization) */}
              {isOpen && (
                <div style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
                  <div style={{ position: 'relative', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-lg)' }}>
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                      {tree.nodes.map(node => {
                        const isUnlockedNode = isNodeUnlocked(node);
                        const status = nodeProgress[node.id] || (isUnlockedNode ? 'unlocked' : 'locked');
                        const doneToday = nodeProgress[`${node.id}_last_done`] === today;
                        
                        let bg = 'var(--surface-color)';
                        let border = 'var(--surface-border)';
                        let opacity = 1;
                        
                        if (status === 'locked' || isLockedByLevel) { opacity = 0.5; }
                        if (status === 'completed') { bg = `rgba(${hexToRgb(tree.color)}, 0.15)`; border = tree.color; }
                        if (status === 'unlocked' && isEnrolled) { border = 'var(--warning)'; }
                        if (doneToday) {
                          bg = `rgba(16, 185, 129, 0.15)`;
                          border = 'var(--success)';
                        }

                        return (
                          <div key={node.id} style={{ 
                            padding: '1rem', 
                            background: bg, 
                            border: `1px solid ${border}`,
                            borderRadius: 'var(--radius-md)',
                            opacity: opacity,
                            transition: 'all 0.3s'
                          }}>
                            <div className="flex justify-between items-center" style={{ marginBottom: '0.5rem' }}>
                              <h4 style={{ fontWeight: 600 }}>{node.title}</h4>
                              {doneToday && <Check size={16} color="var(--success)" />}
                              {!doneToday && status === 'completed' && <Check size={16} color={tree.color} />}
                              {(status === 'locked' || isLockedByLevel) && <Lock size={16} color="var(--text-muted)" />}
                              {!doneToday && status === 'unlocked' && isEnrolled && !isLockedByLevel && <Play size={16} color="var(--warning)" />}
                            </div>
                            <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.5rem' }}>{node.description}</p>
                            {node.activity && (
                              <div style={{ fontSize: '0.75rem', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '0.5rem' }}>
                                <strong>Activity:</strong> {node.activity}
                              </div>
                            )}
                            
                            {isEnrolled && !isLockedByLevel && isUnlockedNode && (
                              <div style={{ marginTop: '0.75rem' }}>
                                {doneToday ? (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    Done Today (+{node.xp} XP)
                                  </div>
                                ) : (
                                  reachedDailyLimit ? (
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Daily Limit Reached (3/3)</div>
                                  ) : (
                                    <button 
                                      className="btn btn-primary" 
                                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', width: '100%', background: tree.color }}
                                      onClick={(e) => { e.stopPropagation(); toggleSkillNode(node.id, tree.id, node.xp); }}
                                    >
                                      Earn +{node.xp} XP
                                    </button>
                                  )
                                )}
                              </div>
                            )}

                            {(!isEnrolled || isLockedByLevel || !isUnlockedNode) && (
                              <div className="flex justify-between items-center" style={{ fontSize: '0.75rem', marginTop: '0.5rem' }}>
                                <span className="text-gradient">+{node.xp} XP</span>
                                {node.prerequisites && node.prerequisites.length > 0 && (
                                  <span className="text-muted flex items-center">
                                    Requires: {tree.nodes.find(n => n.id === node.prerequisites[0])?.title || 'Previous'}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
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
