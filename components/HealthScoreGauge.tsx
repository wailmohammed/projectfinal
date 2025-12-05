import React from 'react';
import { PortfolioHealthScore } from '../types';
import { getHealthScoreColor, getHealthScoreLabel } from '../utils/aiInsights';

interface HealthScoreGaugeProps {
    healthScore: PortfolioHealthScore;
}

const HealthScoreGauge: React.FC<HealthScoreGaugeProps> = ({ healthScore }) => {
    const { overall } = healthScore;
    const color = getHealthScoreColor(overall);
    const label = getHealthScoreLabel(overall);

    // Calculate gauge rotation (0-180 degrees)
    const rotation = (overall / 100) * 180;

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-6 text-center">Portfolio Health Score</h3>

            {/* Gauge Visualization */}
            <div className="relative w-64 h-32 mx-auto mb-6">
                {/* Background Arc */}
                <svg className="w-full h-full" viewBox="0 0 200 100">
                    {/* Background segments */}
                    <path
                        d="M 10 90 A 90 90 0 0 1 190 90"
                        fill="none"
                        stroke="#1e293b"
                        strokeWidth="20"
                        strokeLinecap="round"
                    />

                    {/* Colored segments */}
                    <path
                        d="M 10 90 A 90 90 0 0 1 55 25"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="20"
                        strokeLinecap="round"
                        opacity="0.3"
                    />
                    <path
                        d="M 55 25 A 90 90 0 0 1 100 10"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="20"
                        strokeLinecap="round"
                        opacity="0.3"
                    />
                    <path
                        d="M 100 10 A 90 90 0 0 1 145 25"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="20"
                        strokeLinecap="round"
                        opacity="0.3"
                    />
                    <path
                        d="M 145 25 A 90 90 0 0 1 190 90"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="20"
                        strokeLinecap="round"
                        opacity="0.3"
                    />

                    {/* Needle */}
                    <g transform={`rotate(${rotation - 90} 100 90)`}>
                        <line
                            x1="100"
                            y1="90"
                            x2="100"
                            y2="20"
                            stroke="white"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                        <circle cx="100" cy="90" r="6" fill="white" />
                    </g>
                </svg>

                {/* Score Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
                    <div className={`text-5xl font-bold ${color}`}>{overall}</div>
                    <div className={`text-sm font-semibold ${color}`}>{label}</div>
                </div>
            </div>

            {/* Score Breakdown */}
            <div className="space-y-3">
                {[
                    { label: 'Diversification', score: healthScore.diversification },
                    { label: 'Risk Management', score: healthScore.riskManagement },
                    { label: 'Tax Efficiency', score: healthScore.taxEfficiency },
                    { label: 'Cost Efficiency', score: healthScore.costEfficiency },
                ].map((item) => (
                    <div key={item.label}>
                        <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-slate-400">{item.label}</span>
                            <span className={`font-semibold ${getHealthScoreColor(item.score)}`}>
                                {item.score}/100
                            </span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-2">
                            <div
                                className={`h-2 rounded-full transition-all ${item.score >= 80
                                        ? 'bg-emerald-500'
                                        : item.score >= 60
                                            ? 'bg-blue-500'
                                            : item.score >= 40
                                                ? 'bg-amber-500'
                                                : 'bg-red-500'
                                    }`}
                                style={{ width: `${item.score}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Last Updated */}
            <div className="text-xs text-slate-500 text-center mt-4">
                Last updated: {new Date(healthScore.lastUpdated).toLocaleString()}
            </div>
        </div>
    );
};

export default HealthScoreGauge;
