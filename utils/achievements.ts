// Achievement Types and Interfaces
export interface Achievement {
    id: string;
    code: string;
    name: string;
    description: string;
    icon: string;
    category: 'portfolio' | 'dividend' | 'streak' | 'social' | 'diversification';
    tier: 'bronze' | 'silver' | 'gold' | 'platinum';
    threshold: number;
    unlocked: boolean;
    unlockedAt?: string;
    progress: number;
}

export const ACHIEVEMENT_DEFINITIONS: Omit<Achievement, 'unlocked' | 'unlockedAt' | 'progress'>[] = [
    // Portfolio Value Achievements
    { id: 'portfolio_10k', code: 'portfolio_10k', name: 'Five Figures', description: 'Portfolio reached $10,000', icon: '💰', category: 'portfolio', tier: 'bronze', threshold: 10000 },
    { id: 'portfolio_50k', code: 'portfolio_50k', name: 'Growing Wealth', description: 'Portfolio reached $50,000', icon: '💎', category: 'portfolio', tier: 'silver', threshold: 50000 },
    { id: 'portfolio_100k', code: 'portfolio_100k', name: 'Six Figures', description: 'Portfolio reached $100,000', icon: '👑', category: 'portfolio', tier: 'gold', threshold: 100000 },
    { id: 'portfolio_500k', code: 'portfolio_500k', name: 'Half Million', description: 'Portfolio reached $500,000', icon: '🏆', category: 'portfolio', tier: 'platinum', threshold: 500000 },
    { id: 'portfolio_1m', code: 'portfolio_1m', name: 'Millionaire', description: 'Portfolio reached $1,000,000', icon: '🌟', category: 'portfolio', tier: 'platinum', threshold: 1000000 },

    // Transaction Achievements
    { id: 'first_investment', code: 'first_investment', name: 'First Steps', description: 'Made your first investment', icon: '🎯', category: 'portfolio', tier: 'bronze', threshold: 1 },
    { id: '10_transactions', code: '10_transactions', name: 'Getting Started', description: 'Completed 10 transactions', icon: '📊', category: 'portfolio', tier: 'bronze', threshold: 10 },
    { id: '50_transactions', code: '50_transactions', name: 'Active Trader', description: 'Completed 50 transactions', icon: '📈', category: 'portfolio', tier: 'silver', threshold: 50 },
    { id: '100_transactions', code: '100_transactions', name: 'Trading Pro', description: 'Completed 100 transactions', icon: '🚀', category: 'portfolio', tier: 'gold', threshold: 100 },

    // Dividend Income Achievements
    { id: 'dividend_100', code: 'dividend_100', name: 'Income Starter', description: 'Earned $100 in annual dividends', icon: '💵', category: 'dividend', tier: 'bronze', threshold: 100 },
    { id: 'dividend_1k', code: 'dividend_1k', name: 'Income Builder', description: 'Earned $1,000 in annual dividends', icon: '💸', category: 'dividend', tier: 'silver', threshold: 1000 },
    { id: 'dividend_10k', code: 'dividend_10k', name: 'Income Master', description: 'Earned $10,000 in annual dividends', icon: '🏆', category: 'dividend', tier: 'gold', threshold: 10000 },
    { id: 'dividend_50k', code: 'dividend_50k', name: 'Income Legend', description: 'Earned $50,000 in annual dividends', icon: '💰', category: 'dividend', tier: 'platinum', threshold: 50000 },

    // Streak Achievements
    { id: 'streak_7', code: 'streak_7', name: 'Week Warrior', description: 'Logged in 7 days in a row', icon: '🔥', category: 'streak', tier: 'bronze', threshold: 7 },
    { id: 'streak_30', code: 'streak_30', name: 'Monthly Master', description: 'Logged in 30 days in a row', icon: '⚡', category: 'streak', tier: 'silver', threshold: 30 },
    { id: 'streak_100', code: 'streak_100', name: 'Century Club', description: 'Logged in 100 days in a row', icon: '💯', category: 'streak', tier: 'gold', threshold: 100 },
    { id: 'streak_365', code: 'streak_365', name: 'Year Round', description: 'Logged in 365 days in a row', icon: '🌟', category: 'streak', tier: 'platinum', threshold: 365 },

    // Diversification Achievements
    { id: 'diversified_10', code: 'diversified_10', name: 'Diversified', description: 'Own 10 different holdings', icon: '🌟', category: 'diversification', tier: 'bronze', threshold: 10 },
    { id: 'diversified_25', code: 'diversified_25', name: 'Well Diversified', description: 'Own 25 different holdings', icon: '✨', category: 'diversification', tier: 'silver', threshold: 25 },
    { id: 'diversified_50', code: 'diversified_50', name: 'Highly Diversified', description: 'Own 50 different holdings', icon: '🌈', category: 'diversification', tier: 'gold', threshold: 50 },
    { id: 'diversified_100', code: 'diversified_100', name: 'Master Diversifier', description: 'Own 100 different holdings', icon: '🎨', category: 'diversification', tier: 'platinum', threshold: 100 },

    // Special Achievements
    { id: 'dividend_aristocrat', code: 'dividend_aristocrat', name: 'Aristocrat Collector', description: 'Own 5 dividend aristocrats', icon: '🎖️', category: 'dividend', tier: 'gold', threshold: 5 },
    { id: 'dividend_king', code: 'dividend_king', name: 'King Collector', description: 'Own 3 dividend kings', icon: '👑', category: 'dividend', tier: 'platinum', threshold: 3 },
];

export const getTierColor = (tier: string) => {
    switch (tier) {
        case 'bronze': return { bg: 'bg-amber-900/20', border: 'border-amber-700/50', text: 'text-amber-400', glow: 'shadow-amber-500/20' };
        case 'silver': return { bg: 'bg-slate-700/20', border: 'border-slate-500/50', text: 'text-slate-300', glow: 'shadow-slate-400/20' };
        case 'gold': return { bg: 'bg-yellow-900/20', border: 'border-yellow-600/50', text: 'text-yellow-400', glow: 'shadow-yellow-500/20' };
        case 'platinum': return { bg: 'bg-purple-900/20', border: 'border-purple-600/50', text: 'text-purple-400', glow: 'shadow-purple-500/20' };
        default: return { bg: 'bg-slate-800/20', border: 'border-slate-700/50', text: 'text-slate-400', glow: 'shadow-slate-500/20' };
    }
};

export const getCategoryIcon = (category: string) => {
    switch (category) {
        case 'portfolio': return '💼';
        case 'dividend': return '💰';
        case 'streak': return '🔥';
        case 'social': return '👥';
        case 'diversification': return '🌈';
        default: return '⭐';
    }
};
