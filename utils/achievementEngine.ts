import { Achievement, ACHIEVEMENT_DEFINITIONS } from './achievements';
import { Portfolio } from '../types';

export class AchievementEngine {
    /**
     * Check all achievements and return newly unlocked ones
     */
    static checkAchievements(
        portfolio: Portfolio,
        currentAchievements: Achievement[],
        stats: {
            totalTransactions: number;
            loginStreak: number;
            annualDividendIncome: number;
        }
    ): Achievement[] {
        const newlyUnlocked: Achievement[] = [];
        const portfolioValue = portfolio.totalValue;
        const holdingsCount = portfolio.holdings.length;

        // Count dividend aristocrats and kings
        const aristocrats = portfolio.holdings.filter(h => h.dividendGrowthYears && h.dividendGrowthYears >= 25).length;
        const kings = portfolio.holdings.filter(h => h.dividendGrowthYears && h.dividendGrowthYears >= 50).length;

        ACHIEVEMENT_DEFINITIONS.forEach(def => {
            // Check if already unlocked
            const existing = currentAchievements.find(a => a.code === def.code);
            if (existing?.unlocked) return;

            let shouldUnlock = false;
            let progress = 0;

            switch (def.code) {
                // Portfolio value achievements
                case 'portfolio_10k':
                case 'portfolio_50k':
                case 'portfolio_100k':
                case 'portfolio_500k':
                case 'portfolio_1m':
                    progress = portfolioValue;
                    shouldUnlock = portfolioValue >= def.threshold;
                    break;

                // Transaction achievements
                case 'first_investment':
                case '10_transactions':
                case '50_transactions':
                case '100_transactions':
                    progress = stats.totalTransactions;
                    shouldUnlock = stats.totalTransactions >= def.threshold;
                    break;

                // Dividend income achievements
                case 'dividend_100':
                case 'dividend_1k':
                case 'dividend_10k':
                case 'dividend_50k':
                    progress = stats.annualDividendIncome;
                    shouldUnlock = stats.annualDividendIncome >= def.threshold;
                    break;

                // Streak achievements
                case 'streak_7':
                case 'streak_30':
                case 'streak_100':
                case 'streak_365':
                    progress = stats.loginStreak;
                    shouldUnlock = stats.loginStreak >= def.threshold;
                    break;

                // Diversification achievements
                case 'diversified_10':
                case 'diversified_25':
                case 'diversified_50':
                case 'diversified_100':
                    progress = holdingsCount;
                    shouldUnlock = holdingsCount >= def.threshold;
                    break;

                // Special achievements
                case 'dividend_aristocrat':
                    progress = aristocrats;
                    shouldUnlock = aristocrats >= def.threshold;
                    break;

                case 'dividend_king':
                    progress = kings;
                    shouldUnlock = kings >= def.threshold;
                    break;
            }

            if (shouldUnlock) {
                newlyUnlocked.push({
                    ...def,
                    unlocked: true,
                    unlockedAt: new Date().toISOString(),
                    progress: def.threshold
                });
            } else if (existing) {
                // Update progress for existing achievement
                existing.progress = progress;
            }
        });

        return newlyUnlocked;
    }

    /**
     * Initialize achievements for a new user
     */
    static initializeAchievements(): Achievement[] {
        return ACHIEVEMENT_DEFINITIONS.map(def => ({
            ...def,
            unlocked: false,
            progress: 0
        }));
    }

    /**
     * Get achievement progress percentage
     */
    static getProgress(achievement: Achievement): number {
        if (achievement.unlocked) return 100;
        return Math.min(100, (achievement.progress / achievement.threshold) * 100);
    }

    /**
     * Get achievements by category
     */
    static getByCategory(achievements: Achievement[], category: string): Achievement[] {
        return achievements.filter(a => a.category === category);
    }

    /**
     * Get unlocked achievements count
     */
    static getUnlockedCount(achievements: Achievement[]): number {
        return achievements.filter(a => a.unlocked).length;
    }

    /**
     * Get next achievement to unlock in a category
     */
    static getNextInCategory(achievements: Achievement[], category: string): Achievement | null {
        const categoryAchievements = achievements
            .filter(a => a.category === category && !a.unlocked)
            .sort((a, b) => a.threshold - b.threshold);

        return categoryAchievements[0] || null;
    }
}
