'use client';

import React from 'react';
import { MeetingResponse } from '@/types';
import { Video, Calendar, Clock, AlertTriangle, Plus } from 'lucide-react';

interface SessionHistoryLedgerProps {
  meetings: MeetingResponse[];
  selectedMeetingId: string | null;
  onSelectMeeting: (meeting: MeetingResponse) => void;
  onAddNewMeeting: () => void;
  isCreating: boolean;
}

export default function SessionHistoryLedger({
  meetings,
  selectedMeetingId,
  onSelectMeeting,
  onAddNewMeeting,
  isCreating,
}: SessionHistoryLedgerProps) {
  const getPlatformIcon = (platform: string) => {
    return <Video className="w-3.5 h-3.5 text-slate-400" />;
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    return `${minutes} min`;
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
    return t;
  };

  return (
    <div className="flex flex-col h-full border-r border-slate-200 bg-[#F8FAFC]">
      {/* Header */}
      <div className="p-5 border-b border-slate-200/80 bg-white">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Sesiones Recientes
            </h2>
            <p className="text-[10px] text-slate-400 mt-1 leading-normal">
              Historial estructurado de transcripciones
            </p>
          </div>
          <button
            onClick={onAddNewMeeting}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all shadow-xs active:scale-95 cursor-pointer ${
              isCreating
                ? 'bg-indigo-50 border-indigo-250 text-indigo-700 font-bold'
                : 'bg-white border-slate-200 hover:border-slate-350 text-slate-700'
            }`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Nueva Sesión</span>
          </button>
        </div>
      </div>

      {/* Feed Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {meetings.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            No hay reuniones registradas.
          </div>
        ) : (
          meetings.map((meeting) => {
            const isActive = meeting.id === selectedMeetingId;
            const hasAutoHeal = meeting.action_items.some(
              (item) => item.audit_log?.fallback_triggered || item.owner_inferred === 'PM-HEALED-LEAD'
            );

            // Translate title and platform
            const displayTitle = translateDynamicText(meeting.title);
            const displayPlatform = translateDynamicText(meeting.platform);

            return (
              <button
                key={meeting.id}
                onClick={() => onSelectMeeting(meeting)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex flex-col space-y-2.5 ${
                  isActive
                    ? 'bg-white border-slate-300 border-l-2 border-l-cyan-400 shadow-sm'
                    : 'bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-355 hover:shadow-xs'
                }`}
              >
                {/* Title & Platform tag */}
                <div className="flex justify-between items-start gap-2">
                  <h3 className={`text-xs font-semibold leading-relaxed line-clamp-2 ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>
                    {displayTitle}
                  </h3>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100/80 border border-slate-200 text-slate-600 font-medium flex items-center gap-1 shrink-0">
                    {getPlatformIcon(displayPlatform)}
                    {displayPlatform}
                  </span>
                </div>

                {/* Date and duration */}
                <div className="flex items-center space-x-3 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-300" />
                    {meeting.meeting_date.split(' ')[0]}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-slate-300" />
                    {formatDuration(meeting.duration_seconds)}
                  </span>
                </div>

                {/* Audit Tags / Risk Level Badge */}
                <div className="flex justify-between items-center pt-2 border-t border-slate-100 mt-1">
                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        meeting.risk_level <= 4
                          ? 'bg-[#10B981]'
                          : meeting.risk_level <= 7
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#EF4444]'
                      }`}
                    />
                    <span className="text-[10px] text-slate-500 font-medium">
                      Riesgo: {meeting.risk_level}
                    </span>
                  </div>

                  {hasAutoHeal && (
                    <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-medium flex items-center gap-0.5 animate-pulse-subacute">
                      <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                      Auto-Curado
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
