'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface RadialRiskMetricGaugeProps {
  riskLevel: number; // 1 to 10
}

export default function RadialRiskMetricGauge({ riskLevel }: RadialRiskMetricGaugeProps) {
  // Ensure risk level is bounded between 1 and 10
  const normalizedRisk = Math.max(1, Math.min(10, riskLevel));
  
  // Circle geometry
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  
  // Calculate dash offset based on risk level (1 to 10)
  const percentage = normalizedRisk / 10;
  const strokeDashoffset = circumference - (percentage * circumference);

  // Get color based on risk level category (as specified in system design directive)
  const getRiskColor = (risk: number) => {
    if (risk <= 4) return '#10B981'; // Emerald
    if (risk <= 7) return '#F59E0B'; // Amber
    return '#EF4444'; // Crimson
  };

  const getRiskLabel = (risk: number) => {
    if (risk <= 4) return 'Bajo';
    if (risk <= 7) return 'Medio';
    return 'Crítico';
  };

  const currentColor = getRiskColor(normalizedRisk);

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl border border-border shadow-sm">
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
        Nivel de Riesgo Ejecutivo
      </h3>
      <div className="relative w-36 h-36 flex items-center justify-center">
        {/* Background Circle */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="stroke-slate-100 fill-none"
            strokeWidth={strokeWidth}
          />
          {/* Animated Foreground Circle */}
          <motion.circle
            cx="60"
            cy="60"
            r={radius}
            className="fill-none"
            stroke={currentColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{
              duration: 0.65, // Exactly 650ms
              ease: [0.4, 0, 0.2, 1],
            }}
          />
        </svg>
        {/* Core Value Label */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <motion.span 
            className="text-3xl font-bold tracking-tight"
            style={{ color: currentColor }}
            animate={{ scale: [0.95, 1] }}
            transition={{ duration: 0.2 }}
          >
            {normalizedRisk}
          </motion.span>
          <span className="text-[10px] text-slate-500 font-semibold uppercase mt-0.5">
            {getRiskLabel(normalizedRisk)}
          </span>
        </div>
      </div>
      <div className="flex justify-between w-full mt-4 text-[10px] text-slate-400 font-medium border-t border-slate-100 pt-3">
        <span>Escala: 1-10</span>
        <span style={{ color: currentColor }}>
          Rango: {getRiskColor(normalizedRisk) === '#10B981' ? 'Aceptable' : getRiskColor(normalizedRisk) === '#F59E0B' ? 'Advertencia' : 'Alto Impacto'}
        </span>
      </div>
    </div>
  );
}
