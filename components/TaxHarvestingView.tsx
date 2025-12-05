import React, { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { TrendingDown, DollarSign, AlertTriangle, CheckCircle, Info, Download, RefreshCw } from 'lucide-react';
import { analyzeTaxHarvestOpportunities, formatCurrency } from '../utils/taxHarvesting';
import TaxLotCard from './TaxLotCard';
import dbAPI from '../services/dbAPI';

const TaxHarvestingView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [filter, setFilter] = useState<'all' | 'harvest' | 'review' | 'hold'>('all');

    const [syncing, setSyncing] = useState(false);

    // Analyze portfolio for tax-loss harvesting opportunities
    const analysis = useMemo(() => {
        return analyzeTaxHarvestOpportunities(activePortfolio);
    }, [activePortfolio]);

    // Filter opportunities
    const filteredOpportunities = useMemo(() => {
        if (filter === 'all') return analysis.opportunities;
        return analysis.opportunities.filter(opp => opp.recommendedAction === filter);
    }, [analysis.opportunities, filter]);

    const handleHarvest = async (id: string) => {
        try {
            const opportunity = analysis.opportunities.find(o => o.id === id);
            if (!opportunity) return;

            if (!confirm(`Are you sure you want to harvest ${opportunity.symbol}? This will sell ${opportunity.shares} shares.`)) {
                return;
            }

            setSyncing(true);
            await dbAPI.taxHarvest.execute({
                symbol: opportunity.symbol,
                shares: opportunity.shares,
                cost_basis: opportunity.costBasis,
                sale_price: opportunity.currentPrice,
                replacement_symbol: opportunity.replacementSymbol,
                notes: 'Executed via WealthOS'
            });
            // showToast('Tax harvest executed!'); // Assuming toast is available
            alert('Tax harvest executed successfully!');
        } catch (error) {
            console.error('Harvest failed:', error);
            alert('Failed to execute harvest');
        } finally {
            setSyncing(false);
        }
    };

    const handleExport = () => {
        const headers = ['Symbol,Shares,CostBasis,CurrentPrice,UnrealizedLoss,Action,Replacement'];
        const rows = filteredOpportunities.map(o =>
            `${o.symbol},${o.shares},${o.costBasis},${o.currentPrice},${o.unrealizedLoss},${o.recommendedAction},${o.replacementSymbol || ''}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `tax_harvest_opportunities_${new Date().toISOString().split('T')[0]}.csv`);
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
                        <TrendingDown className="w-8 h-8 text-brand-500" />
                        Tax-Loss Harvesting
                    </h1>
                    <p className="text-slate-400 mt-1">Identify opportunities to offset capital gains and reduce tax liability</p>
                </div>
                <button
                    onClick={handleExport}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                >
                    <Download className="w-4 h-4" />
                    Export Report
                </button>
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-amber-400 mb-1">Tax Advice Disclaimer</h3>
                        <p className="text-xs text-amber-300">
                            This tool provides general information only and is not tax advice. Tax-loss harvesting involves complex rules including wash sales.
                            Consult with a qualified tax professional before making any decisions. WealthOS is not responsible for any tax consequences.
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-500/10 rounded-lg">
                            <TrendingDown className="w-5 h-5 text-red-400" />
                        </div>
                        <div className="text-sm text-slate-400">Total Unrealized Losses</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(analysis.totalUnrealizedLosses)}</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-500/10 rounded-lg">
                            <CheckCircle className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="text-sm text-slate-400">Harvestable Losses</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(analysis.totalHarvestable)}</div>
                    <div className="text-xs text-slate-500 mt-1">{analysis.harvestableCount} opportunities</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-brand-500/10 rounded-lg">
                            <DollarSign className="w-5 h-5 text-brand-400" />
                        </div>
                        <div className="text-sm text-slate-400">Potential Tax Savings</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(analysis.potentialTaxSavings)}</div>
                    <div className="text-xs text-slate-500 mt-1">@15% tax rate</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-500/10 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="text-sm text-slate-400">Wash Sale Warnings</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{analysis.washSaleWarnings}</div>
                    <div className="text-xs text-slate-500 mt-1">Requires review</div>
                </div>
            </div>

            {/* How It Works */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">How Tax-Loss Harvesting Works</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                        <div className="text-3xl mb-2">1️⃣</div>
                        <h4 className="font-bold text-slate-900 dark:text-white mb-1">Identify Losses</h4>
                        <p className="text-sm text-slate-400">
                            We scan your portfolio for positions with unrealized losses that can offset capital gains.
                        </p>
                    </div>
                    <div>
                        <div className="text-3xl mb-2">2️⃣</div>
                        <h4 className="font-bold text-slate-900 dark:text-white mb-1">Check Wash Sales</h4>
                        <p className="text-sm text-slate-400">
                            We detect potential wash sale violations (buying same security within 30 days) and warn you.
                        </p>
                    </div>
                    <div>
                        <div className="text-3xl mb-2">3️⃣</div>
                        <h4 className="font-bold text-slate-900 dark:text-white mb-1">Suggest Replacements</h4>
                        <p className="text-sm text-slate-400">
                            We recommend similar securities to maintain your portfolio allocation while avoiding wash sales.
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter */}
            <div className="flex gap-2">
                {[
                    { id: 'all', label: 'All Opportunities', count: analysis.opportunities.length },
                    { id: 'harvest', label: 'Ready to Harvest', count: analysis.opportunities.filter(o => o.recommendedAction === 'harvest').length },
                    { id: 'review', label: 'Needs Review', count: analysis.opportunities.filter(o => o.recommendedAction === 'review').length },
                    { id: 'hold', label: 'Hold', count: analysis.opportunities.filter(o => o.recommendedAction === 'hold').length },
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

            {/* Opportunities Grid */}
            {filteredOpportunities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredOpportunities.map((opportunity) => (
                        <TaxLotCard
                            key={opportunity.id}
                            taxLot={opportunity}
                            onHarvest={handleHarvest}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <TrendingDown className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        {filter === 'all' ? 'No Tax-Loss Opportunities' : `No ${filter} opportunities`}
                    </h3>
                    <p className="text-slate-400 mb-6">
                        {filter === 'all'
                            ? 'Great news! You don\'t have any positions with unrealized losses.'
                            : `No positions match the "${filter}" filter.`}
                    </p>
                    {filter !== 'all' && (
                        <button
                            onClick={() => setFilter('all')}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors"
                        >
                            View All Opportunities
                        </button>
                    )}
                </div>
            )}

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Understanding Wash Sales</h3>
                <div className="space-y-3 text-sm text-slate-300">
                    <p>
                        <strong className="text-slate-900 dark:text-white">What is a wash sale?</strong> The IRS disallows a tax deduction for a loss if you buy a "substantially identical"
                        security within 30 days before or after the sale.
                    </p>
                    <p>
                        <strong className="text-slate-900 dark:text-white">How to avoid it:</strong> Wait at least 31 days before repurchasing the same security, or buy a similar
                        (but not identical) security to maintain market exposure.
                    </p>
                    <p>
                        <strong className="text-slate-900 dark:text-white">Example:</strong> If you sell AAPL at a loss, you can immediately buy MSFT or QQQ (tech ETF) to stay invested
                        in the tech sector without triggering a wash sale.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TaxHarvestingView;
