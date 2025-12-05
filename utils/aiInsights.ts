import { Portfolio, AIInsight, PortfolioHealthScore, HealthScoreBreakdown } from '../types';

/**
 * AI Portfolio Insights Engine
 * Analyzes portfolio and generates AI-powered insights and recommendations
 * Note: This is a simplified version without actual OpenAI integration
 * In production, you would integrate with OpenAI API
 */

/**
 * Calculate portfolio health score (0-100)
 */
export const calculateHealthScore = (portfolio: Portfolio): PortfolioHealthScore => {
    const breakdown: HealthScoreBreakdown[] = [];

    // 1. Diversification Score (0-100)
    const diversificationScore = calculateDiversificationScore(portfolio);
    breakdown.push({
        category: 'Diversification',
        score: diversificationScore,
        feedback: getDiversificationFeedback(diversificationScore),
        suggestions: getDiversificationSuggestions(portfolio),
    });

    // 2. Risk Management Score (0-100)
    const riskScore = calculateRiskScore(portfolio);
    breakdown.push({
        category: 'Risk Management',
        score: riskScore,
        feedback: getRiskFeedback(riskScore),
        suggestions: getRiskSuggestions(portfolio),
    });

    // 3. Tax Efficiency Score (0-100)
    const taxScore = calculateTaxScore(portfolio);
    breakdown.push({
        category: 'Tax Efficiency',
        score: taxScore,
        feedback: getTaxFeedback(taxScore),
        suggestions: getTaxSuggestions(portfolio),
    });

    // 4. Cost Efficiency Score (0-100)
    const costScore = calculateCostScore(portfolio);
    breakdown.push({
        category: 'Cost Efficiency',
        score: costScore,
        feedback: getCostFeedback(costScore),
        suggestions: getCostSuggestions(portfolio),
    });

    // Calculate overall score (weighted average)
    const overall = Math.round(
        (diversificationScore * 0.3 +
            riskScore * 0.3 +
            taxScore * 0.2 +
            costScore * 0.2)
    );

    return {
        overall,
        diversification: diversificationScore,
        riskManagement: riskScore,
        taxEfficiency: taxScore,
        costEfficiency: costScore,
        breakdown,
        lastUpdated: new Date().toISOString(),
    };
};

/**
 * Calculate diversification score based on holdings distribution
 */
const calculateDiversificationScore = (portfolio: Portfolio): number => {
    const holdings = portfolio.holdings;
    if (holdings.length === 0) return 0;

    // Calculate Herfindahl-Hirschman Index (HHI)
    const totalValue = portfolio.totalValue;
    let hhi = 0;

    holdings.forEach(holding => {
        const weight = (holding.shares * holding.currentPrice) / totalValue;
        hhi += weight * weight;
    });

    // Convert HHI to score (lower HHI = better diversification)
    // HHI ranges from 1/n to 1, we want score from 100 to 0
    const score = Math.max(0, Math.min(100, (1 - hhi) * 100 * 1.5));

    // Bonus for sector diversity
    const sectors = new Set(holdings.map(h => h.sector));
    const sectorBonus = Math.min(20, sectors.size * 4);

    return Math.min(100, Math.round(score + sectorBonus));
};

const getDiversificationFeedback = (score: number): string => {
    if (score >= 80) return 'Excellent diversification across holdings and sectors';
    if (score >= 60) return 'Good diversification, but could be improved';
    if (score >= 40) return 'Moderate concentration risk detected';
    return 'High concentration risk - portfolio needs more diversification';
};

const getDiversificationSuggestions = (portfolio: Portfolio): string[] => {
    const suggestions: string[] = [];
    const totalValue = portfolio.totalValue;

    // Check for concentration
    portfolio.holdings.forEach(holding => {
        const weight = ((holding.shares * holding.currentPrice) / totalValue) * 100;
        if (weight > 20) {
            suggestions.push(`Consider reducing ${holding.symbol} position (${weight.toFixed(1)}% of portfolio)`);
        }
    });

    // Check sector diversity
    const sectors = new Set(portfolio.holdings.map(h => h.sector));
    if (sectors.size < 5) {
        suggestions.push('Add holdings from different sectors for better diversification');
    }

    return suggestions;
};

/**
 * Calculate risk management score
 */
const calculateRiskScore = (portfolio: Portfolio): number => {
    let score = 70; // Base score

    // Check for high-risk assets
    const cryptoWeight = portfolio.holdings
        .filter(h => h.assetType === 'Crypto')
        .reduce((sum, h) => sum + (h.shares * h.currentPrice), 0) / portfolio.totalValue;

    if (cryptoWeight > 0.2) score -= 20; // Penalize >20% crypto
    else if (cryptoWeight > 0.1) score -= 10;

    // Reward for defensive positions
    const defensiveWeight = portfolio.holdings
        .filter(h => h.sector === 'Utilities' || h.sector === 'Consumer')
        .reduce((sum, h) => sum + (h.shares * h.currentPrice), 0) / portfolio.totalValue;

    if (defensiveWeight > 0.1) score += 10;

    return Math.max(0, Math.min(100, score));
};

const getRiskFeedback = (score: number): string => {
    if (score >= 80) return 'Well-balanced risk profile';
    if (score >= 60) return 'Acceptable risk level with room for improvement';
    if (score >= 40) return 'Elevated risk - consider defensive positions';
    return 'High risk portfolio - rebalancing recommended';
};

