import React from 'react';
import { PeerComparison } from '../types';
import { TrendingUp, TrendingDown, Users } from 'lucide-react';
import { formatPercent, formatCurrency, getPercentileColor, getPercentileLabel } from '../utils/socialComparison';

interface PeerComparisonCardProps {
    comparison: PeerComparison;
}

const PeerComparisonCard: React.FC<PeerComparisonCardProps> = ({ comparison }) => {
    const isAboveAverage = comparison.yourValue > comparison.peerAverage;
    const percentileColor = getPercentileColor(comparison.percentile);
    const percentileLabel = getPercentileLabel(comparison.percentile);

    const formatValue = (value: number) => {
        if (comparison.metric.includes('Value')) {
            return formatCurrency(value);
        } else if (comparison.metric.includes('Return') || comparison.metric.includes('Volatility')) {
            return formatPercent(value);
        }
        return value.toFixed(2);
    };

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:shadow-lg transition-all">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">{comparison.metric}</h3>
                <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span className="text-xs text-slate-400">{comparison.totalPeers} peers</span>
                </div>
            </div>

            {/* Your Value */}
            <div className="mb-6">
                <div className="text-sm text-slate-400 mb-1">Your {comparison.metric}</div>
                <div className={`text-3xl font-bold ${isAboveAverage ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {formatValue(comparison.yourValue)}
                </div>
            </div>

            {/* Comparison Bars */}
            <div className="space-y-4 mb-6">
                <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Peer Average</span>
                        <span className="font-semibold text-white">{formatValue(comparison.peerAverage)}</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2">
                        <div
                            className="bg-slate-600 h-2 rounded-full transition-all"
                            style={{ width: '100%' }}
                        />
                    </div>
                </div>
                <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>Your Position</span>
                        <span className={`font-semibold ${percentileColor}`}>{percentileLabel}</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2">
                        <div
                            className={`h-2 rounded-full transition-all ${comparison.percentile >= 75
                                    ? 'bg-emerald-500'
                                    : comparison.percentile >= 50
                                        ? 'bg-blue-500'
                                        : comparison.percentile >= 25
                                            ? 'bg-amber-500'
                                            : 'bg-red-500'
                                }`}
                            style={{ width: `${comparison.percentile}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-slate-400 text-xs mb-1">Your Rank</div>
                    <div className="font-bold text-white">
                        #{comparison.rank}
                        <span className="text-slate-500 text-xs ml-1">/ {comparison.totalPeers}</span>
                    </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-slate-400 text-xs mb-1">Better Than</div>
                    <div className={`font-bold ${percentileColor}`}>
                        {comparison.betterThan.toFixed(0)}%
                    </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-slate-400 text-xs mb-1">Peer Median</div>
                    <div className="font-bold text-white">{formatValue(comparison.peerMedian)}</div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-slate-400 text-xs mb-1">Percentile</div>
                    <div className={`font-bold ${percentileColor}`}>
                        {comparison.percentile.toFixed(0)}th
                    </div>
                </div>
            </div>

            {/* Performance Indicator */}
            <div className="mt-4 flex items-center gap-2">
                {isAboveAverage ? (
                    <>
                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs text-emerald-400 font-medium">Above peer average</span>
                    </>
                ) : (
                    <>
                        <TrendingDown className="w-4 h-4 text-amber-400" />
                        <span className="text-xs text-amber-400 font-medium">Below peer average</span>
                    </>
                )}
            </div>
        </div>
    );
};

export default PeerComparisonCard;
