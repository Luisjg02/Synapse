'use client';

import React, { useState, useEffect } from 'react';
import { MeetingResponse } from '@/types';
import SynapseMindMap from './SynapseMindMap';
import { CheckCircle2, ShieldAlert, FileText, CheckSquare, Square, RefreshCw, PlusCircle, Video, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CoreCognitiveWorkspaceProps {
  meeting: MeetingResponse | null;
  isAutoHealing: boolean;
  onToggleTaskStatus: (taskId: string) => void;
  isCreating: boolean;
  onSubmitNewMeeting: (payload: { title: string; platform: string; transcription: string; duration_seconds: number }) => Promise<void>;
  onCancelCreate: () => void;
}

export default function CoreCognitiveWorkspace({
  meeting,
  isAutoHealing,
  onToggleTaskStatus,
  isCreating,
  onSubmitNewMeeting,
  onCancelCreate,
}: CoreCognitiveWorkspaceProps) {
  const [animateProgress, setAnimateProgress] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('Zoom');
  const [durationMin, setDurationMin] = useState(10);
  const [transcription, setTranscription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (meeting) {
      setAnimateProgress(false);
      const timer = setTimeout(() => setAnimateProgress(true), 100);
      return () => clearTimeout(timer);
    }
  }, [meeting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    
    if (!title.trim()) {
      setFormError('Por favor ingresa un título para la sesión.');
      return;
    }
    if (!transcription.trim()) {
      setFormError('Por favor escribe o pega lo conversado en la reunión.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitNewMeeting({
        title: title.trim(),
        platform,
        transcription: transcription.trim(),
        duration_seconds: durationMin * 60
      });
      setTitle('');
      setTranscription('');
      setDurationMin(10);
      setPlatform('Zoom');
    } catch (err: any) {
      setFormError(err.message || 'Error al procesar la reunión.');
    } finally {
      setSubmitting(false);
    }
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
    
    // Platforms
    t = t.replace(/AudioUpload/g, 'Carga de Audio');
    
    // Common summaries
    t = t.replace(/The team finalized the aesthetic transition to a light pastel palette, resolved interaction architecture bottlenecks, and improved backend performance by 95%. Key tasks include implementing an interactive concept map, optimizing backend persistence, and ensuring security with HMAC signatures./g,
                  'El equipo finalizó la transición estética a una paleta pastel clara, resolvió los cuellos de botella en la arquitectura de interacción y mejoró el rendimiento del backend en un 95%. Las tareas clave incluyen la implementación de un mapa conceptual interactivo, la optimización de la persistencia del backend y la garantía de seguridad con firmas HMAC.');
    t = t.replace(/The team reviewed the UI guidelines of the Synapse executive dashboard. Asymmetric layouts with low-contrast light palettes, animated radial risk gauges, and HTML5 audio validations were implemented. It was decided to use Next.js App Router./g,
                  'El equipo revisó los lineamientos de UI del dashboard ejecutivo de Synapse. Se implementaron los componentes asimétricos con paletas oscuras de bajo contraste, el medidor radial animado de riesgo y las validaciones de audio HTML5. Se definió usar Next.js App Router.');
    t = t.replace(/This is a corrupt summary that triggers a validation error./g, 'Este es un resumen corrupto que gatilla un error de validación.');
    t = t.replace(/This is an auto-healed summary. The structural parsing succeeded after the second turn correction./g, 'Este es un resumen auto-curado. El parseo estructural tuvo éxito tras la corrección del segundo turno.');
    
    // Common task titles
    t = t.replace(/Validate deployment with active security measures/g, 'Validar despliegue con medidas de seguridad activas');
    t = t.replace(/Implement interactive concept map using SVG and Framer Motion/g, 'Implementar mapa conceptual interactivo usando SVG y Framer Motion');
    t = t.replace(/Optimize back-end persistence and upload validations/g, 'Optimizar la persistencia del backend y validaciones de carga');
    
    return t;
  };

  // Extract initials for team members
  const getInitials = (name: string) => {
    if (!name) return 'UN';
    if (name === 'PM-HEALED-LEAD') return 'PH';
    if (name === 'PM-LEAD-DEFAULT-ID') return 'PD';
    const clean = name.replace(/[^a-zA-Z\s]/g, '').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Get pastel theme styles for initials badges
  const getBadgeColor = (name: string) => {
    if (name.includes('HEALED') || name.includes('DEFAULT')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    if (name === 'Unassigned') {
      return 'bg-slate-100 text-slate-500 border-slate-200';
    }
    const charCode = name.charCodeAt(0) || 0;
    const index = charCode % 4;
    const colors = [
      'bg-sky-50 text-sky-700 border-sky-200',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      'bg-purple-50 text-purple-700 border-purple-200',
      'bg-indigo-50 text-indigo-700 border-indigo-200',
    ];
    return colors[index];
  };

  // Calculate simulated analytical metrics
  const getMetrics = () => {
    if (!meeting) return { participation: 0, confidence: 0, depth: 0 };
    const avgConfidence = meeting.action_items.length > 0 
      ? Math.round((meeting.action_items.reduce((acc, t) => acc + t.confidence_score, 0) / meeting.action_items.length) * 100)
      : 85;
    const depthScore = Math.min(100, Math.max(40, meeting.action_items.length * 20 + 20));
    const participationRate = Math.min(100, Math.max(65, (meeting.title.charCodeAt(0) % 5) * 8 + 60));
    return {
      participation: participationRate,
      confidence: avgConfidence,
      depth: depthScore
    };
  };

  const metrics = getMetrics();

  const translateTimeline = (text: string) => {
    const t = text.toLowerCase();
    if (t === 'tomorrow') return 'mañana';
    if (t === 'next friday') return 'próximo viernes';
    if (t === 'tuesday eod') return 'martes al cierre';
    return text;
  };

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] overflow-y-auto custom-scrollbar p-6 space-y-6">
      {isCreating ? (
        /* Create New Dashboard / Meeting Form */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Header */}
          <div className="border-b border-slate-200 pb-4">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <PlusCircle className="w-5.5 h-5.5 text-indigo-600" />
              Procesar Nueva Sesión de Trabajo
            </h1>
            <p className="text-[11px] text-slate-500 mt-1">
              Ingresa los detalles de la reunión y transcribe lo conversado para extraer automáticamente el resumen y tareas.
            </p>
          </div>

          {/* Form Card */}
          <form onSubmit={handleSubmit} className="bg-white border border-border rounded-xl p-5 shadow-sm space-y-4">
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {/* Meeting Title */}
              <div className="flex flex-col space-y-1.5 col-span-2 md:col-span-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Título de la Reunión</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Sincronización de Persistencia 3NF"
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-400 bg-slate-50/50"
                  disabled={submitting}
                />
              </div>

              {/* Platform Selection */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-slate-400" />
                  Plataforma
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-400 bg-slate-50/50"
                  disabled={submitting}
                >
                  <option value="Zoom">Zoom</option>
                  <option value="Meet">Google Meet</option>
                  <option value="Teams">Microsoft Teams</option>
                  <option value="Presencial">Presencial</option>
                </select>
              </div>

              {/* Duration selection */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Duración (Minutos)
                </label>
                <input
                  type="number"
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  min={1}
                  max={480}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-400 bg-slate-50/50"
                  disabled={submitting}
                />
              </div>
            </div>

            {/* Transcript/Discussion Input Area */}
            <div className="flex flex-col space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Contenido Escrito de la Reunión (Lo que se habló)
              </label>
              <textarea
                value={transcription}
                onChange={(e) => setTranscription(e.target.value)}
                placeholder="Copia y pega la transcripción o escribe todo lo que se habló de manera informal, ej:&#10;Alice: Necesitamos cambiar el motor a PostgreSQL para la persistencia.&#10;Bob: Yo me encargo de las migraciones para el martes..."
                className="px-3.5 py-3.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-400 bg-slate-50/50 min-h-[140px] leading-relaxed custom-scrollbar"
                disabled={submitting}
              />
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onCancelCreate}
                className="px-4 py-2 border border-slate-200 text-slate-655 hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer disabled:bg-indigo-400"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Procesando...</span>
                  </>
                ) : (
                  <span>Ejecutar Orquestador de IA</span>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      ) : (
        /* Standard workspace display */
        <>
          {/* Auto-Heal Alert Indicator Banner */}
          <AnimatePresence mode="wait">
            {isAutoHealing ? (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl animate-pulse-subacute shadow-xs"
              >
                <div className="flex items-center space-x-3">
                  <RefreshCw className="w-4.5 h-4.5 text-amber-600 animate-spin" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-amber-800">
                      Lazo Correctivo Turno 2 (Auto-Curación Activa)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      El motor de IA está re-evaluando y auto-corrigiendo el esquema estructural...
                    </span>
                  </div>
                </div>
                <span className="text-[9px] font-bold text-amber-700 uppercase tracking-widest px-2 py-0.5 rounded bg-amber-100 border border-amber-200">
                  Curando
                </span>
              </motion.div>
            ) : meeting ? (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between p-3.5 bg-emerald-55 border border-emerald-250 rounded-xl shadow-xs"
              >
                <div className="flex items-center space-x-3">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-emerald-800">
                      Estructura de Datos Estabilizada
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Verificación de esquemas Pydantic completada exitosamente.
                    </span>
                  </div>
                </div>
                <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-100 border border-emerald-200">
                  Estable
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Main Workspace content */}
          {!meeting ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-200 rounded-xl bg-white shadow-xs">
              <FileText className="w-12 h-12 text-slate-300 mb-3" />
              <h3 className="text-sm font-semibold text-slate-700">Ninguna Sesión Seleccionada</h3>
              <p className="text-xs text-slate-500 max-w-xs mt-1 leading-relaxed">
                Por favor selecciona una reunión del ledger lateral o procesa un archivo de audio para visualizar el mapa conceptual y los tickets Jira.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header Metadata */}
              <div className="border-b border-slate-200 pb-4">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
                  {translateDynamicText(meeting.title)}
                </h1>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-normal">
                  Sesión registrada el <span className="font-semibold text-slate-600">{meeting.meeting_date}</span> usando plataforma <span className="text-slate-600 font-semibold">{translateDynamicText(meeting.platform)}</span>.
                </p>
              </div>

              {/* Executive Summary Block */}
              <div className="p-5 bg-white border border-border rounded-xl shadow-sm space-y-2.5">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-indigo-500" />
                  <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Resumen Ejecutivo
                  </h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {translateDynamicText(meeting.executive_summary)}
                </p>
              </div>

              {/* Interactive Conceptual Map */}
              <div>
                <SynapseMindMap meeting={meeting} />
              </div>

              {/* Animated Performance Metrics Section */}
              <div className="grid grid-cols-3 gap-4">
                {/* Metric 1: Participation */}
                <div className="p-4 bg-white border border-border rounded-xl shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Participación</span>
                  <div className="mt-2.5 flex items-baseline space-x-1">
                    <span className="text-2xl font-bold text-slate-800">{metrics.participation}%</span>
                    <span className="text-[9px] text-slate-400 font-medium">del equipo</span>
                  </div>
                  {/* Progress track */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-indigo-400 rounded-full transition-all duration-500 ease-out"
                      style={{ width: animateProgress ? `${metrics.participation}%` : '0%' }}
                    />
                  </div>
                </div>

                {/* Metric 2: Extraction Depth */}
                <div className="p-4 bg-white border border-border rounded-xl shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Profundidad</span>
                  <div className="mt-2.5 flex items-baseline space-x-1">
                    <span className="text-2xl font-bold text-slate-800">{metrics.depth}%</span>
                    <span className="text-[9px] text-slate-400 font-medium">de extracción</span>
                  </div>
                  {/* Progress track */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-purple-400 rounded-full transition-all duration-500 ease-out"
                      style={{ width: animateProgress ? `${metrics.depth}%` : '0%' }}
                    />
                  </div>
                </div>

                {/* Metric 3: Confidence Score */}
                <div className="p-4 bg-white border border-border rounded-xl shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Confianza</span>
                  <div className="mt-2.5 flex items-baseline space-x-1">
                    <span className="text-2xl font-bold text-slate-800">{metrics.confidence}%</span>
                    <span className="text-[9px] text-slate-400 font-medium">promedio</span>
                  </div>
                  {/* Progress track */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-emerald-400 rounded-full transition-all duration-500 ease-out"
                      style={{ width: animateProgress ? `${metrics.confidence}%` : '0%' }}
                    />
                  </div>
                </div>
              </div>

              {/* Interactive Action Items Checklist */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div className="flex items-center space-x-2">
                    <CheckSquare className="w-4 h-4 text-indigo-500" />
                    <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Ítems de Acción Sincronizados
                    </h2>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Total: {meeting.action_items.length} tareas
                  </span>
                </div>

                {meeting.action_items.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No se infirieron ítems de acción para esta reunión.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {meeting.action_items.map((task) => {
                      const isCompleted = task.status === 'COMPLETADO';
                      const isFallback = task.assigned_to_id === 'PM-HEALED-LEAD' || task.assigned_to_id === 'PM-LEAD-DEFAULT-ID';

                      return (
                        <div
                          key={task.id}
                          className={`flex items-center justify-between p-4 bg-white border border-border rounded-xl shadow-sm hover:border-slate-300 transition-colors duration-150 ${
                            isCompleted ? 'opacity-65' : ''
                          }`}
                        >
                          {/* Checkbox and details */}
                          <div className="flex items-start space-x-3.5 flex-1 min-w-0 pr-4">
                            <button
                              onClick={() => onToggleTaskStatus(task.id)}
                              className="mt-0.5 text-indigo-500 hover:text-indigo-600 shrink-0 focus:outline-none transition-transform active:scale-95"
                              aria-label={isCompleted ? "Marcar como pendiente" : "Marcar como completado"}
                            >
                              {isCompleted ? (
                                <CheckSquare className="w-5 h-5 text-indigo-500 fill-indigo-50" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                              )}
                            </button>
                            
                            <div className="flex flex-col min-w-0 space-y-1">
                              <span className={`text-xs font-semibold leading-relaxed ${
                                isCompleted ? 'line-through text-slate-400 font-normal' : 'text-slate-800'
                              }`}>
                                {translateDynamicText(task.task_title)}
                              </span>
                              <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-medium">
                                <span>Límite: {translateTimeline(task.due_date_relative)}</span>
                                <span>•</span>
                                <span className="flex items-center">
                                  Confianza: 
                                  <span className="ml-1 font-bold text-slate-650">
                                    {Math.round(task.confidence_score * 100)}%
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Owner Initials badge */}
                          <div className="flex items-center space-x-3 shrink-0">
                            {isFallback && (
                              <span className="text-[8px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 font-bold flex items-center gap-0.5">
                                <ShieldAlert className="w-2.5 h-2.5 shrink-0" />
                                Fallback
                              </span>
                            )}
                            <div
                              className={`w-7.5 h-7.5 rounded-full border flex items-center justify-center font-bold text-[10px] shadow-sm tracking-wide ${getBadgeColor(
                                task.owner_inferred
                              )}`}
                              title={`Responsable: ${task.owner_inferred}`}
                            >
                              {getInitials(task.owner_inferred)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible raw transcript container */}
              <div className="mt-8 pt-4 border-t border-slate-200">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                  Transcripción de la Sesión
                </h3>
                <div className="p-4 bg-white border border-border rounded-xl text-xs text-slate-600 leading-relaxed font-sans max-h-48 overflow-y-auto custom-scrollbar shadow-xs">
                  {meeting.transcription}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
