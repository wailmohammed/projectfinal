import { Portfolio, AllocationPoint, OptimizationResult, OptimizationObjective } from '../types';

/**
 * Portfolio Optimization Utilities
 * Modern Portfolio Theory-based optimization
 */

/**
 * Calculate expected return for a portfolio
 * Simplified: Using historical returns estimate
 */
const calculateExpectedReturn = (allocations: { [symbol: string]: number }, portfolio: Portfolio): number => {
    let expectedReturn = 0;

    Object.entries(allocations).forEach(([symbol, weight]) => {
        const holding = portfolio.holdings.find(h => h.symbol === symbol);
        if (holding) {
            // Simplified: Use current gain/loss as proxy for expected return
            const historicalReturn = ((holding.currentPrice - holding.avgPrice) / holding.avgPrice) * 100;
            expectedReturn += weight * historicalReturn;
        }
    });

    return expectedReturn / 100; // Convert to decimal
};

/**
 * Calculate portfolio risk (volatility)
 * Simplified: Using weighted average of individual volatilities
 */
const calculateExpectedRisk = (allocations: { [symbol: string]: number }, portfolio: Portfolio): number => {
    let risk = 0;

    Object.entries(allocations).forEach(([symbol, weight]) => {
        const holding = portfolio.holdings.find(h => h.symbol === symbol);
        if (holding) {
            // Estimate volatility based on asset type
            let volatility = 0.20; // 20% default
            if (holding.assetType === 'Crypto') volatility = 0.60;
            else if (holding.sector === 'Technology') volatility = 0.30;
            else if (holding.sector === 'Utilities') volatility = 0.15;

            risk += (weight * weight) * (volatility * volatility);
        }
    });

    return Math.sqrt(risk);
};

/**
 * Calculate Sharpe ratio
 */
const calculateSharpeRatio = (expectedReturn: number, expectedRisk: number): number => {
    const riskFreeRate = 0.04; // 4% risk-free rate
    if (expectedRisk === 0) return 0;
    return (expectedReturn - riskFreeRate) / expectedRisk;
};

/**
 * Get current allocation
 */
const getCurrentAllocation = (portfolio: Portfolio): AllocationPoint => {
    const allocations: { [symbol: string]: number } = {};
    const totalValue = portfolio.totalValue;

    portfolio.holdings.forEach(holding => {
        const weight = (holding.shares * holding.currentPrice) / totalValue;
        allocations[holding.symbol] = weight;
    });

    const expectedReturn = calculateExpectedReturn(allocations, portfolio);
    const expectedRisk = calculateExpectedRisk(allocations, portfolio);
    const sharpeRatio = calculateSharpeRatio(expectedReturn, expectedRisk);

    return {
        allocations,
        expectedReturn,
        expectedRisk,
        sharpeRatio,
    };
};

/**
 * Generate efficient frontier points
 * Simplified: Generate points along risk-return spectrum
 */
const generateEfficientFrontier = (portfolio: Portfolio): AllocationPoint[] => {
    const points: AllocationPoint[] = [];
    const symbols = portfolio.holdings.map(h => h.symbol);
    const numPoints = 20;

    for (let i = 0; i <= numPoints; i++) {
        const riskLevel = i / numPoints; // 0 to 1

        // Generate allocation based on risk level
        const allocations: { [symbol: string]: number } = {};
        let totalWeight = 0;

        symbols.forEach((symbol, index) => {
            const holding = portfolio.holdings.find(h => h.symbol === symbol);
            if (!holding) return;

            // Allocate more to low-risk assets when riskLevel is low
            let weight;
            if (holding.assetType === 'Crypto') {
                weight = riskLevel * 0.3; // Max 30% in crypto
            } else if (holding.sector === 'Technology') {
                weight = 0.2 + (riskLevel * 0.3); // 20-50% in tech
            } else if (holding.sector === 'Utilities') {
                weight = 0.3 - (riskLevel * 0.2); // 30-10% in utilities
            } else {
                weight = 0.2; // 20% in others
            }

            allocations[symbol] = weight;
            totalWeight += weight;
        });

        // Normalize to 100%
        Object.keys(allocations).forEach(symbol => {
            allocations[symbol] = allocations[symbol] / totalWeight;
        });

        const expectedReturn = calculateExpectedReturn(allocations, portfolio);
        const expectedRisk = calculateExpectedRisk(allocations, portfolio);
        const sharpeRatio = calculateSharpeRatio(expectedReturn, expectedRisk);

        points.push({
            allocations,
            expectedReturn,
            expectedRisk,
            sharpeRatio,
        });
    }

    return points.sort((a, b) => a.expectedRisk - b.expectedRisk);
};

/**
 * Find optimal allocation based on objective
 */
const findOptimalAllocation = (
    frontier: AllocationPoint[],
    objective: OptimizationObjective
): AllocationPoint => {
    switch (objective) {
        case 'max-return':
            return frontier.reduce((max, point) =>
                point.expectedReturn > max.expectedReturn ? point : max
            );
        case 'min-risk':
            return frontier.reduce((min, point) =>
                point.expectedRisk < min.expectedRisk ? point : min
            );
        case 'max-sharpe':
            return frontier.reduce((max, point) =>
                point.sharpeRatio > max.sharpeRatio ? point : max
            );
    }
};

/**
 * Optimize portfolio
 */
export const optimizePortfolio = (
    portfolio: Portfolio,
    objective: OptimizationObjective = 'max-sharpe'
): OptimizationResult => {
    const currentAllocation = getCurrentAllocation(portfolio);
    const efficientFrontier = generateEfficientFrontier(portfolio);
    const optimizedAllocation = findOptimalAllocation(efficientFrontier, objective);

    const improvement = {
        returnIncrease: (optimizedAllocation.expectedReturn - currentAllocation.expectedReturn) * 100,
        riskReduction: (currentAllocation.expectedRisk - optimizedAllocation.expectedRisk) * 100,
        sharpeIncrease: optimizedAllocation.sharpeRatio - currentAllocation.sharpeRatio,
    };

    return {
        id: `opt-${Date.now()}`,
        createdAt: new Date().toISOString(),
        objective,
        currentAllocation,
        optimizedAllocation,
        efficientFrontier,
        improvement,
    };
};

/**
 * Format percentage
 */
export const formatPercent = (value: number): string => {
    return `${(value * 100).toFixed(2)}%`;
};

/**
 * Format allocation weight
 */
export const formatWeight = (weight: number): string => {
    return `${(weight * 100).toFixed(1)}%`;
};

/**
 * Get objective label
 */
export const getObjectiveLabel = (objective: OptimizationObjective): string => {
    switch (objective) {
        case 'max-return': return 'Maximize Return';
        case 'min-risk': return 'Minimize Risk';
        case 'max-sharpe': return 'Maximize Sharpe Ratio';
    }
};
