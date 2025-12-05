import React, { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Target, Download, Info, TrendingUp, Shield, RefreshCw, CheckCircle } from 'lucide-react';
import { optimizePortfolio, formatPercent, formatWeight, getObjectiveLabel } from '../utils/portfolioOptimizer';
import { OptimizationObjective } from '../types';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceDot } from 'recharts';
import dbAPI from '../services/dbAPI';

const OptimizerView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [objective, setObjective] = useState<OptimizationObjective>('max-sharpe');
    const [syncing, setSyncing] = useState(false);

    // Optimize portfolio
    const optimization = useMemo(() => {
        return optimizePortfolio(activePortfolio, objective);
    }, [activePortfolio, objective]);

    // Prepare chart data
    const chartData = useMemo(() => {
        return optimization.efficientFrontier.map(point => ({
            risk: point.expectedRisk * 100,
            return: point.expectedReturn * 100,
            sharpe: point.sharpeRatio,
        }));
    }, [optimization]);

    const handleSaveOptimization = async () => {
        try {
            setSyncing(true);
            await dbAPI.optimization.create({
                objective: objective,
                constraints: {
                    max_weight: 0.2, // Example constraint
                    min_weight: 0.0
                }
            });
            alert('Optimization results saved!');
        } catch (error) {
            console.error('Failed to save optimization:', error);
            alert('Failed to save optimization');
        } finally {
            setSyncing(false);
        }
    };

    const handleExport = () => {
        const headers = ['Symbol,CurrentWeight,OptimalWeight,Change,ExpectedReturn,Risk'];
        const rows = optimization.optimalWeights.map(w =>
            `${w.symbol},${formatPercent(w.currentWeight)},${formatPercent(w.optimalWeight)},${formatPercent(w.change)},${formatPercent(w.expectedReturn)},${formatPercent(w.risk)}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `optimization_results_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Target className="w-8 h-8 text-teal-500" />
                        Portfolio Optimizer
                    </h1>
                    <p className="text-slate-400 mt-1">Optimize your allocation using Modern Portfolio Theory</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleSaveOptimization}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors shadow-lg shadow-teal-600/20 disabled:opacity-50"
                    >
                        {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        Save Results
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export Results
                    </button>
                </div>
            </div>

            {/* Info Banner */}
            <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-teal-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-teal-400 mb-1">Modern Portfolio Theory</h3>
                        <p className="text-xs text-teal-300">
                            This optimizer uses Modern Portfolio Theory to find the optimal asset allocation based on your chosen
                            objective. The efficient frontier shows all possible portfolios that maximize return for a given level of risk.
                        </p>
                    </div>
                </div>
            </div>

            {/* Objective Selection */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Optimization Objective</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        { id: 'max-sharpe', label: 'Maximize Sharpe Ratio', desc: 'Best risk-adjusted return' },
                        { id: 'max-return', label: 'Maximize Return', desc: 'Highest expected return' },
                        { id: 'min-risk', label: 'Minimize Risk', desc: 'Lowest volatility' },
                    ].map((obj) => (
                        <button
                            key={obj.id}
                            onClick={() => setObjective(obj.id as OptimizationObjective)}
                            className={`p-4 rounded-lg border-2 transition-all text-left ${objective === obj.id
                                ? 'border-teal-500 bg-teal-500/10'
                                : 'border-slate-700 bg-slate-950 hover:border-slate-600'
                                }`}
                        >
                            <div className="font-bold text-slate-900 dark:text-white mb-1">{obj.label}</div>
                            <div className="text-xs text-slate-400">{obj.desc}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Results Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <TrendingUp className="w-5 h-5 text-emerald-400" />
                        <div className="text-sm text-slate-400">Return Improvement</div>
                    </div>
                    <div className={`text-3xl font-bold ${(optimization.improvement.returnIncrease as number) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {(optimization.improvement.returnIncrease as number) >= 0 ? '+' : ''}{(optimization.improvement.returnIncrease as number).toFixed(2)}%
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Shield className="w-5 h-5 text-blue-400" />
                        <div className="text-sm text-slate-400">Risk Reduction</div>
                    </div>
                    <div className={`text-3xl font-bold ${(optimization.improvement.riskReduction as number) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {(optimization.improvement.riskReduction as number) >= 0 ? '-' : '+'}{Math.abs(optimization.improvement.riskReduction as number).toFixed(2)}%
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Target className="w-5 h-5 text-purple-400" />
                        <div className="text-sm text-slate-400">Sharpe Improvement</div>
                    </div>
                    <div className={`text-3xl font-bold ${(optimization.improvement.sharpeIncrease as number) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {(optimization.improvement.sharpeIncrease as number) >= 0 ? '+' : ''}{(optimization.improvement.sharpeIncrease as number).toFixed(2)}
                    </div>
                </div>
            </div>

            {/* Efficient Frontier Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Efficient Frontier</h3>
                <ResponsiveContainer width="100%" height={400}>
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            type="number"
                            dataKey="risk"
                            name="Risk"
                            unit="%"
                            stroke="#94a3b8"
                            label={{ value: 'Risk (Volatility %)', position: 'insideBottom', offset: -10, fill: '#94a3b8' }}
                        />
                        <YAxis
                            type="number"
                            dataKey="return"
                            name="Return"
                            unit="%"
                            stroke="#94a3b8"
                            label={{ value: 'Expected Return %', angle: -90, position: 'insideLeft', fill: '#94a3b8' }}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            labelStyle={{ color: '#f1f5f9' }}
                        />
                        <Legend />
                        <Scatter
                            name="Efficient Frontier"
                            data={chartData}
                            fill="#14b8a6"
                            line={{ stroke: '#14b8a6', strokeWidth: 2 }}
                        />
                        <ReferenceDot
                            x={optimization.currentAllocation.expectedRisk * 100}
                            y={optimization.currentAllocation.expectedReturn * 100}
                            r={8}
                            fill="#ef4444"
                            stroke="#fff"
                            strokeWidth={2}
                            label={{ value: 'Current', position: 'top', fill: '#ef4444' }}
                        />
                        <ReferenceDot
                            x={optimization.optimizedAllocation.expectedRisk * 100}
                            y={optimization.optimizedAllocation.expectedReturn * 100}
                            r={8}
                            fill="#10b981"
                            stroke="#fff"
                            strokeWidth={2}
                            label={{ value: 'Optimized', position: 'top', fill: '#10b981' }}
                        />
                    </ScatterChart>
                </ResponsiveContainer>
            </div>

            {/* Allocation Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Current Allocation */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Current Allocation</h3>
                    <div className="space-y-3 mb-4">
                        {Object.entries(optimization.currentAllocation.allocations)
                            .sort((a, b) => (b[1] as number) - (a[1] as number))
                            .map(([symbol, weight]) => (
                                <div key={symbol}>
                                    <div className="flex items-center justify-between text-sm mb-1">
                                        <span className="text-slate-300">{symbol}</span>
                                        <span className="font-semibold text-slate-900 dark:text-white">{formatWeight(weight as number)}</span>
                                    </div>
                                    <div className="w-full bg-slate-950 rounded-full h-2">
                                        <div
                                            className="bg-red-500 h-2 rounded-full transition-all"
                                            style={{ width: `${(weight as number) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm pt-4 border-t border-slate-800">
                        <div>
                            <div className="text-slate-400 mb-1">Expected Return</div>
                            <div className="font-bold text-slate-900 dark:text-white">{formatPercent(optimization.currentAllocation.expectedReturn)}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 mb-1">Expected Risk</div>
                            <div className="font-bold text-slate-900 dark:text-white">{formatPercent(optimization.currentAllocation.expectedRisk)}</div>
                        </div>
                        <div className="col-span-2">
                            <div className="text-slate-400 mb-1">Sharpe Ratio</div>
                            <div className="font-bold text-slate-900 dark:text-white">{optimization.currentAllocation.sharpeRatio.toFixed(2)}</div>
                        </div>
                    </div>
                </div>

                {/* Optimized Allocation */}
                <div className="bg-slate-900 border border-teal-500/50 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        Optimized Allocation
                        <span className="px-2 py-1 bg-teal-500/20 border border-teal-500/30 rounded text-xs text-teal-400">
                            {getObjectiveLabel(objective)}
                        </span>
                    </h3>
                    <div className="space-y-3 mb-4">
                        {Object.entries(optimization.optimizedAllocation.allocations)
                            .sort((a, b) => (b[1] as number) - (a[1] as number))
                            .map(([symbol, weight]) => (
                                <div key={symbol}>
                                    <div className="flex items-center justify-between text-sm mb-1">
                                        <span className="text-slate-300">{symbol}</span>
                                        <span className="font-semibold text-slate-900 dark:text-white">{formatWeight(weight as number)}</span>
                                    </div>
                                    <div className="w-full bg-slate-950 rounded-full h-2">
                                        <div
                                            className="bg-emerald-500 h-2 rounded-full transition-all"
                                            style={{ width: `${(weight as number) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm pt-4 border-t border-slate-800">
                        <div>
                            <div className="text-slate-400 mb-1">Expected Return</div>
                            <div className="font-bold text-emerald-400">{formatPercent(optimization.optimizedAllocation.expectedReturn)}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 mb-1">Expected Risk</div>
                            <div className="font-bold text-blue-400">{formatPercent(optimization.optimizedAllocation.expectedRisk)}</div>
                        </div>
                        <div className="col-span-2">
                            <div className="text-slate-400 mb-1">Sharpe Ratio</div>
                            <div className="font-bold text-purple-400">{optimization.optimizedAllocation.sharpeRatio.toFixed(2)}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Understanding Portfolio Optimization</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-teal-400 font-bold mb-2">📈 Efficient Frontier</div>
                        <p>
                            The efficient frontier represents the set of optimal portfolios that offer the highest expected return
                            for a given level of risk. Portfolios below the frontier are sub-optimal.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">📊 Sharpe Ratio</div>
                        <p>
                            The Sharpe ratio measures risk-adjusted return. Higher is better. A ratio above 1 is good, above 2 is
                            excellent. It helps compare portfolios with different risk levels.
                        </p>
                    </div>
                    <div>
                        <div className="text-blue-400 font-bold mb-2">⚖️ Risk vs Return</div>
                        <p>
                            Higher returns typically come with higher risk. The optimizer helps you find the best balance based on
                            your objective: maximize return, minimize risk, or optimize risk-adjusted return.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OptimizerView;
