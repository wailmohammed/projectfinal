import { Portfolio, TaxLot, TaxLotHarvest, TaxHarvestingSummary } from '../types';

/**
 * Tax-Loss Harvesting Utilities
 * Identifies opportunities to sell losing positions to offset capital gains
 */

const WASH_SALE_DAYS = 30; // IRS wash sale rule: 30 days before and after
const CAPITAL_GAINS_TAX_RATE = 0.15; // Default 15% long-term capital gains rate
const SHORT_TERM_TAX_RATE = 0.22; // Default short-term rate (ordinary income)

/**
 * Calculate days between two dates
 */
const daysBetween = (date1: Date, date2: Date): number => {
    const diffTime = Math.abs(date2.getTime() - date1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Check if a position is at risk of wash sale violation
 * Wash sale: Buying substantially identical security 30 days before or after sale
 */
export const checkWashSaleRisk = (
    purchaseDate: string,
    symbol: string,
    portfolio: Portfolio
): { isRisk: boolean; endDate?: string } => {
    const saleDate = new Date();
    const purchaseDateObj = new Date(purchaseDate);

    // Check if there are any purchases of the same symbol within 30 days
    const recentPurchases = portfolio.transactions?.filter(t =>
        t.symbol === symbol &&
        t.type === 'BUY' &&
        daysBetween(new Date(t.date), saleDate) <= WASH_SALE_DAYS
    ) || [];

    if (recentPurchases.length > 0) {
        // Calculate when wash sale period ends
        const endDate = new Date(saleDate);
        endDate.setDate(endDate.getDate() + WASH_SALE_DAYS);
        return { isRisk: true, endDate: endDate.toISOString().split('T')[0] };
    }

    return { isRisk: false };
};

/**
 * Determine if position is long-term (held > 1 year) or short-term
 */
export const isLongTermHolding = (purchaseDate: string): boolean => {
    const daysSincePurchase = daysBetween(new Date(purchaseDate), new Date());
    return daysSincePurchase > 365;
};

/**
 * Calculate potential tax savings from harvesting a loss
 */
export const calculateTaxSavings = (
    unrealizedLoss: number,
    purchaseDate: string
): number => {
    const isLongTerm = isLongTermHolding(purchaseDate);
    const taxRate = isLongTerm ? CAPITAL_GAINS_TAX_RATE : SHORT_TERM_TAX_RATE;
    return Math.abs(unrealizedLoss) * taxRate;
};

/**
 * Get replacement security suggestions for a given symbol
 * Returns similar securities that avoid wash sale violations
 */
export const getReplacementSuggestions = (symbol: string, sector: string): string[] => {
    // Mapping of common stocks to their alternatives in the same sector
    const replacements: { [key: string]: string[] } = {
        // Tech
        'AAPL': ['MSFT', 'GOOGL', 'QQQ'],
        'MSFT': ['AAPL', 'GOOGL', 'QQQ'],
        'GOOGL': ['MSFT', 'META', 'QQQ'],
        'META': ['GOOGL', 'SNAP', 'QQQ'],
        'TSLA': ['RIVN', 'F', 'GM'],

        // Finance
        'JPM': ['BAC', 'WFC', 'XLF'],
        'BAC': ['JPM', 'C', 'XLF'],
        'WFC': ['JPM', 'USB', 'XLF'],

        // Healthcare
        'JNJ': ['PFE', 'UNH', 'XLV'],
        'PFE': ['JNJ', 'MRK', 'XLV'],

        // Consumer
        'AMZN': ['WMT', 'TGT', 'XLY'],
        'WMT': ['AMZN', 'COST', 'XLY'],

        // Energy
        'XOM': ['CVX', 'COP', 'XLE'],
        'CVX': ['XOM', 'COP', 'XLE'],
    };

    // Sector ETF fallbacks
    const sectorETFs: { [key: string]: string } = {
        'Technology': 'XLK',
        'Financials': 'XLF',
        'Healthcare': 'XLV',
        'Consumer': 'XLY',
        'Energy': 'XLE',
        'Industrials': 'XLI',
        'Materials': 'XLB',
        'Utilities': 'XLU',
        'Real Estate': 'XLRE',
    };

    const suggestions = replacements[symbol] || [];

    // Add sector ETF if not already included
    const sectorETF = sectorETFs[sector];
    if (sectorETF && !suggestions.includes(sectorETF)) {
        suggestions.push(sectorETF);
    }

    return suggestions;
};

/**
 * Analyze portfolio for tax-loss harvesting opportunities
 */
export const analyzeTaxHarvestOpportunities = (portfolio: Portfolio): TaxHarvestingSummary => {
    const opportunities: TaxLotHarvest[] = [];
    let totalHarvestable = 0;
    let totalPotentialSavings = 0;
    let washSaleWarnings = 0;
    let totalUnrealizedLosses = 0;

    // Analyze each holding
    portfolio.holdings.forEach(holding => {
        const currentValue = holding.shares * holding.currentPrice;
        const costBasis = holding.shares * holding.avgPrice;
        const unrealizedLoss = currentValue - costBasis;
        const unrealizedLossPercent = (unrealizedLoss / costBasis) * 100;

        // Only consider positions with losses
        if (unrealizedLoss < 0) {
            totalUnrealizedLosses += Math.abs(unrealizedLoss);

            // Estimate purchase date (use first transaction or default to 1 year ago)
            const firstTransaction = portfolio.transactions
                ?.filter(t => t.symbol === holding.symbol && t.type === 'BUY')
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

            const purchaseDate = firstTransaction?.date || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

            // Check wash sale risk
            const washSale = checkWashSaleRisk(purchaseDate, holding.symbol, portfolio);
            if (washSale.isRisk) washSaleWarnings++;

            // Calculate potential tax savings
            const potentialSavings = calculateTaxSavings(unrealizedLoss, purchaseDate);

            // Get replacement suggestions
            const replacements = getReplacementSuggestions(holding.symbol, holding.sector);

            // Determine recommended action
            let recommendedAction: 'harvest' | 'hold' | 'review' = 'harvest';
            if (washSale.isRisk) {
                recommendedAction = 'review'; // Needs manual review due to wash sale risk
            } else if (Math.abs(unrealizedLoss) < 100) {
                recommendedAction = 'hold'; // Too small to bother
            }

            const taxLot: TaxLotHarvest = {
                id: holding.id,
                symbol: holding.symbol,
                name: holding.name,
                purchaseDate,
                shares: holding.shares,
                costBasis,
                currentValue,
                unrealizedLoss,
                unrealizedLossPercent,
                washSaleRisk: washSale.isRisk,
                washSaleEndDate: washSale.endDate,
                recommendedAction,
                potentialTaxSavings: potentialSavings,
                replacementSuggestions: replacements,
            };

            opportunities.push(taxLot);

            if (recommendedAction === 'harvest') {
                totalHarvestable += Math.abs(unrealizedLoss);
                totalPotentialSavings += potentialSavings;
            }
        }
    });

    // Sort by potential tax savings (highest first)
    opportunities.sort((a, b) => b.potentialTaxSavings - a.potentialTaxSavings);

    return {
        totalHarvestable,
        potentialTaxSavings: totalPotentialSavings,
        washSaleWarnings,
        opportunities,
        totalUnrealizedLosses,
        harvestableCount: opportunities.filter(o => o.recommendedAction === 'harvest').length,
    };
};

/**
 * Format currency for display
 */
export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

/**
 * Format percentage for display
 */
export const formatPercent = (percent: number): string => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
};
