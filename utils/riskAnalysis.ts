import { Portfolio, Holding, RiskMetrics, StressTestScenario } from '../types';

/**
 * Risk Analysis Utilities
 * Calculate portfolio risk metrics, stress testing, and correlation analysis
 */

const RISK_FREE_RATE = 0.04; // 4% risk-free rate (10-year Treasury)
const MARKET_BETA = 1.0; // S&P 500 beta
const TRADING_DAYS = 252; // Trading days per year

/**
 * Calculate portfolio volatility (standard deviation of returns)
 * Simplified calculation using historical volatility estimate
 */
export const calculateVolatility = (portfolio: Portfolio): number => {
    // Simplified: Use weighted average of individual stock volatilities
    // In production, this would use actual historical returns
    let weightedVolatility = 0;
    const totalValue = portfolio.totalValue;

    portfolio.holdings.forEach(holding => {
        const weight = (holding.shares * holding.currentPrice) / totalValue;
        // Estimate volatility based on asset type and sector
        let estimatedVol = 0.20; // 20% default

        if (holding.assetType === 'Crypto') {
            estimatedVol = 0.60; // 60% for crypto
        } else if (holding.sector === 'Technology') {
            estimatedVol = 0.30; // 30% for tech
        } else if (holding.sector === 'Utilities') {
            estimatedVol = 0.15; // 15% for utilities
        }

        weightedVolatility += weight * estimatedVol;
    });

    return weightedVolatility;
};

/**
 * Calculate portfolio beta (sensitivity to market movements)
 */
export const calculatePortfolioBeta = (portfolio: Portfolio): number => {
    // Simplified: Use weighted average of individual stock betas
    let weightedBeta = 0;
    const totalValue = portfolio.totalValue;

    portfolio.holdings.forEach(holding => {
        const weight = (holding.shares * holding.currentPrice) / totalValue;
        // Estimate beta based on asset type and sector
        let estimatedBeta = 1.0; // Market beta

        if (holding.assetType === 'Crypto') {
            estimatedBeta = 1.5; // Higher beta for crypto
        } else if (holding.sector === 'Technology') {
            estimatedBeta = 1.3; // Higher beta for tech
        } else if (holding.sector === 'Utilities') {
            estimatedBeta = 0.6; // Lower beta for utilities
        } else if (holding.sector === 'Consumer') {
            estimatedBeta = 0.8; // Lower beta for consumer staples
        }

        weightedBeta += weight * estimatedBeta;
    });

    return weightedBeta;
};

/**
 * Calculate Sharpe Ratio (risk-adjusted return)
 * Sharpe = (Portfolio Return - Risk Free Rate) / Portfolio Volatility
 */
export const calculateSharpeRatio = (
    portfolioReturn: number,
    volatility: number
): number => {
    if (volatility === 0) return 0;
    return (portfolioReturn - RISK_FREE_RATE) / volatility;
};

/**
 * Calculate Sortino Ratio (downside risk-adjusted return)
 * Similar to Sharpe but only considers downside volatility
 */
export const calculateSortinoRatio = (
    portfolioReturn: number,
    downsideVolatility: number
): number => {
    if (downsideVolatility === 0) return 0;
    return (portfolioReturn - RISK_FREE_RATE) / downsideVolatility;
};

/**
 * Calculate Maximum Drawdown
 * Simplified calculation based on current gain/loss
 */
export const calculateMaxDrawdown = (portfolio: Portfolio): number => {
    // Simplified: Use current unrealized loss percentage
    const totalCost = portfolio.holdings.reduce(
        (sum, h) => sum + (h.shares * h.avgPrice),
        0
    );
    const totalValue = portfolio.totalValue;
    const currentReturn = ((totalValue - totalCost) / totalCost) * 100;

    // Estimate max drawdown as 1.5x current drawdown or 20% minimum
    if (currentReturn < 0) {
        return Math.abs(currentReturn) * 1.5;
    }
    return 20; // Default 20% max drawdown estimate
};

/**
 * Calculate Value at Risk (VaR) at 95% confidence
 * VaR = Portfolio Value * Volatility * Z-score
 */
export const calculateValueAtRisk = (
    portfolioValue: number,
    volatility: number
): number => {
    const zScore95 = 1.645; // 95% confidence level
    const dailyVaR = portfolioValue * (volatility / Math.sqrt(TRADING_DAYS)) * zScore95;
    return dailyVaR;
};

