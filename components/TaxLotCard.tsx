import React from 'react';
import { TaxLotHarvest } from '../types';
import { AlertTriangle, CheckCircle, Clock, TrendingDown, Calendar, DollarSign, RefreshCw } from 'lucide-react';
import { formatCurrency, formatPercent } from '../utils/taxHarvesting';

interface TaxLotCardProps {
    taxLot: TaxLotHarvest;
    onHarvest?: (id: string) => void;
}

const TaxLotCard: React.FC<TaxLotCardProps> = ({ taxLot, onHarvest }) => {
    const getActionColor = () => {
        switch (taxLot.recommendedAction) {
            case 'harvest': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', icon: CheckCircle };
            case 'review': return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', icon: AlertTriangle };
            case 'hold': return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', icon: Clock };
            default: return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', icon: Clock };
        }
    };

    const colors = getActionColor();
    const ActionIcon = colors.icon;

    return (
        <div className={`bg-slate-900 border ${colors.border} rounded-xl p-6 hover:shadow-lg transition-all`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-bold text-white">{taxLot.symbol}</h3>
                        {taxLot.washSaleRisk && (
                            <span className="px-2 py-0.5 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400 font-semibold">
                                Wash Sale Risk
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-slate-400">{taxLot.name}</p>
                </div>
                <div className={`${colors.bg} ${colors.border} border px-3 py-1.5 rounded-lg`}>
                    <div className="flex items-center gap-1.5">
                        <ActionIcon className={`w-4 h-4 ${colors.text}`} />
                        <span className={`text-xs font-bold uppercase ${colors.text}`}>
                            {taxLot.recommendedAction}
                        </span>
                    </div>
                </div>
            </div>

            {/* Loss Details */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Unrealized Loss</div>
                    <div className="text-lg font-bold text-red-400">
                        {formatCurrency(taxLot.unrealizedLoss)}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        {formatPercent(taxLot.unrealizedLossPercent)}
                    </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-xs text-slate-500 mb-1">Potential Tax Savings</div>
                    <div className="text-lg font-bold text-emerald-400">
                        {formatCurrency(taxLot.potentialTaxSavings)}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        @15% tax rate
                    </div>
                </div>
            </div>

            {/* Position Details */}
            <div className="space-y-2 text-sm mb-4">
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Purchase Date
                    </span>
                    <span className="font-semibold text-white">{new Date(taxLot.purchaseDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <TrendingDown className="w-4 h-4" />
                        Shares
                    </span>
                    <span className="font-semibold text-white">{taxLot.shares.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Cost Basis
                    </span>
                    <span className="font-semibold text-white">{formatCurrency(taxLot.costBasis)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Current Value
                    </span>
                    <span className="font-semibold text-white">{formatCurrency(taxLot.currentValue)}</span>
                </div>
            </div>

            {/* Wash Sale Warning */}
            {taxLot.washSaleRisk && taxLot.washSaleEndDate && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4">
                    <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5" />
                        <div className="flex-1">
                            <p className="text-xs text-red-400 font-semibold mb-1">Wash Sale Risk Detected</p>
                            <p className="text-xs text-red-300">
                                You recently purchased this security. Wait until {new Date(taxLot.washSaleEndDate).toLocaleDateString()} to avoid wash sale violation.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Replacement Suggestions */}
            {taxLot.replacementSuggestions && taxLot.replacementSuggestions.length > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-4">
                    <div className="flex items-center gap-2 mb-2">
                        <RefreshCw className="w-4 h-4 text-brand-400" />
                        <span className="text-xs font-semibold text-slate-300">Replacement Suggestions</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {taxLot.replacementSuggestions.map((symbol) => (
                            <span
                                key={symbol}
                                className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
                            >
                                {symbol}
                            </span>
                        ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                        Consider these similar securities to maintain sector exposure while avoiding wash sale.
                    </p>
                </div>
            )}

            {/* Action Button */}
            {taxLot.recommendedAction === 'harvest' && onHarvest && (
                <button
                    onClick={() => onHarvest(taxLot.id)}
                    className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-emerald-600/20"
                >
                    Harvest This Loss
                </button>
            )}

            {taxLot.recommendedAction === 'review' && (
                <div className="text-center text-xs text-amber-400">
                    ⚠️ Manual review recommended due to wash sale risk
                </div>
            )}
        </div>
    );
};

export default TaxLotCard;
