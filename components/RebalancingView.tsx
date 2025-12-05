import React, { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Scale, Download, Settings, AlertTriangle, CheckCircle, Info, RefreshCw } from 'lucide-react';
import { createRebalancePlan, formatCurrency, formatPercent } from '../utils/rebalancing';
import dbAPI from '../services/dbAPI';
import { RebalanceSettings } from '../types';
import RebalanceActionCard from './RebalanceActionCard';

const RebalancingView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [threshold, setThreshold] = useState(5);
    const [minTradeSize, setMinTradeSize] = useState(100);
    const [filter, setFilter] = useState<'all' | 'buy' | 'sell' | 'hold'>('all');

    const [syncing, setSyncing] = useState(false);

    // Create rebalancing plan
    const plan = useMemo(() => {
        const settings: RebalanceSettings = {
            threshold,
            minTradeSize,
            taxAware: false,
            allowPartialShares: true,
        };
        return createRebalancePlan(activePortfolio, settings);
    }, [activePortfolio, threshold, minTradeSize]);

    // Filter actions
    const filteredActions = useMemo(() => {
        if (filter === 'all') return plan.actions;
        return plan.actions.filter(action => action.action === filter);
    }, [plan.actions, filter]);

    // Count actions by type
    const actionCounts = useMemo(() => {
        return {
            buy: plan.actions.filter(a => a.action === 'buy').length,
            sell: plan.actions.filter(a => a.action === 'sell').length,
            hold: plan.actions.filter(a => a.action === 'hold').length,
        };
    }, [plan.actions]);

    const handleSavePlan = async () => {
        try {
            setSyncing(true);
            await dbAPI.rebalance.createPlan({
                drift_threshold: threshold,
                notes: `Rebalance plan generated with threshold ${threshold}%`
            });
            // showToast('Rebalancing plan saved!');
            alert('Rebalancing plan saved successfully!');
        } catch (error) {
            console.error('Failed to save plan:', error);
            alert('Failed to save plan');
        } finally {
            setSyncing(false);
        }
    };

    const handleExport = () => {
        const headers = ['Symbol,Action,Shares,Price,Value,Reason'];
        const rows = filteredActions.map(a =>
            `${a.symbol},${a.action},${a.shares},${a.price},${a.value},${a.reason}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `rebalancing_plan_${new Date().toISOString().split('T')[0]}.csv`);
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
                        <Scale className="w-8 h-8 text-brand-500" />
                        Portfolio Rebalancing
                    </h1>
                    <p className="text-slate-400 mt-1">Maintain your target asset allocation automatically</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleSavePlan}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20 disabled:opacity-50"
                    >
                        {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        Save Plan
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export Plan
                    </button>
                </div>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-blue-400 mb-1">How Rebalancing Works</h3>
                        <p className="text-xs text-blue-300">
                            Rebalancing brings your portfolio back to your target allocation by buying underweight positions
                            and selling overweight ones. This helps maintain your desired risk level and can improve long-term returns.
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-500/10 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="text-sm text-slate-400">Total Drift</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{plan.totalDeviation.toFixed(2)}%</div>
                    <div className="text-xs text-slate-500 mt-1">
                        {plan.totalDeviation > threshold * 2 ? 'High drift - rebalance recommended' : 'Within acceptable range'}
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-500/10 rounded-lg">
                            <CheckCircle className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="text-sm text-slate-400">Actions Needed</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">
                        {actionCounts.buy + actionCounts.sell}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        {actionCounts.buy} buys, {actionCounts.sell} sells
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-brand-500/10 rounded-lg">
                            <Scale className="w-5 h-5 text-brand-400" />
                        </div>
                        <div className="text-sm text-slate-400">Estimated Cost</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(plan.estimatedCost)}</div>
                    <div className="text-xs text-slate-500 mt-1">Total transaction value</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <Settings className="w-5 h-5 text-purple-400" />
                        </div>
                        <div className="text-sm text-slate-400">Threshold</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{threshold}%</div>
                    <div className="text-xs text-slate-500 mt-1">Drift tolerance</div>
                </div>
            </div>

            {/* Settings */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-brand-400" />
                    Rebalancing Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            Drift Threshold (%)
                        </label>
                        <input
                            type="number"
                            value={threshold}
                            onChange={(e) => setThreshold(Number(e.target.value))}
                            min="1"
                            max="20"
                            step="1"
                            className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                            Rebalance when allocation drifts more than this percentage
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            Minimum Trade Size ($)
                        </label>
                        <input
                            type="number"
                            value={minTradeSize}
                            onChange={(e) => setMinTradeSize(Number(e.target.value))}
                            min="0"
                            step="50"
                            className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                            Ignore trades smaller than this amount to reduce transaction costs
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter */}
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Rebalancing Actions</h3>
                <div className="flex gap-2">
                    {[
                        { id: 'all', label: 'All', count: plan.actions.length },
                        { id: 'buy', label: 'Buy', count: actionCounts.buy },
                        { id: 'sell', label: 'Sell', count: actionCounts.sell },
                        { id: 'hold', label: 'Hold', count: actionCounts.hold },
                    ].map((f) => (
                        <button
                            key={f.id}
                            onClick={() => setFilter(f.id as any)}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${filter === f.id
                                ? 'bg-brand-600 text-slate-900 dark:text-white shadow-lg shadow-brand-600/20'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                }`}
                        >
                            {f.label} ({f.count})
                        </button>
                    ))}
                </div>
            </div>

            {/* Actions Grid */}
            {filteredActions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredActions.map((action) => (
                        <RebalanceActionCard key={action.symbol} action={action} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <Scale className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Actions Needed</h3>
                    <p className="text-slate-400 mb-6">
                        Your portfolio is well-balanced. No {filter !== 'all' ? filter : ''} actions required.
                    </p>
                </div>
            )}

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Rebalancing Best Practices</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-brand-400 font-bold mb-2">📅 Rebalance Regularly</div>
                        <p>
                            Review your portfolio quarterly or semi-annually. Frequent rebalancing can increase transaction
                            costs, while infrequent rebalancing allows drift to grow.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">💰 Consider Tax Impact</div>
                        <p>
                            Selling positions in taxable accounts triggers capital gains taxes. Consider rebalancing in
                            tax-advantaged accounts first, or use new contributions to rebalance.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">🎯 Set Thresholds</div>
                        <p>
                            Use percentage thresholds (e.g., 5%) rather than calendar-based rebalancing. This ensures you
                            only act when drift is significant enough to matter.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RebalancingView;
