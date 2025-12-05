import React, { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import dbAPI from '../services/dbAPI';
import { subscribeToAchievements } from '../services/websocket';
import { Trophy, Award, TrendingUp, Users, Target, RefreshCw } from 'lucide-react';
import AchievementBadge from './AchievementBadge';
import { AchievementEngine } from '../utils/achievementEngine';

const AchievementsView: React.FC = () => {
    const [achievements, setAchievements] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');

    useEffect(() => {
        loadAchievements();

        const unsubscribe = subscribeToAchievements((data) => {
            // showToast(`🏆 ${data.name} unlocked!`); // Assuming showToast is available or we can add a simple alert/notification
            loadAchievements();
        });

        return () => unsubscribe();
    }, []);

    const loadAchievements = async () => {
        try {
            setLoading(true);
            const data = await dbAPI.achievements.getHistory();
            // If data is empty (first time), we might want to load default achievements or handle it.
            // For now, assume API returns the full list of achievements with their status.
            setAchievements(data);
        } catch (error) {
            console.error('Failed to load achievements:', error);
        } finally {
            setLoading(false);
        }
    };

    const categories = [
        { id: 'all', label: 'All', icon: Trophy },
        { id: 'portfolio', label: 'Portfolio', icon: TrendingUp },
        { id: 'dividend', label: 'Dividends', icon: Award },
        { id: 'streak', label: 'Streaks', icon: Target },
        { id: 'diversification', label: 'Diversification', icon: Users },
    ];

    const filteredAchievements = selectedCategory === 'all'
        ? achievements
        : AchievementEngine.getByCategory(achievements, selectedCategory);

    const unlockedCount = AchievementEngine.getUnlockedCount(achievements);
    const totalCount = achievements.length;
    const completionPercentage = totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0;

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <RefreshCw className="w-12 h-12 text-brand-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Achievements</h1>
                    <p className="text-slate-400 mt-1">Track your investing milestones</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                    <div className="text-center">
                        <div className="text-3xl font-bold text-brand-400">{unlockedCount}/{totalCount}</div>
                        <div className="text-xs text-slate-500 uppercase tracking-wider mt-1">Unlocked</div>
                        <div className="mt-2 w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-brand-500 transition-all duration-500"
                                style={{ width: `${completionPercentage}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 overflow-x-auto pb-2">
                {categories.map(cat => {
                    const Icon = cat.icon;
                    return (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${selectedCategory === cat.id
                                ? 'bg-brand-600 text-slate-900 dark:text-white shadow-lg shadow-brand-600/20'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                            {cat.label}
                        </button>
                    );
                })}
            </div>

            {/* Achievements Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {filteredAchievements.map(achievement => (
                    <AchievementBadge
                        key={achievement.id}
                        achievement={achievement}
                        size="md"
                        showProgress={true}
                    />
                ))}
            </div>

            {filteredAchievements.length === 0 && (
                <div className="text-center py-12">
                    <Trophy className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <p className="text-slate-500">No achievements in this category yet</p>
                </div>
            )}

            {/* Achievement Tips */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5 text-brand-500" />
                    Next Achievements
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {['portfolio', 'dividend', 'diversification'].map(category => {
                        const next = AchievementEngine.getNextInCategory(achievements, category);
                        if (!next) return null;

                        return (
                            <div key={category} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                                <div className="flex items-start gap-3">
                                    <span className="text-2xl">{next.icon}</span>
                                    <div className="flex-1">
                                        <div className="font-bold text-slate-900 dark:text-white text-sm">{next.name}</div>
                                        <div className="text-xs text-slate-500 mt-1">{next.description}</div>
                                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                            <span>{next.progress.toLocaleString()}</span>
                                            <span>/</span>
                                            <span>{next.threshold.toLocaleString()}</span>
                                        </div>
                                        <div className="mt-2 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-brand-500 transition-all duration-500"
                                                style={{ width: `${Math.min(100, (next.progress / next.threshold) * 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default AchievementsView;
