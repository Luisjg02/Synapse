'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MeetingResponse } from '@/types';
import { 
  Share2, ChevronRight, CheckCircle2, Circle, Eye, Database, Shield, LayoutGrid,
  Maximize2, Minimize2, AlignLeft, Search
} from 'lucide-react';

interface SynapseMindMapProps {
  meeting: MeetingResponse;
}

interface MindMapNode {
  id: string;
  label: string;
  type: 'root' | 'category' | 'task';
  category?: 'Persistencia' | 'Seguridad' | 'Gestión';
  details?: string;
  owner?: string;
  confidence?: number;
  due?: string;
  status?: 'PENDIENTE' | 'COMPLETADO';
}

export default function SynapseMindMap({ meeting }: SynapseMindMapProps) {
  const [activeNodeId, setActiveNodeId] = useState<string | null>('root');
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Persistencia', 'Seguridad', 'Gestión']);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isTextExpanded, setIsTextExpanded] = useState(false);

  // Categorize task dynamically mapping to Spanish categories
  const categorizeTask = (title: string): 'Persistencia' | 'Seguridad' | 'Gestión' => {
    const t = title.toLowerCase();
    if (t.includes('base de datos') || t.includes('db') || t.includes('migrac') || t.includes('postgres') || t.includes('sqlite') || t.includes('sql') || t.includes('database')) {
      return 'Persistencia';
    }
    if (t.includes('cifrad') || t.includes('aes') || t.includes('hmac') || t.includes('seguridad') || t.includes('token') || t.includes('inyecc') || t.includes('filtro') || t.includes('kms') || t.includes('llave') || t.includes('security') || t.includes('key') || t.includes('encryption')) {
      return 'Seguridad';
    }
    return 'Gestión';
  };

  const categories: Array<'Persistencia' | 'Seguridad' | 'Gestión'> = ['Persistencia', 'Seguridad', 'Gestión'];

  // Map category labels dynamically
  const getCategoryDisplay = (cat: string) => {
    return cat; // Already in Spanish
  };

  // Translation helper for dynamic values from the database
  const translateDynamicText = (text: string) => {
    if (!text) return '';
    let t = text;
    // Common meeting titles
    t = t.replace(/Voice Analysis/g, 'Análisis de Voz');
    t = t.replace(/Resilient Schema Correction/g, 'Corrección Resiliente de Esquemas');
    t = t.replace(/Standard Synchronization Meeting/g, 'Reunión de Sincronización Estándar');
    t = t.replace(/Test 1/g, 'Prueba 1');
    t = t.replace(/Initial Launch of the Synapse Dashboard/g, 'Lanzamiento Inicial del Dashboard Synapse');
    
    // Details/descriptions
    t = t.replace(/Central theme of the executive session/g, 'Tema central de la sesión ejecutiva');
    t = t.replace(/Operational area:/g, 'Área operativa:');
    
    return t;
  };

  // Root Node
  const rootNode: MindMapNode = {
    id: 'root',
    label: translateDynamicText(meeting.title),
    type: 'root',
    details: 'Tema central de la sesión ejecutiva'
  };

  // Generate category nodes
  const categoryNodes: MindMapNode[] = categories.map(cat => ({
    id: `cat-${cat}`,
    label: cat,
    type: 'category',
    details: `Área operativa de ${cat}`
  }));

  // Generate task nodes dynamically from meeting items
  const taskNodes: MindMapNode[] = meeting.action_items.map((task) => ({
    id: task.id,
    label: task.task_title,
    type: 'task',
    category: categorizeTask(task.task_title),
    details: task.task_title,
    owner: task.owner_inferred,
    confidence: task.confidence_score,
    due: task.due_date_relative,
    status: task.status === 'COMPLETADO' ? 'COMPLETADO' : 'PENDIENTE'
  }));

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleAllCategories = (expand: boolean) => {
    setExpandedCategories(expand ? categories : []);
  };

  // Filter tasks based on search & status filter
  const filteredTaskNodes = taskNodes.filter(task => {
    const matchesSearch = task.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (task.owner?.toLowerCase() || '').includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || 
                          (statusFilter === 'COMPLETED' && task.status === 'COMPLETADO') || 
                          (statusFilter === 'PENDING' && task.status === 'PENDIENTE');
    return matchesSearch && matchesStatus;
  });

  const activeNodeDetails = [...categoryNodes, ...taskNodes, rootNode].find(n => n.id === activeNodeId);

  const getCategoryIcon = (cat: string) => {
    if (cat === 'Persistencia') return <Database className="w-3.5 h-3.5" />;
    if (cat === 'Seguridad') return <Shield className="w-3.5 h-3.5" />;
    return <LayoutGrid className="w-3.5 h-3.5" />;
  };

  const mindMapContent = (
    <div className={`space-y-4 h-full flex flex-col ${isMaximized ? 'bg-white p-6 rounded-2xl max-w-6xl w-full max-h-[85vh] shadow-2xl overflow-hidden' : ''}`}>
      {/* Mind Map Controls Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-slate-100 shrink-0">
        <div className="flex items-center space-x-2">
          <Share2 className="w-4.5 h-4.5 text-indigo-500 animate-pulse" />
          <div>
            <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Synapse Mind Map {isMaximized && '(Vista Expandida)'}
            </h3>
            <p className="text-[9.5px] text-slate-400 font-medium">Grafo conceptual interactivo de las tareas discutidas</p>
          </div>
        </div>

        {/* Toolbar & Filter Options */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Search bar */}
          <div className="relative flex-1 md:flex-initial">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="pl-8 pr-3 py-1.5 w-full md:w-32 border border-slate-200 rounded-lg text-[10px] focus:outline-none focus:border-indigo-400 bg-slate-50/50"
            />
          </div>

          {/* Status Filters */}
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden text-[9px] bg-slate-50/30 font-semibold select-none">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-2 py-1.5 transition-colors ${statusFilter === 'ALL' ? 'bg-indigo-50 text-indigo-700 font-bold border-r border-slate-200' : 'text-slate-500 hover:bg-slate-100 border-r border-slate-200'}`}
            >
              Todos
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-2 py-1.5 transition-colors ${statusFilter === 'PENDING' ? 'bg-indigo-50 text-indigo-700 font-bold border-r border-slate-200' : 'text-slate-500 hover:bg-slate-100 border-r border-slate-200'}`}
            >
              Pendientes
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-2 py-1.5 transition-colors ${statusFilter === 'COMPLETED' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              Hechos
            </button>
          </div>

          {/* Text wrap control */}
          <button
            onClick={() => setIsTextExpanded(!isTextExpanded)}
            className={`px-2 py-1.5 border rounded-lg text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isTextExpanded 
                ? 'bg-indigo-50 border-indigo-250 text-indigo-700' 
                : 'border-slate-200 text-slate-655 hover:bg-slate-55'
            }`}
            title="Ajustar texto para ver nombres completos"
          >
            <AlignLeft className="w-3.5 h-3.5" />
            <span>{isTextExpanded ? 'Ajustado' : 'Ajustar Texto'}</span>
          </button>

          {/* Maximize Toggle */}
          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-655 hover:bg-slate-55 flex items-center gap-1 cursor-pointer transition-colors"
            title={isMaximized ? "Minimizar panel" : "Maximizar mapa conceptual"}
          >
            {isMaximized ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Minimizar</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Maximizar Mapa</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mind Map Canvas and Details layout */}
      <div className={`relative flex-1 border border-slate-100 rounded-lg bg-slate-50/40 p-5 flex flex-col lg:flex-row gap-6 overflow-hidden select-none ${isMaximized ? 'min-h-[460px]' : 'min-h-[380px]'}`}>
        
        {/* Node Tree visualization area */}
        <div className="flex-1 flex flex-col justify-center space-y-6 relative z-10 overflow-y-auto custom-scrollbar pr-2">
          
          {/* Main Layout containing Root and Branch groups */}
          <div className="flex flex-col md:flex-row items-center gap-6 justify-center md:justify-start">
            
            {/* Root Node Pillar */}
            <div className="flex-shrink-0 flex items-center justify-center py-4 md:py-0">
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: '0 4px 12px rgba(99, 102, 241, 0.08)' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveNodeId('root')}
                onMouseEnter={() => setHoveredNodeId('root')}
                onMouseLeave={() => setHoveredNodeId(null)}
                className={`max-w-[140px] px-4 py-3.5 rounded-xl border text-xs font-bold leading-relaxed transition-all text-center shadow-xs ${
                  activeNodeId === 'root'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 ring-2 ring-indigo-200'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-350'
                }`}
              >
                <div className="text-[9px] text-indigo-500 uppercase tracking-widest font-bold mb-1.5">Reunión</div>
                <div className={isTextExpanded ? 'whitespace-normal break-words' : 'line-clamp-3'}>{rootNode.label}</div>
              </motion.button>
            </div>

            {/* SVG Connecting lines for root to categories */}
            <div className="hidden md:block w-5 h-20 relative pointer-events-none">
              <svg className="absolute inset-0 w-full h-full text-slate-200" viewBox="0 0 20 80">
                <path d="M0,40 Q10,40 10,15 T20,10" fill="none" stroke="currentColor" strokeWidth="1.5" className={hoveredNodeId?.includes('Persistencia') ? 'text-indigo-400 stroke-2' : ''} />
                <path d="M0,40 H20" fill="none" stroke="currentColor" strokeWidth="1.5" className={hoveredNodeId?.includes('Seguridad') ? 'text-indigo-400 stroke-2' : ''} />
                <path d="M0,40 Q10,40 10,65 T20,70" fill="none" stroke="currentColor" strokeWidth="1.5" className={hoveredNodeId?.includes('Gestión') ? 'text-indigo-400 stroke-2' : ''} />
              </svg>
            </div>

            {/* Branches Area */}
            <div className="flex-1 flex flex-col space-y-5 w-full">
              {categories.map((cat) => {
                const isExpanded = expandedCategories.includes(cat);
                const catNodeId = `cat-${cat}`;
                
                // Filter tasks under this category
                const catTasks = filteredTaskNodes.filter(t => t.category === cat);
                
                return (
                  <div key={cat} className="flex items-start gap-4">
                    {/* Category Box Node */}
                    <div className="flex-shrink-0 pt-1.5">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onMouseEnter={() => setHoveredNodeId(catNodeId)}
                        onMouseLeave={() => setHoveredNodeId(null)}
                        onClick={() => {
                          toggleCategory(cat);
                          setActiveNodeId(catNodeId);
                        }}
                        className={`px-3.5 py-2.5 rounded-lg border text-[11px] font-bold transition-all flex items-center space-x-2 shadow-xs ${
                          activeNodeId === catNodeId
                            ? 'bg-purple-50 border-purple-300 text-purple-700'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-355'
                        }`}
                      >
                        <span className={activeNodeId === catNodeId ? 'text-purple-600' : 'text-slate-400'}>
                          {getCategoryIcon(cat)}
                        </span>
                        <span>{getCategoryDisplay(cat)}</span>
                        <ChevronRight className={`w-3.5 h-3.5 transform transition-transform duration-200 ${isExpanded ? 'rotate-90 text-purple-500' : 'text-slate-400'}`} />
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                          {taskNodes.filter(t => t.category === cat).length}
                        </span>
                      </motion.button>
                    </div>

                    {/* SVG Connector to sub-nodos */}
                    {isExpanded && catTasks.length > 0 && (
                      <div className="hidden md:block w-4 h-full relative pointer-events-none self-stretch">
                        <svg className="absolute inset-0 w-full h-full text-slate-200" viewBox="0 0 16 100" preserveAspectRatio="none">
                          <path d={`M0,20 H10 V${20 + (catTasks.length - 1) * 35} H16`} fill="none" stroke="currentColor" strokeWidth="1.2" />
                          {catTasks.slice(1).map((_, i) => (
                            <path key={i} d={`M10,${20 + i * 35} H16`} fill="none" stroke="currentColor" strokeWidth="1.2" />
                          ))}
                        </svg>
                      </div>
                    )}

                    {/* Tasks Columns */}
                    <div className="flex-1 flex flex-col space-y-2 pt-1">
                      <AnimatePresence>
                        {isExpanded && (
                          catTasks.length === 0 ? (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="text-[10px] text-slate-400 italic py-1 px-2"
                            >
                              Sin tareas en esta área.
                            </motion.div>
                          ) : (
                            catTasks.map((task) => {
                              const isTaskActive = activeNodeId === task.id;
                              const isCompleted = task.status === 'COMPLETADO';

                              return (
                                <motion.div
                                  key={task.id}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={{ opacity: 0, x: -10 }}
                                  transition={{ duration: 0.15 }}
                                  onMouseEnter={() => setHoveredNodeId(task.id)}
                                  onMouseLeave={() => setHoveredNodeId(null)}
                                  onClick={() => setActiveNodeId(task.id)}
                                  className={`w-full max-w-sm p-2.5 rounded-lg border text-[10.5px] text-left transition-all duration-155 flex items-center justify-between gap-2.5 cursor-pointer shadow-xs ${
                                    isTaskActive
                                      ? 'bg-cyan-50/50 border-cyan-300 text-cyan-800 font-semibold ring-2 ring-cyan-100'
                                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-350'
                                  } ${isCompleted ? 'opacity-65' : ''}`}
                                >
                                  {/* Task Label & Icon */}
                                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                                    <span className="shrink-0">
                                      {isCompleted ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 fill-indigo-50" />
                                      ) : (
                                        <Circle className="w-3.5 h-3.5 text-slate-355" />
                                      )}
                                    </span>
                                    <span className={
                                      isTextExpanded 
                                        ? `whitespace-normal break-words leading-relaxed ${isCompleted ? 'line-through text-slate-400' : ''}` 
                                        : `truncate ${isCompleted ? 'line-through text-slate-400' : ''}`
                                    }>
                                      {task.label}
                                    </span>
                                  </div>

                                  {/* Quick Owner Badge */}
                                  <span className="shrink-0 text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500">
                                    {task.owner}
                                  </span>
                                </motion.div>
                              );
                            })
                          )
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </div>

        {/* Dynamic Node Details Inspector - Asymmetric Right Side Panel */}
        <div className="w-full lg:w-60 border-t lg:border-t-0 lg:border-l border-slate-150 pt-5 lg:pt-0 lg:pl-5 flex flex-col justify-between shrink-0 bg-white/45 lg:bg-transparent rounded-lg p-3 lg:p-0">
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
              Inspector de Relaciones
            </h4>
            
            {activeNodeDetails ? (
              <motion.div
                key={activeNodeDetails.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-3"
              >
                {/* Node category type tag */}
                <div className="flex items-center space-x-1.5">
                  <span className={`text-[8.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    activeNodeDetails.type === 'root' 
                      ? 'bg-indigo-50 border border-indigo-100 text-indigo-600'
                      : activeNodeDetails.type === 'category'
                      ? 'bg-purple-50 border border-purple-100 text-purple-600'
                      : 'bg-cyan-50 border border-cyan-100 text-cyan-600'
                  }`}>
                    {activeNodeDetails.type === 'category' ? 'categoría' : activeNodeDetails.type}
                  </span>

                  {activeNodeDetails.status && (
                    <span className={`text-[8.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      activeNodeDetails.status === 'COMPLETADO' 
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {activeNodeDetails.status === 'COMPLETADO' ? 'Completado' : 'Pendiente'}
                    </span>
                  )}
                </div>

                {/* Node Label (Title) */}
                <p className="text-xs font-bold text-slate-800 leading-snug whitespace-normal break-words">
                  {translateDynamicText(activeNodeDetails.label)}
                </p>

                <p className="text-[10.5px] text-slate-500 leading-relaxed pt-1.5 border-t border-slate-100">
                  {activeNodeDetails.type === 'category' ? `Área operativa enfocada en tareas de ${activeNodeDetails.label.toLowerCase()} corporativas.` : translateDynamicText(activeNodeDetails.details || '')}
                </p>

                {/* Sub-metadatos específicos de tareas */}
                {activeNodeDetails.type === 'task' && (
                  <div className="bg-slate-50/80 rounded-xl p-3 space-y-2 border border-slate-150 text-[10px] font-sans">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Responsable:</span>
                      <span className="font-bold text-slate-700">{activeNodeDetails.owner}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Plazo Estimado:</span>
                      <span className="font-bold text-slate-750">{activeNodeDetails.due}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Fiabilidad IA:</span>
                      <span className="font-bold text-slate-750">{Math.round((activeNodeDetails.confidence || 0) * 100)}%</span>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="h-full flex items-center justify-center py-10 text-center text-[10px] text-slate-400">
                Selecciona un nodo del grafo para examinar su relación, plazos y responsables inferidos.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Standard Inline Map */}
      {!isMaximized && mindMapContent}

      {/* Fullscreen Overlay Modal */}
      <AnimatePresence>
        {isMaximized && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full h-full flex items-center justify-center"
            >
              {mindMapContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
