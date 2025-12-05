import React, { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Brain, Download, RefreshCw, Info, Save } from 'lucide-react';
import { calculateHealthScore, generateInsights } from '../utils/aiInsights';
import InsightCard from './InsightCard';
import HealthScoreGauge from './HealthScoreGauge';
import { AIInsight } from '../types';
import dbAPI from '../services/dbAPI';

const AIInsightsView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set());
    const [filter, setFilter] = useState<'all' | 'recommendation' | 'warning' | 'opportunity' | 'trend'>('all');
    const [syncing, setSyncing] = useState(false);

    // Calculate health score
    const healthScore = useMemo(() => {
        return calculateHealthScore(activePortfolio);
    }, [activePortfolio]);

    // Generate insights
    const allInsights = useMemo(() => {
        return generateInsights(activePortfolio);
    }, [activePortfolio]);

    // Filter insights
    const insights = useMemo(() => {
        const filtered = allInsights.filter(insight => !dismissedInsights.has(insight.id));
        if (filter === 'all') return filtered;
        return filtered.filter(insight => insight.type === filter);
    }, [allInsights, dismissedInsights, filter]);

    const handleDismiss = (id: string) => {
        setDismissedInsights(prev => new Set([...prev, id]));
    };

    const handleAction = async (insight: AIInsight) => {
        // Save insight to DB when action is taken
        try {
            setSyncing(true);
            await dbAPI.aiInsights.create({
                type: insight.type,
                title: insight.title,
                description: insight.description,
                confidence: 0.9, // Mock confidence
                priority: insight.priority,
                actionable: true,
                action: insight.action,
                related_symbol: 'PORTFOLIO'
            });
            console.log('Insight saved to DB');
        } catch (error) {
            console.error('Failed to save insight:', error);
        } finally {
            setSyncing(false);
        }
        console.log('Action clicked:', insight.action);
    };

    const insightCounts = useMemo(() => {
        const active = allInsights.filter(i => !dismissedInsights.has(i.id));
        return {
            all: active.length,
            recommendation: active.filter(i => i.type === 'recommendation').length,
            warning: active.filter(i => i.type === 'warning').length,
            opportunity: active.filter(i => i.type === 'opportunity').length,
            trend: active.filter(i => i.type === 'trend').length,
        };
    }, [allInsights, dismissedInsights]);

    const handleExport = () => {
        const headers = ['Type,Title,Description,Priority,Action'];
        const rows = insights.map(i =>
            `${i.type},"${i.title}","${i.description}",${i.priority},${i.action}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `ai_insights_${new Date().toISOString().split('T')[0]}.csv`);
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
                        <Brain className="w-8 h-8 text-purple-500" />
                        AI Portfolio Insights
                    </h1>
                    <p className="text-slate-400 mt-1">AI-powered analysis and personalized recommendations</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => window.location.reload()}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                </div>
            </div>

            {/* Info Banner */}
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-purple-400 mb-1">AI-Powered Analysis</h3>
                        <p className="text-xs text-purple-300">
                            Our AI analyzes your portfolio across multiple dimensions including diversification, risk, tax efficiency,
                            and costs to provide personalized recommendations. These insights are generated using advanced algorithms
                            and portfolio theory.
                        </p>
                    </div>
                </div>
            </div>

            {/* Health Score */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <HealthScoreGauge healthScore={healthScore} />
                </div>

                {/* Score Breakdown Details */}
                <div className="lg:col-span-2 space-y-4">
                    {healthScore.breakdown.map((item) => (
                        <div key={item.category} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="font-bold text-slate-900 dark:text-white">{item.category}</h4>
                                <span className={`text-2xl font-bold ${item.score >= 80
                                    ? 'text-emerald-400'
                                    : item.score >= 60
                                        ? 'text-blue-400'
                                        : item.score >= 40
                                            ? 'text-amber-400'
                                            : 'text-red-400'
                                    }`}>
                                    {item.score}/100
                                </span>
                            </div>
                            <p className="text-sm text-slate-300 mb-3">{item.feedback}</p>
                            {item.suggestions.length > 0 && (
                                <div className="space-y-1">
                                    {item.suggestions.map((suggestion, idx) => (
                                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-400">
                                            <span className="text-purple-400">•</span>
                                            <span>{suggestion}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">AI Insights ({insightCounts.all})</h3>
                <div className="flex gap-2">
                    {[
                        { id: 'all', label: 'All', count: insightCounts.all },
                        { id: 'recommendation', label: 'Recommendations', count: insightCounts.recommendation },
                        { id: 'warning', label: 'Warnings', count: insightCounts.warning },
                        { id: 'opportunity', label: 'Opportunities', count: insightCounts.opportunity },
                        { id: 'trend', label: 'Trends', count: insightCounts.trend },
                    ].map((f) => (
                        <button
                            key={f.id}
                            onClick={() => setFilter(f.id as any)}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${filter === f.id
                                ? 'bg-purple-600 text-slate-900 dark:text-white shadow-lg shadow-purple-600/20'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                }`}
                        >
                            {f.label} ({f.count})
                        </button>
                    ))}
                </div>
            </div>

            {/* Insights Grid */}
            {insights.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {insights.map((insight) => (
                        <InsightCard
                            key={insight.id}
                            insight={insight}
                            onDismiss={handleDismiss}
                            onAction={handleAction}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <Brain className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        {filter === 'all' ? 'No Insights Available' : `No ${filter} insights`}
                    </h3>
                    <p className="text-slate-400 mb-6">
                        {filter === 'all'
                            ? 'Your portfolio looks great! Check back later for new insights.'
                            : `No ${filter} insights at this time. Try viewing all insights.`}
                    </p>
                    {filter !== 'all' && (
                        <button
                            onClick={() => setFilter('all')}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors"
                        >
                            View All Insights
                        </button>
                    )}
                </div>
            )}

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Understanding AI Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-purple-400 font-bold mb-2">🤖 How It Works</div>
                        <p>
                            Our AI analyzes your portfolio using advanced algorithms that consider diversification, risk metrics,
                            tax efficiency, and cost structure. It compares your portfolio against best practices and market benchmarks.
                        </p>
                    </div>
                    <div>
                        <div className="text-blue-400 font-bold mb-2">📊 Health Score</div>
                        <p>
                            The health score (0-100) is a weighted average of four key metrics. A score above 80 is excellent,
                            60-80 is good, 40-60 is fair, and below 40 needs improvement.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">💡 Actionable Insights</div>
                        <p>
                            Insights marked as "actionable" include specific recommendations you can implement. Click the action
                            button to navigate to the relevant tool or view more details.
                        </p>
                    </div>
                    <div>
                        <div className="text-amber-400 font-bold mb-2">⚠️ Disclaimer</div>
                        <p>
                            AI insights are for informational purposes only and do not constitute financial advice. Always consult
                            with a qualified financial advisor before making investment decisions.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AIInsightsView;