/**
 * Calculate Conditional VaR (CVaR / Expected Shortfall)
 * Average loss beyond VaR
 */
export const calculateConditionalVaR = (var95: number): number => {
    // CVaR is typically 1.3-1.5x VaR for normal distribution
    return var95 * 1.4;
};

/**
 * Calculate all risk metrics
 */
export const calculateRiskMetrics = (portfolio: Portfolio): RiskMetrics => {
    const volatility = calculateVolatility(portfolio);
    const beta = calculatePortfolioBeta(portfolio);
    const maxDrawdown = calculateMaxDrawdown(portfolio);
    const var95 = calculateValueAtRisk(portfolio.totalValue, volatility);
    const cvar = calculateConditionalVaR(var95);

    // Calculate portfolio return
    const totalCost = portfolio.holdings.reduce(
        (sum, h) => sum + (h.shares * h.avgPrice),
        0
    );
    const portfolioReturn = totalCost > 0
        ? ((portfolio.totalValue - totalCost) / totalCost)
        : 0;

    const sharpeRatio = calculateSharpeRatio(portfolioReturn, volatility);
    // Simplified: Use 70% of volatility as downside volatility
    const sortinoRatio = calculateSortinoRatio(portfolioReturn, volatility * 0.7);

    const riskAdjustedReturn = portfolioReturn / (volatility || 1);

    return {
        portfolioBeta: beta,
        sharpeRatio,
        sortinoRatio,
        maxDrawdown,
        volatility,
        valueAtRisk: var95,
        conditionalVaR: cvar,
        riskAdjustedReturn,
    };
};

/**
 * Generate stress test scenarios
 */
export const generateStressTests = (portfolio: Portfolio): StressTestScenario[] => {
    const currentValue = portfolio.totalValue;
    const beta = calculatePortfolioBeta(portfolio);

    const scenarios: StressTestScenario[] = [
        {
            name: 'Minor Correction',
            description: '10% market decline (typical correction)',
            marketDrop: -10,
            estimatedLoss: currentValue * (beta * 0.10),
            estimatedValue: currentValue - (currentValue * beta * 0.10),
            recoveryTime: '3-6 months',
        },
        {
            name: 'Bear Market',
            description: '20% market decline (bear market threshold)',
            marketDrop: -20,
            estimatedLoss: currentValue * (beta * 0.20),
            estimatedValue: currentValue - (currentValue * beta * 0.20),
            recoveryTime: '12-18 months',
        },
        {
            name: 'Severe Recession',
            description: '35% market decline (2008-style crisis)',
            marketDrop: -35,
            estimatedLoss: currentValue * (beta * 0.35),
            estimatedValue: currentValue - (currentValue * beta * 0.35),
            recoveryTime: '2-4 years',
        },
        {
            name: 'Market Crash',
            description: '50% market decline (worst-case scenario)',
            marketDrop: -50,
            estimatedLoss: currentValue * (beta * 0.50),
            estimatedValue: currentValue - (currentValue * beta * 0.50),
            recoveryTime: '4-7 years',
        },
    ];

    return scenarios;
};

/**
 * Get risk level description
 */
export const getRiskLevel = (beta: number): { level: string; color: string; description: string } => {
    if (beta < 0.5) {
        return {
            level: 'Very Low',
            color: 'text-emerald-400',
            description: 'Conservative portfolio with low market sensitivity',
        };
    } else if (beta < 0.8) {
        return {
            level: 'Low',
            color: 'text-green-400',
            description: 'Below-market volatility, defensive positioning',
        };
    } else if (beta < 1.2) {
        return {
            level: 'Moderate',
            color: 'text-blue-400',
            description: 'Market-like volatility, balanced approach',
        };
    } else if (beta < 1.5) {
        return {
            level: 'High',
            color: 'text-amber-400',
            description: 'Above-market volatility, aggressive positioning',
        };
    } else {
        return {
            level: 'Very High',
            color: 'text-red-400',
            description: 'Significantly higher than market volatility',
        };
    }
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
 * Format ratio
 */
export const formatRatio = (ratio: number): string => {
    return ratio.toFixed(2);
};
