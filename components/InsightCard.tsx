import React from 'react';
import { AIInsight } from '../types';
import { Lightbulb, AlertTriangle, TrendingUp, Sparkles, X, ArrowRight } from 'lucide-react';

interface InsightCardProps {
    insight: AIInsight;
    onDismiss?: (id: string) => void;
    onAction?: (insight: AIInsight) => void;
}

const InsightCard: React.FC<InsightCardProps> = ({ insight, onDismiss, onAction }) => {
    const getTypeConfig = () => {
        switch (insight.type) {
            case 'recommendation':
                return {
                    icon: Lightbulb,
                    bg: 'bg-blue-500/10',
                    border: 'border-blue-500/30',
                    text: 'text-blue-400',
                    label: 'Recommendation',
                };
            case 'warning':
                return {
                    icon: AlertTriangle,
                    bg: 'bg-amber-500/10',
                    border: 'border-amber-500/30',
                    text: 'text-amber-400',
                    label: 'Warning',
                };
            case 'opportunity':
                return {
                    icon: Sparkles,
                    bg: 'bg-emerald-500/10',
                    border: 'border-emerald-500/30',
                    text: 'text-emerald-400',
                    label: 'Opportunity',
                };
            case 'trend':
                return {
                    icon: TrendingUp,
                    bg: 'bg-purple-500/10',
                    border: 'border-purple-500/30',
                    text: 'text-purple-400',
                    label: 'Trend',
                };
        }
    };

    const getPriorityColor = () => {
        switch (insight.priority) {
            case 'high': return 'border-red-500/30';
            case 'medium': return 'border-amber-500/30';
            case 'low': return 'border-slate-500/30';
        }
    };

    const config = getTypeConfig();
    const TypeIcon = config.icon;

    return (
        <div className={`bg-slate-900 border ${config.border} ${getPriorityColor()} rounded-xl p-5 hover:shadow-lg transition-all relative`}>
            {/* Dismiss Button */}
            {onDismiss && (
                <button
                    onClick={() => onDismiss(insight.id)}
                    className="absolute top-3 right-3 p-1 hover:bg-slate-800 rounded transition-colors"
                >
                    <X className="w-4 h-4 text-slate-400 hover:text-white" />
                </button>
            )}

            {/* Header */}
            <div className="flex items-start gap-3 mb-3">
                <div className={`${config.bg} ${config.border} border p-2 rounded-lg`}>
                    <TypeIcon className={`w-5 h-5 ${config.text}`} />
                </div>
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold uppercase ${config.text}`}>
                            {config.label}
                        </span>
                        {insight.priority === 'high' && (
                            <span className="px-2 py-0.5 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400 font-semibold">
                                High Priority
                            </span>
                        )}
                    </div>
                    <h3 className="text-lg font-bold text-white">{insight.title}</h3>
                </div>
            </div>

            {/* Description */}
            <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                {insight.description}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>Confidence: {(insight.confidence * 100).toFixed(0)}%</span>
                    <span>{new Date(insight.createdAt).toLocaleDateString()}</span>
                </div>

                {insight.actionable && insight.action && onAction && (
                    <button
                        onClick={() => onAction(insight)}
                        className={`flex items-center gap-2 px-4 py-2 ${config.bg} ${config.border} border ${config.text} rounded-lg font-medium text-sm hover:bg-opacity-20 transition-colors`}
                    >
                        {insight.action}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
};

export default InsightCard;