const getRiskSuggestions = (portfolio: Portfolio): string[] => {
    const suggestions: string[] = [];

    const cryptoWeight = portfolio.holdings
        .filter(h => h.assetType === 'Crypto')
        .reduce((sum, h) => sum + (h.shares * h.currentPrice), 0) / portfolio.totalValue;

    if (cryptoWeight > 0.15) {
        suggestions.push('Consider reducing cryptocurrency exposure for lower volatility');
    }

    suggestions.push('Add bonds or defensive stocks to reduce portfolio volatility');

    return suggestions;
};

/**
 * Calculate tax efficiency score
 */
const calculateTaxScore = (portfolio: Portfolio): number => {
    let score = 75; // Base score

    // Check for tax-loss harvesting opportunities
    const losers = portfolio.holdings.filter(h =>
        (h.shares * h.currentPrice) < (h.shares * h.avgPrice)
    );

    if (losers.length > 0) score -= losers.length * 5;

    return Math.max(0, Math.min(100, score));
};

const getTaxFeedback = (score: number): string => {
    if (score >= 80) return 'Tax-efficient portfolio structure';
    if (score >= 60) return 'Some tax optimization opportunities available';
    return 'Significant tax optimization potential';
};

const getTaxSuggestions = (portfolio: Portfolio): string[] => {
    const suggestions: string[] = [];

    const losers = portfolio.holdings.filter(h =>
        (h.shares * h.currentPrice) < (h.shares * h.avgPrice)
    );

    if (losers.length > 0) {
        suggestions.push(`${losers.length} tax-loss harvesting opportunities available`);
    }

    return suggestions;
};

/**
 * Calculate cost efficiency score
 */
const calculateCostScore = (portfolio: Portfolio): number => {
    // Simplified: assume low-cost index funds are good
    const etfCount = portfolio.holdings.filter(h => h.assetType === 'ETF').length;
    const totalCount = portfolio.holdings.length;

    const etfRatio = totalCount > 0 ? etfCount / totalCount : 0;

    return Math.round(50 + (etfRatio * 50));
};

const getCostFeedback = (score: number): string => {
    if (score >= 80) return 'Low-cost portfolio structure';
    if (score >= 60) return 'Moderate cost efficiency';
    return 'High-cost holdings detected';
};

const getCostSuggestions = (portfolio: Portfolio): string[] => {
    const suggestions: string[] = [];

    const etfCount = portfolio.holdings.filter(h => h.assetType === 'ETF').length;
    if (etfCount < 3) {
        suggestions.push('Consider low-cost index ETFs to reduce fees');
    }

    return suggestions;
};

/**
 * Generate AI insights based on portfolio analysis
 */
export const generateInsights = (portfolio: Portfolio): AIInsight[] => {
    const insights: AIInsight[] = [];
    const healthScore = calculateHealthScore(portfolio);

    // Generate insights based on health score
    if (healthScore.overall < 60) {
        insights.push({
            id: `insight-${Date.now()}-1`,
            type: 'warning',
            title: 'Portfolio Health Needs Attention',
            description: `Your portfolio health score is ${healthScore.overall}/100. Consider reviewing your diversification and risk management.`,
            confidence: 0.9,
            priority: 'high',
            actionable: true,
            action: 'Review portfolio allocation',
            createdAt: new Date().toISOString(),
            dismissed: false,
        });
    }

    // Diversification insights
    if (healthScore.diversification < 60) {
        insights.push({
            id: `insight-${Date.now()}-2`,
            type: 'recommendation',
            title: 'Improve Diversification',
            description: 'Your portfolio shows concentration risk. Consider adding holdings from different sectors.',
            confidence: 0.85,
            priority: 'medium',
            actionable: true,
            action: 'Add diversified holdings',
            createdAt: new Date().toISOString(),
            dismissed: false,
        });
    }

    // Tax efficiency insights
    const losers = portfolio.holdings.filter(h =>
        (h.shares * h.currentPrice) < (h.shares * h.avgPrice)
    );

    if (losers.length > 0) {
        insights.push({
            id: `insight-${Date.now()}-3`,
            type: 'opportunity',
            title: 'Tax-Loss Harvesting Opportunity',
            description: `You have ${losers.length} positions with unrealized losses. Consider tax-loss harvesting to offset gains.`,
            confidence: 0.95,
            priority: 'high',
            actionable: true,
            action: 'View tax harvest opportunities',
            createdAt: new Date().toISOString(),
            dismissed: false,
        });
    }

    // Trend insights
    const totalGain = portfolio.totalValue - portfolio.holdings.reduce(
        (sum, h) => sum + (h.shares * h.avgPrice),
        0
    );
    const gainPercent = (totalGain / portfolio.totalValue) * 100;

    if (gainPercent > 10) {
        insights.push({
            id: `insight-${Date.now()}-4`,
            type: 'trend',
            title: 'Strong Portfolio Performance',
            description: `Your portfolio is up ${gainPercent.toFixed(1)}%. Consider rebalancing to lock in gains.`,
            confidence: 0.8,
            priority: 'medium',
            actionable: true,
            action: 'Review rebalancing options',
            createdAt: new Date().toISOString(),
            dismissed: false,
        });
    }

    return insights;
};

/**
 * Get health score color
 */
export const getHealthScoreColor = (score: number): string => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-blue-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-red-400';
};

/**
 * Get health score label
 */
export const getHealthScoreLabel = (score: number): string => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
};
