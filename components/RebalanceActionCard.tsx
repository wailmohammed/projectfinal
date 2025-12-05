import React from 'react';
import { RebalanceAction } from '../types';
import { TrendingUp, TrendingDown, Minus, DollarSign, Target, AlertCircle } from 'lucide-react';
import { formatCurrency, formatPercent, getActionColor } from '../utils/rebalancing';

interface RebalanceActionCardProps {
    action: RebalanceAction;
}

const RebalanceActionCard: React.FC<RebalanceActionCardProps> = ({ action }) => {
    const colors = getActionColor(action.action);

    const getPriorityColor = () => {
        switch (action.priority) {
            case 'high': return { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400' };
            case 'medium': return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' };
            case 'low': return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400' };
        }
    };

    const priorityColors = getPriorityColor();
    const ActionIcon = action.action === 'buy' ? TrendingUp : action.action === 'sell' ? TrendingDown : Minus;

    return (
        <div className={`bg-slate-900 border ${colors.border} rounded-xl p-5 hover:shadow-lg transition-all`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div>
                    <h3 className="text-lg font-bold text-white">{action.symbol}</h3>
                    <p className="text-xs text-slate-400">{action.name}</p>
                </div>
                <div className="flex gap-2">
                    <div className={`${colors.bg} ${colors.border} border px-2 py-1 rounded`}>
                        <div className="flex items-center gap-1">
                            <ActionIcon className={`w-3 h-3 ${colors.text}`} />
                            <span className={`text-xs font-bold uppercase ${colors.text}`}>
                                {action.action}
                            </span>
                        </div>
                    </div>
                    <div className={`${priorityColors.bg} ${priorityColors.border} border px-2 py-1 rounded`}>
                        <span className={`text-xs font-bold uppercase ${priorityColors.text}`}>
                            {action.priority}
                        </span>
                    </div>
                </div>
            </div>

            {/* Allocation Bars */}
            <div className="space-y-3 mb-4">
                <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Current</span>
                        <span className="font-semibold text-white">{action.currentWeight.toFixed(2)}%</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2">
                        <div
                            className="bg-slate-600 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, action.currentWeight)}%` }}
                        />
                    </div>
                </div>
                <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Target</span>
                        <span className="font-semibold text-white">{action.targetWeight.toFixed(2)}%</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2">
                        <div
                            className="bg-brand-500 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, action.targetWeight)}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Deviation */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-500">Deviation</div>
                    <div className={`text-lg font-bold ${action.deviation > 0 ? 'text-red-400' : action.deviation < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {formatPercent(action.deviation)}
                    </div>
                </div>
            </div>

            {/* Action Details */}
            {action.action !== 'hold' && (
                <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-2">
                            <Target className="w-4 h-4" />
                            {action.action === 'buy' ? 'Buy' : 'Sell'} Shares
                        </span>
                        <span className="font-semibold text-white">{action.shares.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4" />
                            Estimated Cost
                        </span>
                        <span className="font-semibold text-white">{formatCurrency(action.estimatedCost)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                        <span>Current Value</span>
                        <span className="font-semibold text-white">{formatCurrency(action.currentValue)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                        <span>Target Value</span>
                        <span className="font-semibold text-white">{formatCurrency(action.targetValue)}</span>
                    </div>
                </div>
            )}

            {action.action === 'hold' && (
                <div className="text-center py-2">
                    <p className="text-sm text-slate-500">No action needed - within target range</p>
                </div>
            )}
        </div>
    );
};

export default RebalanceActionCard;
