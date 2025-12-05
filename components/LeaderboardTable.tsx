import React from 'react';
import { LeaderboardEntry } from '../types';
import { Trophy, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatPercent, formatCurrency } from '../utils/socialComparison';

interface LeaderboardTableProps {
    entries: LeaderboardEntry[];
    highlightUser?: boolean;
}

const LeaderboardTable: React.FC<LeaderboardTableProps> = ({ entries, highlightUser = true }) => {
    const getRankColor = (rank: number) => {
        if (rank === 1) return 'text-yellow-400';
        if (rank === 2) return 'text-slate-300';
        if (rank === 3) return 'text-amber-600';
        return 'text-slate-400';
    };

    const getRankIcon = (rank: number) => {
        if (rank <= 3) {
            return <Trophy className={`w-5 h-5 ${getRankColor(rank)}`} />;
        }
        return null;
    };

    const getChangeIcon = (change: number) => {
        if (change > 0) return <TrendingUp className="w-4 h-4 text-emerald-400" />;
        if (change < 0) return <TrendingDown className="w-4 h-4 text-red-400" />;
        return <Minus className="w-4 h-4 text-slate-500" />;
    };

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-slate-950 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase">
                <div className="col-span-1">Rank</div>
                <div className="col-span-4">Investor</div>
                <div className="col-span-3 text-right">Return</div>
                <div className="col-span-3 text-right">Portfolio Value</div>
                <div className="col-span-1 text-center">Change</div>
            </div>

            {/* Entries */}
            <div className="divide-y divide-slate-800">
                {entries.map((entry) => (
                    <div
                        key={entry.userId}
                        className={`grid grid-cols-12 gap-4 px-6 py-4 hover:bg-slate-800/50 transition-colors ${entry.isYou && highlightUser ? 'bg-brand-500/10 border-l-4 border-brand-500' : ''
                            }`}
                    >
                        {/* Rank */}
                        <div className="col-span-1 flex items-center gap-2">
                            {getRankIcon(entry.rank)}
                            <span className={`font-bold ${getRankColor(entry.rank)}`}>
                                {entry.rank}
                            </span>
                        </div>

                        {/* Username */}
                        <div className="col-span-4 flex items-center gap-3">
                            {entry.avatarUrl ? (
                                <img
                                    src={entry.avatarUrl}
                                    alt={entry.username}
                                    className="w-8 h-8 rounded-full"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                                    {entry.username.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <span className={`font-medium ${entry.isYou ? 'text-brand-400' : 'text-white'}`}>
                                {entry.username}
                                {entry.isYou && (
                                    <span className="ml-2 px-2 py-0.5 bg-brand-500/20 border border-brand-500/30 rounded text-xs text-brand-400">
                                        You
                                    </span>
                                )}
                            </span>
                        </div>

                        {/* Return */}
                        <div className="col-span-3 flex items-center justify-end">
                            <span
                                className={`font-bold text-lg ${entry.return >= 0 ? 'text-emerald-400' : 'text-red-400'
                                    }`}
                            >
                                {formatPercent(entry.return)}
                            </span>
                        </div>

                        {/* Portfolio Value */}
                        <div className="col-span-3 flex items-center justify-end">
                            <span className="text-slate-300 font-medium">
                                {formatCurrency(entry.portfolioValue)}
                            </span>
                        </div>

                        {/* Change */}
                        <div className="col-span-1 flex items-center justify-center">
                            <div className="flex items-center gap-1">
                                {getChangeIcon(entry.change)}
                                {entry.change !== 0 && (
                                    <span className={`text-xs font-medium ${entry.change > 0 ? 'text-emerald-400' : 'text-red-400'
                                        }`}>
                                        {Math.abs(entry.change)}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LeaderboardTable;
