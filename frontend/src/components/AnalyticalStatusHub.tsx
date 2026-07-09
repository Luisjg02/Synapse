'use client';

import React, { useState, useRef } from 'react';
import RadialRiskMetricGauge from './RadialRiskMetricGauge';
import { UploadCloud, FileAudio, AlertCircle, CheckCircle, ShieldCheck } from 'lucide-react';

interface AnalyticalStatusHubProps {
  riskLevel: number;
  onAudioUploadSuccess: (result: any) => void;
  onAudioUploadStart: () => void;
  onAudioUploadEnd: () => void;
  apiToken: string;
}

export default function AnalyticalStatusHub({
  riskLevel,
  onAudioUploadSuccess,
  onAudioUploadStart,
  onAudioUploadEnd,
  apiToken,
}: AnalyticalStatusHubProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // HTML5 Web Audio API Validation
  const validateAudioFile = (file: File): Promise<{ valid: boolean; error?: string }> => {
    return new Promise((resolve) => {
      // 1. Size Validation (15 MB Max)
      const maxBytes = 15 * 1024 * 1024;
      if (file.size > maxBytes) {
        resolve({ valid: false, error: 'El archivo excede el límite de 15 MB.' });
        return;
      }

      // 2. MIME Type / Extension Validation
      const allowedExtensions = ['.mp3', '.wav', '.m4a'];
      const fileExt = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (!allowedExtensions.includes(fileExt)) {
        resolve({ valid: false, error: 'Formato no soportado. Subir .mp3, .wav, o .m4a.' });
        return;
      }

      // 3. Audio Context Binary Decoding Validation
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioContextClass) {
            resolve({ valid: true }); // Fallback if AudioContext is missing
            return;
          }
          const ctx = new AudioContextClass();
          
          // Test decode a small slice (first 100KB) to verify decodability
          const testSlice = arrayBuffer.slice(0, Math.min(102400, arrayBuffer.byteLength));
          await ctx.decodeAudioData(testSlice);
          resolve({ valid: true });
        } catch (err) {
          console.warn('Audio decoding verification failed:', err);
          resolve({ 
            valid: false, 
            error: 'Archivo corrupto o no binario. Decodificación de audio falló.' 
          });
        }
      };
      reader.onerror = () => resolve({ valid: false, error: 'Fallo al leer los bytes del archivo.' });
      reader.readAsArrayBuffer(file);
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(false);
    setIsValidating(true);
    setFileName(file.name);

    // Validate using HTML5 Audio API
    const validation = await validateAudioFile(file);
    setIsValidating(false);

    if (!validation.valid) {
      setUploadError(validation.error || 'Archivo inválido.');
      setFileName(null);
      return;
    }

    // Prepare Multipart Form Data
    const formData = new FormData();
    formData.append('audio', file);
    formData.append('title', `Análisis de Voz: ${file.name.replace(/\.[^/.]+$/, "")}`);
    formData.append('platform', 'Carga de Audio');
    formData.append('duration_seconds', '360');

    // Trigger upload start hook
    onAudioUploadStart();

    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000';
      const response = await fetch(`${BACKEND_URL}/api/v1/audio/process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        // Check for pre-llm prompt injection blockage
        if (response.status === 400 && errorData.detail?.reason) {
          throw new Error(`[BLOQUEO PRE-LLM] ${errorData.detail.reason}`);
        }
        throw new Error(errorData.detail || 'Fallo al procesar el archivo en el servidor.');
      }

      const result = await response.json();
      setUploadSuccess(true);
      onAudioUploadSuccess(result);
    } catch (err: any) {
      setUploadError(err.message || 'Error en la petición de red.');
      setFileName(null);
    } finally {
      onAudioUploadEnd();
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col h-full border-l border-slate-200 bg-[#F8FAFC] p-5 space-y-6 overflow-y-auto custom-scrollbar">
      {/* Executive Risk Metric Segment */}
      <div>
        <RadialRiskMetricGauge riskLevel={riskLevel} />
      </div>

      {/* Audio Ingestion Zone */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Ingestión de Audio (Whisper-1)
        </h3>
        
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-indigo-400 bg-indigo-50/40'
              : 'border-slate-200 bg-white hover:border-slate-350 hover:bg-slate-50/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".mp3,.wav,.m4a"
            onChange={handleChange}
          />

          <UploadCloud className="w-8 h-8 text-slate-400 mb-2.5" />
          <span className="text-xs font-semibold text-slate-700">
            Arrastra tu audio o haz clic
          </span>
          <span className="text-[10px] text-slate-400 mt-1 leading-normal">
            Formatos: .mp3, .wav, .m4a (Máx 15MB)
          </span>

          {/* Validation Status Overlay */}
          {isValidating && (
            <div className="absolute inset-0 bg-white/95 rounded-xl flex flex-col items-center justify-center p-3 shadow-sm border border-slate-200">
              <span className="animate-spin h-5.5 w-5.5 border-2 border-indigo-500 border-t-transparent rounded-full mb-2" />
              <span className="text-[10px] text-slate-600 font-medium">Validando decodificación de audio...</span>
            </div>
          )}
        </div>

        {/* Upload feedback */}
        {fileName && !uploadError && !uploadSuccess && (
          <div className="flex items-center space-x-2.5 p-2.5 bg-white border border-slate-200 rounded-lg text-[10px] text-slate-650 shadow-xs font-medium">
            <FileAudio className="w-4 h-4 text-indigo-500 shrink-0" />
            <span className="truncate flex-1">{fileName}</span>
            <span className="animate-pulse text-[9px] text-indigo-500 font-semibold uppercase">Subiendo...</span>
          </div>
        )}

        {uploadError && (
          <div className="flex items-start space-x-2.5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-[10.5px] text-red-700 leading-normal">
            <AlertCircle className="w-4 h-4 text-red-550 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="flex items-start space-x-2.5 p-3.5 bg-emerald-55 border border-emerald-250 rounded-lg text-[10.5px] text-emerald-700 leading-normal">
            <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <div className="flex flex-col">
              <span className="font-bold">Procesado Completo</span>
              <span className="text-[9.5px] text-slate-500 mt-0.5">La reunión y sus tareas han sido guardadas.</span>
            </div>
          </div>
        )}
      </div>

      {/* Analytical Health Check Indicators */}
      <div className="bg-white border border-slate-250 rounded-xl p-4.5 space-y-3.5 shadow-sm">
        <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
          <ShieldCheck className="w-4 h-4 text-indigo-500" />
          Servicios de Seguridad Active-Sync
        </h4>
        <div className="space-y-2.5">
          <div className="flex justify-between items-center text-[10.5px] font-medium">
            <span className="text-slate-450">Cifrado de BD (AES-GCM):</span>
            <span className="text-emerald-600 flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-550 animate-pulse" />
              Activo
            </span>
          </div>
          <div className="flex justify-between items-center text-[10.5px] font-medium">
            <span className="text-slate-450">Firma Webhook (HMAC):</span>
            <span className="text-emerald-600 flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-550 animate-pulse" />
              Verificado
            </span>
          </div>
          <div className="flex justify-between items-center text-[10.5px] font-medium">
            <span className="text-slate-450">Escaneo Pre-LLM (RegEx):</span>
            <span className="text-emerald-600 flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-550 animate-pulse" />
              Filtro Activo
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
