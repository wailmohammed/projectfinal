import React, { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Shield, TrendingDown, AlertTriangle, Download, Activity, Target, RefreshCw, CheckCircle } from 'lucide-react';
import { calculateRiskMetrics, generateStressTests, getRiskLevel, formatCurrency, formatPercent, formatRatio } from '../utils/riskAnalysis';
import dbAPI from '../services/dbAPI';

const RiskAnalysisView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [syncing, setSyncing] = useState(false);

    // Calculate risk metrics
    const riskMetrics = useMemo(() => {
        return calculateRiskMetrics(activePortfolio);
    }, [activePortfolio]);

    // Generate stress tests
    const stressTests = useMemo(() => {
        return generateStressTests(activePortfolio);
    }, [activePortfolio]);

    const riskLevel = getRiskLevel(riskMetrics.portfolioBeta);

    const handleSaveSnapshot = async () => {
        try {
            setSyncing(true);
            await dbAPI.risk.createSnapshot({
                beta: riskMetrics.portfolioBeta,
                sharpe_ratio: riskMetrics.sharpeRatio,
                sortino_ratio: riskMetrics.sortinoRatio,
                max_drawdown: riskMetrics.maxDrawdown,
                volatility: riskMetrics.volatility,
                var_95: riskMetrics.valueAtRisk,
                cvar_95: riskMetrics.conditionalVaR
            });
            alert('Risk snapshot saved successfully!');
        } catch (error) {
            console.error('Failed to save snapshot:', error);
            alert('Failed to save snapshot');
        } finally {
            setSyncing(false);
        }
    };

    const handleExport = () => {
        const headers = ['Metric,Value'];
        const rows = [
            `Beta,${riskMetrics.portfolioBeta}`,
            `Sharpe Ratio,${riskMetrics.sharpeRatio}`,
            `Sortino Ratio,${riskMetrics.sortinoRatio}`,
            `Max Drawdown,${riskMetrics.maxDrawdown}`,
            `Volatility,${riskMetrics.volatility}`,
            `VaR (95%),${riskMetrics.valueAtRisk}`,
            `CVaR (95%),${riskMetrics.conditionalVaR}`
        ];
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `risk_analysis_report_${new Date().toISOString().split('T')[0]}.csv`);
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
                        <Shield className="w-8 h-8 text-brand-500" />
                        Risk Analysis
                    </h1>
                    <p className="text-slate-400 mt-1">Comprehensive portfolio risk assessment and stress testing</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleSaveSnapshot}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20 disabled:opacity-50"
                    >
                        {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        Save Snapshot
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export Report
                    </button>
                </div>
            </div>

            {/* Risk Level Banner */}
            <div className={`bg-slate-900 border border-slate-800 rounded-xl p-6`}>
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm text-slate-400 mb-1">Overall Risk Level</h3>
                        <div className={`text-3xl font-bold ${riskLevel.color}`}>{riskLevel.level}</div>
                        <p className="text-sm text-slate-400 mt-1">{riskLevel.description}</p>
                    </div>
                    <div className="text-right">
                        <div className="text-sm text-slate-400 mb-1">Portfolio Beta</div>
                        <div className="text-4xl font-bold text-slate-900 dark:text-white">{formatRatio(riskMetrics.portfolioBeta)}</div>
                    </div>
                </div>
            </div>

            {/* Risk Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-brand-500/10 rounded-lg">
                            <Activity className="w-5 h-5 text-brand-400" />
                        </div>
                        <div className="text-sm text-slate-400">Sharpe Ratio</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatRatio(riskMetrics.sharpeRatio)}</div>
                    <div className="text-xs text-slate-500 mt-1">
                        {riskMetrics.sharpeRatio > 1 ? 'Good' : riskMetrics.sharpeRatio > 0 ? 'Fair' : 'Poor'} risk-adjusted return
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <Target className="w-5 h-5 text-purple-400" />
                        </div>
                        <div className="text-sm text-slate-400">Sortino Ratio</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatRatio(riskMetrics.sortinoRatio)}</div>
                    <div className="text-xs text-slate-500 mt-1">Downside risk-adjusted</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-500/10 rounded-lg">
                            <TrendingDown className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="text-sm text-slate-400">Max Drawdown</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatPercent(-riskMetrics.maxDrawdown)}</div>
                    <div className="text-xs text-slate-500 mt-1">Estimated peak-to-trough</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-500/10 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-red-400" />
                        </div>
                        <div className="text-sm text-slate-400">Volatility</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatPercent(riskMetrics.volatility * 100)}</div>
                    <div className="text-xs text-slate-500 mt-1">Annualized standard deviation</div>
                </div>
            </div>

            {/* Value at Risk */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Value at Risk (VaR)</h3>
                    <div className="space-y-4">
                        <div>
                            <div className="text-sm text-slate-400 mb-1">95% Confidence (1-day)</div>
                            <div className="text-2xl font-bold text-red-400">{formatCurrency(riskMetrics.valueAtRisk)}</div>
                            <p className="text-xs text-slate-500 mt-1">
                                Maximum expected loss on 95% of days
                            </p>
                        </div>
                        <div>
                            <div className="text-sm text-slate-400 mb-1">Conditional VaR (CVaR)</div>
                            <div className="text-2xl font-bold text-red-500">{formatCurrency(riskMetrics.conditionalVaR)}</div>
                            <p className="text-xs text-slate-500 mt-1">
                                Average loss when VaR is exceeded
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Risk Metrics Explained</h3>
                    <div className="space-y-3 text-sm text-slate-300">
                        <div>
                            <strong className="text-slate-900 dark:text-white">Beta:</strong> Measures portfolio sensitivity to market movements.
                            Beta of 1.0 = moves with market, {'>'}1.0 = more volatile, {'<'}1.0 = less volatile.
                        </div>
                        <div>
                            <strong className="text-slate-900 dark:text-white">Sharpe Ratio:</strong> Risk-adjusted return. Higher is better.
                            {'>'}1.0 is good, {'>'}2.0 is excellent.
                        </div>
                        <div>
                            <strong className="text-slate-900 dark:text-white">VaR:</strong> Maximum expected loss at 95% confidence.
                            On 95% of days, losses should not exceed this amount.
                        </div>
                    </div>
                </div>
            </div>

            {/* Stress Testing */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Stress Test Scenarios</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {stressTests.map((scenario) => (
                        <div
                            key={scenario.name}
                            className="bg-slate-950 border border-slate-800 rounded-lg p-5"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h4 className="font-bold text-slate-900 dark:text-white">{scenario.name}</h4>
                                    <p className="text-xs text-slate-400 mt-1">{scenario.description}</p>
                                </div>
                                <div className="text-right">
                                    <div className="text-lg font-bold text-red-400">
                                        {formatPercent(scenario.marketDrop)}
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Estimated Loss</span>
                                    <span className="font-semibold text-red-400">
                                        {formatCurrency(scenario.estimatedLoss)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Portfolio Value</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(scenario.estimatedValue)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Recovery Time</span>
                                    <span className="font-semibold text-slate-300">
                                        {scenario.recoveryTime}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Managing Portfolio Risk</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-brand-400 font-bold mb-2">📊 Diversification</div>
                        <p>
                            Spread investments across different asset classes, sectors, and geographies to reduce
                            unsystematic risk. Don't put all eggs in one basket.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">⚖️ Rebalancing</div>
                        <p>
                            Periodically rebalance to maintain target allocations. This forces you to sell high
                            and buy low, managing risk drift over time.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">🛡️ Hedging</div>
                        <p>
                            Consider defensive positions or bonds to cushion against market downturns. Lower-beta
                            assets can provide stability during volatility.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RiskAnalysisView;
