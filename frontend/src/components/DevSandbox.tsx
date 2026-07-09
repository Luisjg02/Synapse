'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, ShieldAlert, KeyRound, RefreshCw, Send, X, Settings } from 'lucide-react';

interface DevSandboxProps {
  kmsHash: string;
  onRotateKey: () => Promise<void>;
  onTriggerWebhook: (type: 'standard' | 'healing' | 'injection') => Promise<void>;
  logs: Array<{ timestamp: string; component: string; message: string; status: 'INFO' | 'SUCCESS' | 'ERROR' | 'WARNING' }>;
  isProcessing: boolean;
}

export default function DevSandbox({
  kmsHash,
  onRotateKey,
  onTriggerWebhook,
  logs,
  isProcessing,
}: DevSandboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'simulation' | 'kms' | 'logs'>('simulation');

  // Rotate Key action handler
  const [rotating, setRotating] = useState(false);
  const handleRotateClick = async () => {
    setRotating(true);
    try {
      await onRotateKey();
    } finally {
      setRotating(false);
    }
  };

  return (
    <>
      {/* Floating Action Button (FAB) - Light themed */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 px-4.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-full text-xs font-bold text-slate-700 hover:text-slate-800 transition-all shadow-md select-none active:scale-95 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-indigo-500 animate-spin-slow" />
          <span>[ Open Dev Sandbox ]</span>
        </button>
      </div>

      {/* Slide-over Drawer Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-900 z-45"
            />

            {/* Bottom Drawer container - Light themed */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 h-[460px] bg-white border-t border-slate-200 z-50 flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-4.5 border-b border-slate-200 bg-slate-50/50">
                <div className="flex items-center space-x-2.5">
                  <Terminal className="w-4.5 h-4.5 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-850 uppercase tracking-widest">
                    Sandbox de Diagnóstico Synapse
                  </span>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-md bg-white border border-slate-200 text-slate-400 hover:text-slate-600 transition-colors shadow-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 flex overflow-hidden">
                {/* Side Navigation Tabs */}
                <div className="w-48 bg-slate-50/30 border-r border-slate-200 p-3 flex flex-col space-y-1">
                  <button
                    onClick={() => setActiveTab('simulation')}
                    className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'simulation'
                        ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold shadow-xs'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Simulador de Webhooks</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('kms')}
                    className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'kms'
                        ? 'bg-[#F3E8FF] border border-purple-100 text-purple-700 font-bold shadow-xs'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Cifrado y KMS</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('logs')}
                    className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'logs'
                        ? 'bg-slate-100 border border-slate-200 text-slate-700 font-bold shadow-xs'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Consola de Logs</span>
                  </button>
                </div>

                {/* Active Tab Panel Content */}
                <div className="flex-1 p-5 overflow-y-auto custom-scrollbar bg-slate-50/10">
                  {activeTab === 'simulation' && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">Lanzador de Webhooks</h4>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Envía payloads simulados al endpoint HMAC-SHA256 `/api/v1/webhooks/meeting-processed`.
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        {/* Option 1: Standard */}
                        <div className="p-4.5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between h-40 shadow-sm">
                          <div>
                            <span className="text-[11px] font-bold text-slate-800">Caso 1: Estándar</span>
                            <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                              Transcripción limpia que genera tareas e informe ejecutivo sin errores estructurales.
                            </p>
                          </div>
                          <button
                            disabled={isProcessing}
                            onClick={() => onTriggerWebhook('standard')}
                            className="w-full py-2 bg-indigo-50 hover:bg-indigo-100/80 disabled:bg-slate-50 text-[10px] font-bold text-indigo-700 border border-indigo-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Enviar Webhook</span>
                          </button>
                        </div>

                        {/* Option 2: Auto-Healing */}
                        <div className="p-4.5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between h-40 shadow-sm">
                          <div>
                            <span className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                              Caso 2: Auto-Curación
                            </span>
                            <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                              Provoca un error Pydantic de formato en primer turno y corrige automáticamente en el segundo turno.
                            </p>
                          </div>
                          <button
                            disabled={isProcessing}
                            onClick={() => onTriggerWebhook('healing')}
                            className="w-full py-2 bg-amber-50 hover:bg-amber-100/80 disabled:bg-slate-50 text-[10px] font-bold text-amber-700 border border-amber-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Disparar Auto-Heal</span>
                          </button>
                        </div>

                        {/* Option 3: Attack Injection */}
                        <div className="p-4.5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between h-40 shadow-sm">
                          <div>
                            <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                              Caso 3: Inyección de Prompt
                            </span>
                            <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                              Payload malicioso de inyección de prompt bloqueado inmediatamente por el escáner regex pre-LLM.
                            </p>
                          </div>
                          <button
                            disabled={isProcessing}
                            onClick={() => onTriggerWebhook('injection')}
                            className="w-full py-2 bg-rose-50 hover:bg-rose-100/80 disabled:bg-slate-50 text-[10px] font-bold text-rose-700 border border-rose-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ShieldAlert className="w-3 h-3" />
                            <span>Probar Ataque</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'kms' && (
                    <div className="space-y-5">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">Criptografía Zero-Trust (Envelope Encryption)</h4>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Las DEKs se cifran con la KEK maestra antes de persistirse en la base de datos 3NF.
                        </p>
                      </div>

                      <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500">Hash KMS de la Llave Activa (KEK):</span>
                          <span className="font-mono bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-[10px] text-purple-700 select-all font-semibold">
                            {kmsHash}
                          </span>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-slate-800">Rotación Criptográfica KMS</span>
                            <span className="text-[10px] text-slate-500 mt-0.5">
                              Genera una nueva KEK y re-cifra las llaves de datos de forma segura.
                            </span>
                          </div>
                          <button
                            disabled={rotating}
                            onClick={handleRotateClick}
                            className="px-4.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-250 text-[10px] font-bold text-slate-700 rounded-lg transition-colors flex items-center space-x-1.5 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
                            <span>Rotar Llaves KMS</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'logs' && (
                    <div className="space-y-3 flex flex-col h-full">
                      <div className="flex justify-between items-center shrink-0">
                        <h4 className="text-xs font-bold text-slate-800">Historial de Eventos del Pipeline</h4>
                        <span className="text-[9px] text-slate-400 font-mono">Consola En-Vivo</span>
                      </div>

                      <div className="flex-1 bg-slate-900 border border-slate-950 rounded-lg p-3.5 font-mono text-[10px] overflow-y-auto space-y-1.5 max-h-[220px] custom-scrollbar shadow-inner text-slate-350">
                        {logs.map((log, i) => {
                          let color = 'text-slate-300';
                          if (log.status === 'SUCCESS') color = 'text-emerald-400';
                          if (log.status === 'ERROR') color = 'text-rose-400';
                          if (log.status === 'WARNING') color = 'text-amber-400';

                          return (
                            <div key={i} className="flex space-x-2 items-start leading-relaxed border-b border-slate-800/40 pb-1">
                              <span className="text-slate-500 shrink-0 select-none">[{log.timestamp}]</span>
                              <span className="text-cyan-400 font-bold shrink-0">[{log.component}]</span>
                              <span className={`${color} flex-1`}>{log.message}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
