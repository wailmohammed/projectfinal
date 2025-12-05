import { Portfolio, Holding, RebalanceAction, RebalancePlan, RebalanceSettings } from '../types';

/**
 * Portfolio Rebalancing Utilities
 * Automated portfolio rebalancing with drift detection and tax-aware recommendations
 */

const DEFAULT_THRESHOLD = 5; // 5% drift threshold
const DEFAULT_MIN_TRADE = 100; // $100 minimum trade size

/**
 * Calculate current portfolio weights
 */
export const calculateCurrentWeights = (holdings: Holding[]): Map<string, number> => {
    const weights = new Map<string, number>();
    const totalValue = holdings.reduce((sum, h) => sum + (h.shares * h.currentPrice), 0);

    if (totalValue === 0) return weights;

    holdings.forEach(holding => {
        const value = holding.shares * holding.currentPrice;
        const weight = (value / totalValue) * 100;
        weights.set(holding.symbol, weight);
    });

    return weights;
};

/**
 * Calculate drift from target allocations
 */
export const calculateDrift = (
    holdings: Holding[],
    targetAllocations: Map<string, number>
): Map<string, number> => {
    const currentWeights = calculateCurrentWeights(holdings);
    const drift = new Map<string, number>();

    // Calculate drift for each holding
    holdings.forEach(holding => {
        const currentWeight = currentWeights.get(holding.symbol) || 0;
        const targetWeight = targetAllocations.get(holding.symbol) || 0;
        const deviation = currentWeight - targetWeight;
        drift.set(holding.symbol, deviation);
    });

    return drift;
};

/**
 * Calculate total portfolio drift (sum of absolute deviations)
 */
export const calculateTotalDrift = (drift: Map<string, number>): number => {
    let total = 0;
    drift.forEach(deviation => {
        total += Math.abs(deviation);
    });
    return total;
};

/**
 * Determine if rebalancing is needed based on threshold
 */
export const needsRebalancing = (
    drift: Map<string, number>,
    threshold: number = DEFAULT_THRESHOLD
): boolean => {
    let needsRebalance = false;
    drift.forEach(deviation => {
        if (Math.abs(deviation) > threshold) {
            needsRebalance = true;
        }
    });
    return needsRebalance;
};

/**
 * Generate rebalancing actions
 */
export const generateRebalanceActions = (
    portfolio: Portfolio,
    settings: RebalanceSettings = {
        threshold: DEFAULT_THRESHOLD,
        minTradeSize: DEFAULT_MIN_TRADE,
        taxAware: false,
        allowPartialShares: true,
    }
): RebalanceAction[] => {
    const actions: RebalanceAction[] = [];
    const totalValue = portfolio.totalValue;

    // Get target allocations from holdings
    const targetAllocations = new Map<string, number>();
    portfolio.holdings.forEach(h => {
        if (h.targetAllocation) {
            targetAllocations.set(h.symbol, h.targetAllocation);
        }
    });

    // Calculate current weights and drift
    const currentWeights = calculateCurrentWeights(portfolio.holdings);
    const drift = calculateDrift(portfolio.holdings, targetAllocations);

    // Generate actions for each holding
    portfolio.holdings.forEach(holding => {
        const currentWeight = currentWeights.get(holding.symbol) || 0;
        const targetWeight = targetAllocations.get(holding.symbol) || 0;
        const deviation = drift.get(holding.symbol) || 0;
        const deviationPercent = (deviation / targetWeight) * 100;

        const currentValue = holding.shares * holding.currentPrice;
        const targetValue = (targetWeight / 100) * totalValue;
        const valueDiff = targetValue - currentValue;

        // Determine action type
        let action: 'buy' | 'sell' | 'hold' = 'hold';
        let shares = 0;
        let estimatedCost = 0;

        if (Math.abs(deviation) > settings.threshold) {
            if (deviation > 0) {
                // Overweight - need to sell
                action = 'sell';
                shares = Math.abs(valueDiff) / holding.currentPrice;
                estimatedCost = Math.abs(valueDiff);
            } else {
                // Underweight - need to buy
                action = 'buy';
                shares = Math.abs(valueDiff) / holding.currentPrice;
                estimatedCost = Math.abs(valueDiff);
            }

            // Round shares if partial shares not allowed
            if (!settings.allowPartialShares) {
                shares = Math.floor(shares);
                estimatedCost = shares * holding.currentPrice;
            }

            // Skip if below minimum trade size
            if (estimatedCost < settings.minTradeSize) {
                action = 'hold';
                shares = 0;
                estimatedCost = 0;
            }
        }

        // Determine priority
        let priority: 'high' | 'medium' | 'low' = 'low';
        if (Math.abs(deviation) > settings.threshold * 2) {
            priority = 'high';
        } else if (Math.abs(deviation) > settings.threshold) {
            priority = 'medium';
        }

        actions.push({
            symbol: holding.symbol,
            name: holding.name,
            currentWeight,
            targetWeight,
            deviation,
            deviationPercent,
            action,
            shares,
            estimatedCost,
            currentValue,
            targetValue,
            priority,
        });
    });

    // Sort by priority and deviation
    return actions.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return Math.abs(b.deviation) - Math.abs(a.deviation);
    });
};

/**
 * Create a rebalancing plan
 */
export const createRebalancePlan = (
    portfolio: Portfolio,
    settings?: RebalanceSettings
): RebalancePlan => {
    const actions = generateRebalanceActions(portfolio, settings);

    // Calculate total deviation
    const drift = calculateDrift(
        portfolio.holdings,
        new Map(portfolio.holdings.map(h => [h.symbol, h.targetAllocation || 0]))
    );
    const totalDeviation = calculateTotalDrift(drift);

    // Calculate total estimated cost
    const estimatedCost = actions.reduce((sum, action) => {
        if (action.action !== 'hold') {
            return sum + action.estimatedCost;
        }
        return sum;
    }, 0);

    return {
        id: `rebalance-${Date.now()}`,
        createdAt: new Date().toISOString(),
        totalDeviation,
        actions,
        estimatedCost,
        rebalanceThreshold: settings?.threshold || DEFAULT_THRESHOLD,
        portfolioValue: portfolio.totalValue,
    };
};

/**
 * Simulate rebalancing (what-if analysis)
 */
export const simulateRebalance = (
    portfolio: Portfolio,
    actions: RebalanceAction[]
): Portfolio => {
    // Create a copy of the portfolio
    const simulatedHoldings = portfolio.holdings.map(h => ({ ...h }));

    // Apply actions
    actions.forEach(action => {
        const holding = simulatedHoldings.find(h => h.symbol === action.symbol);
        if (holding && action.action !== 'hold') {
            if (action.action === 'buy') {
                holding.shares += action.shares;
            } else if (action.action === 'sell') {
                holding.shares -= action.shares;
            }
        }
    });

    // Recalculate total value
    const newTotalValue = simulatedHoldings.reduce(
        (sum, h) => sum + (h.shares * h.currentPrice),
        0
    );

    return {
        ...portfolio,
        holdings: simulatedHoldings,
        totalValue: newTotalValue,
    };
};

/**
 * Format currency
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
 * Format percentage
 */
export const formatPercent = (percent: number): string => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
};

/**
 * Get action color
 */
export const getActionColor = (action: 'buy' | 'sell' | 'hold') => {
    switch (action) {
        case 'buy':
            return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' };
        case 'sell':
            return { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400' };
        case 'hold':
            return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400' };
    }
};
