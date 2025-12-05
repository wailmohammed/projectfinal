import React from 'react';
import { Goal, GoalType } from '../types';
import { Target, TrendingUp, Calendar, DollarSign, Edit2, Trash2 } from 'lucide-react';

interface GoalCardProps {
    goal: Goal;
    onEdit?: (goal: Goal) => void;
    onDelete?: (id: string) => void;
}

const getGoalIcon = (type: GoalType) => {
    switch (type) {
        case 'retirement': return '🏖️';
        case 'house': return '🏠';
        case 'college': return '🎓';
        case 'emergency': return '🚨';
        case 'custom': return '🎯';
        default: return '🎯';
    }
};

const getGoalColor = (type: GoalType) => {
    switch (type) {
        case 'retirement': return { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', progress: 'bg-purple-500' };
        case 'house': return { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', progress: 'bg-blue-500' };
        case 'college': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', progress: 'bg-emerald-500' };
        case 'emergency': return { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', progress: 'bg-red-500' };
        case 'custom': return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', progress: 'bg-amber-500' };
        default: return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', progress: 'bg-slate-500' };
    }
};

const GoalCard: React.FC<GoalCardProps> = ({ goal, onEdit, onDelete }) => {
    const colors = getGoalColor(goal.type);
    const progress = (goal.currentAmount / goal.targetAmount) * 100;
    const remaining = goal.targetAmount - goal.currentAmount;

    // Calculate projected completion date
    const getProjectedDate = () => {
        if (!goal.monthlyContribution || goal.monthlyContribution <= 0) return null;
        const monthsRemaining = Math.ceil(remaining / goal.monthlyContribution);
        const projectedDate = new Date();
        projectedDate.setMonth(projectedDate.getMonth() + monthsRemaining);
        return projectedDate;
    };

    const projectedDate = getProjectedDate();
    const targetDate = goal.targetDate ? new Date(goal.targetDate) : null;

    return (
        <div className={`bg-slate-900 border ${colors.border} rounded-xl p-6 hover:shadow-lg transition-all hover:scale-[1.02]`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className={`text-4xl ${colors.bg} p-3 rounded-lg border ${colors.border}`}>
                        {getGoalIcon(goal.type)}
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white">{goal.name}</h3>
                        <p className={`text-xs ${colors.text} uppercase tracking-wider font-semibold`}>
                            {goal.type}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {onEdit && (
                        <button
                            onClick={() => onEdit(goal)}
                            className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
                        >
                            <Edit2 className="w-4 h-4" />
                        </button>
                    )}
                    {onDelete && (
                        <button
                            onClick={() => onDelete(goal.id)}
                            className="p-2 hover:bg-red-500/10 rounded-lg transition-colors text-slate-400 hover:text-red-400"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Progress */}
            <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-400">Progress</span>
                    <span className={`font-bold ${colors.text}`}>{progress.toFixed(1)}%</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full ${colors.progress} transition-all duration-500 rounded-full`}
                        style={{ width: `${Math.min(100, progress)}%` }}
                    />
                </div>
            </div>

            {/* Amounts */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Current</div>
                    <div className="text-lg font-bold text-white">
                        ${goal.currentAmount.toLocaleString()}
                    </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Target</div>
                    <div className="text-lg font-bold text-white">
                        ${goal.targetAmount.toLocaleString()}
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Remaining
                    </span>
                    <span className="font-semibold text-white">${remaining.toLocaleString()}</span>
                </div>

                {goal.monthlyContribution && goal.monthlyContribution > 0 && (
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" />
                            Monthly
                        </span>
                        <span className="font-semibold text-emerald-400">
                            ${goal.monthlyContribution.toLocaleString()}
                        </span>
                    </div>
                )}

                {targetDate && (
                    <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Target Date
                        </span>
                        <span className="font-semibold text-white">
                            {targetDate.toLocaleDateString()}
                        </span>
                    </div>
                )}

                {projectedDate && (
                    <div className={`flex items-center justify-between ${targetDate && projectedDate > targetDate ? 'text-red-400' : 'text-emerald-400'}`}>
                        <span className="flex items-center gap-2">
                            <Target className="w-4 h-4" />
                            Projected
                        </span>
                        <span className="font-semibold">
                            {projectedDate.toLocaleDateString()}
                        </span>
                    </div>
                )}
            </div>

            {/* Warning if behind schedule */}
            {targetDate && projectedDate && projectedDate > targetDate && (
                <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                    <p className="text-xs text-red-400">
                        ⚠️ Behind schedule. Increase monthly contribution to ${Math.ceil(remaining / ((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)))}/month to meet target date.
                    </p>
                </div>
            )}
        </div>
    );
};

export default GoalCard;
