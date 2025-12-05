import { Portfolio, PeerComparison, Leaderboard, LeaderboardEntry } from '../types';

/**
 * Social Portfolio Comparison Utilities
 * Compare portfolio performance with peers anonymously
 */

/**
 * Generate mock peer data for comparison
 * In production, this would fetch from database
 */
const generateMockPeerData = (count: number = 100) => {
    const peers: { return: number; value: number; sharpe: number; volatility: number }[] = [];

    for (let i = 0; i < count; i++) {
        peers.push({
            return: (Math.random() * 60) - 20, // -20% to +40%
            value: Math.random() * 500000 + 10000, // $10K to $510K
            sharpe: Math.random() * 3, // 0 to 3
            volatility: Math.random() * 0.4 + 0.1, // 10% to 50%
        });
    }

    return peers;
};

/**
 * Calculate percentile rank
 */
const calculatePercentile = (value: number, dataset: number[]): number => {
    const sorted = [...dataset].sort((a, b) => a - b);
    const index = sorted.findIndex(v => v >= value);

    if (index === -1) return 100; // Better than all
    if (index === 0) return 0; // Worse than all

    return Math.round((index / sorted.length) * 100);
};

/**
 * Calculate rank
 */
const calculateRank = (value: number, dataset: number[], descending: boolean = true): number => {
    const sorted = descending
        ? [...dataset].sort((a, b) => b - a)
        : [...dataset].sort((a, b) => a - b);

    const index = sorted.findIndex(v => v === value);
    return index + 1;
};

/**
 * Compare portfolio with peers
 */
export const compareToPeers = (portfolio: Portfolio): PeerComparison[] => {
    const comparisons: PeerComparison[] = [];

    // Generate mock peer data
    const peers = generateMockPeerData(100);

    // Calculate your metrics
    const totalCost = portfolio.holdings.reduce((sum, h) => sum + (h.shares * h.avgPrice), 0);
    const yourReturn = totalCost > 0 ? ((portfolio.totalValue - totalCost) / totalCost) * 100 : 0;
    const yourValue = portfolio.totalValue;

    // Simplified metrics
    const yourSharpe = 1.2 + (Math.random() * 0.5); // Mock
    const yourVolatility = 0.18 + (Math.random() * 0.1); // Mock

    // 1. Portfolio Return Comparison
    const returns = peers.map(p => p.return);
    returns.push(yourReturn);

    comparisons.push({
        metric: 'Portfolio Return',
        yourValue: yourReturn,
        peerAverage: returns.reduce((a, b) => a + b, 0) / returns.length,
        peerMedian: returns.sort((a, b) => a - b)[Math.floor(returns.length / 2)],
        percentile: calculatePercentile(yourReturn, returns),
        rank: calculateRank(yourReturn, returns, true),
        totalPeers: peers.length,
        betterThan: calculatePercentile(yourReturn, returns),
    });

    // 2. Portfolio Value Comparison
    const values = peers.map(p => p.value);
    values.push(yourValue);

    comparisons.push({
        metric: 'Portfolio Value',
        yourValue: yourValue,
        peerAverage: values.reduce((a, b) => a + b, 0) / values.length,
        peerMedian: values.sort((a, b) => a - b)[Math.floor(values.length / 2)],
        percentile: calculatePercentile(yourValue, values),
        rank: calculateRank(yourValue, values, true),
        totalPeers: peers.length,
        betterThan: calculatePercentile(yourValue, values),
    });

    // 3. Sharpe Ratio Comparison
    const sharpes = peers.map(p => p.sharpe);
    sharpes.push(yourSharpe);

    comparisons.push({
        metric: 'Sharpe Ratio',
        yourValue: yourSharpe,
        peerAverage: sharpes.reduce((a, b) => a + b, 0) / sharpes.length,
        peerMedian: sharpes.sort((a, b) => a - b)[Math.floor(sharpes.length / 2)],
        percentile: calculatePercentile(yourSharpe, sharpes),
        rank: calculateRank(yourSharpe, sharpes, true),
        totalPeers: peers.length,
        betterThan: calculatePercentile(yourSharpe, sharpes),
    });

    // 4. Volatility Comparison (lower is better)
    const volatilities = peers.map(p => p.volatility);
    volatilities.push(yourVolatility);

    comparisons.push({
        metric: 'Volatility',
        yourValue: yourVolatility,
        peerAverage: volatilities.reduce((a, b) => a + b, 0) / volatilities.length,
        peerMedian: volatilities.sort((a, b) => a - b)[Math.floor(volatilities.length / 2)],
        percentile: 100 - calculatePercentile(yourVolatility, volatilities), // Invert for volatility
        rank: calculateRank(yourVolatility, volatilities, false),
        totalPeers: peers.length,
        betterThan: 100 - calculatePercentile(yourVolatility, volatilities),
    });

    return comparisons;
};

/**
 * Generate leaderboard
 */
export const generateLeaderboard = (
    period: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time',
    currentUserId: string = 'user-123'
): Leaderboard => {
    // Generate mock leaderboard data
    const entries: LeaderboardEntry[] = [];

    // Generate 50 mock users
    for (let i = 0; i < 50; i++) {
        const returnValue = (Math.random() * 60) - 10; // -10% to +50%
        const portfolioValue = Math.random() * 1000000 + 50000;

        entries.push({
            rank: i + 1,
            userId: `user-${i}`,
            username: `Investor${i + 1}`,
            avatarUrl: undefined,
            return: returnValue,
            portfolioValue,
            isYou: false,
            change: Math.floor(Math.random() * 10) - 5, // -5 to +5
        });
    }

    // Sort by return (descending)
    entries.sort((a, b) => b.return - a.return);

    // Update ranks
    entries.forEach((entry, index) => {
        entry.rank = index + 1;
    });

    // Insert current user at random position
    const yourReturn = (Math.random() * 40) - 5;
    const yourRank = Math.floor(Math.random() * 30) + 10; // Rank 10-40

    const yourEntry: LeaderboardEntry = {
        rank: yourRank,
        userId: currentUserId,
        username: 'You',
        return: yourReturn,
        portfolioValue: 150000,
        isYou: true,
        change: Math.floor(Math.random() * 6) - 3,
    };

    entries.splice(yourRank - 1, 0, yourEntry);

    // Re-rank
    entries.forEach((entry, index) => {
        entry.rank = index + 1;
    });

    return {
        period,
        entries: entries.slice(0, 50), // Top 50
        yourEntry,
        lastUpdated: new Date().toISOString(),
    };
};

/**
 * Format currency
 */
export const formatCurrency = (amount: number): string => {
    if (amount >= 1000000) {
        return `$${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
        return `$${(amount / 1000).toFixed(0)}K`;
    }
    return `$${amount.toFixed(0)}`;
};

/**
 * Format percentage
 */
export const formatPercent = (percent: number): string => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
};

/**
 * Get percentile color
 */
export const getPercentileColor = (percentile: number): string => {
    if (percentile >= 80) return 'text-emerald-400';
    if (percentile >= 60) return 'text-blue-400';
    if (percentile >= 40) return 'text-amber-400';
    return 'text-red-400';
};

/**
 * Get percentile label
 */
export const getPercentileLabel = (percentile: number): string => {
    if (percentile >= 90) return 'Top 10%';
    if (percentile >= 75) return 'Top 25%';
    if (percentile >= 50) return 'Above Average';
    if (percentile >= 25) return 'Below Average';
    return 'Bottom 25%';
};
