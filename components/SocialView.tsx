import React, { useMemo, useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Users, Download, Shield, Info, Trophy, RefreshCw } from 'lucide-react';
import { compareToPeers, generateLeaderboard } from '../utils/socialComparison';
import PeerComparisonCard from './PeerComparisonCard';
import LeaderboardTable from './LeaderboardTable';
import dbAPI from '../services/dbAPI';

const SocialView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [leaderboardPeriod, setLeaderboardPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time'>('monthly');
    const [privacySettings, setPrivacySettings] = useState({
        sharePortfolio: true,
        showOnLeaderboard: true,
        anonymousMode: false,
        allowComparisons: true,
    });
    const [leaderboardData, setLeaderboardData] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadLeaderboard();
    }, [leaderboardPeriod]);

    const loadLeaderboard = async () => {
        try {
            setLoading(true);
            const data = await dbAPI.social.getLeaderboard(leaderboardPeriod);
            setLeaderboardData(data);
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
        } finally {
            setLoading(false);
        }
    };

    // Get peer comparisons
    const comparisons = useMemo(() => {
        return compareToPeers(activePortfolio);
    }, [activePortfolio]);

    // Get leaderboard (fallback to local generation if API fails or for demo)
    const leaderboard = useMemo(() => {
        if (leaderboardData) return leaderboardData;
        return generateLeaderboard(leaderboardPeriod);
    }, [leaderboardPeriod, leaderboardData]);

    const handleExport = () => {
        const headers = ['Rank,Username,Return,Sharpe,Volatility,Streak'];
        const rows = leaderboard.map((entry: any) =>
            `${entry.rank},${entry.username},${entry.return},${entry.sharpe},${entry.volatility},${entry.streak}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `social_comparison_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-500" />
                        Social Comparison
                    </h1>
                    <p className="text-slate-400 mt-1">Compare your portfolio performance with peers</p>
                </div>
                <button
                    onClick={handleExport}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                >
                    <Download className="w-4 h-4" />
                    Export Report
                </button>
            </div>

            {/* Privacy Banner */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                        <h3 className="text-sm font-bold text-blue-400 mb-1">Privacy Protected</h3>
                        <p className="text-xs text-blue-300 mb-3">
                            All comparisons are anonymous and aggregated. Your personal information is never shared with other users.
                            You can control your privacy settings below.
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                { key: 'sharePortfolio', label: 'Share Portfolio' },
                                { key: 'showOnLeaderboard', label: 'Show on Leaderboard' },
                                { key: 'anonymousMode', label: 'Anonymous Mode' },
                                { key: 'allowComparisons', label: 'Allow Comparisons' },
                            ].map((setting) => (
                                <label key={setting.key} className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={privacySettings[setting.key as keyof typeof privacySettings]}
                                        onChange={(e) =>
                                            setPrivacySettings((prev) => ({
                                                ...prev,
                                                [setting.key]: e.target.checked,
                                            }))
                                        }
                                        className="w-4 h-4 rounded border-blue-500/30 bg-slate-900 text-blue-500 focus:ring-2 focus:ring-blue-500"
                                    />
                                    <span className="text-xs text-blue-300">{setting.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Peer Comparisons */}
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Peer Comparison</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {comparisons.map((comparison) => (
                        <PeerComparisonCard key={comparison.metric} comparison={comparison} />
                    ))}
                </div>
            </div>

            {/* Leaderboard */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Trophy className="w-6 h-6 text-yellow-400" />
                        Leaderboard
                    </h2>
                    <div className="flex gap-2">
                        {[
                            { id: 'daily', label: 'Daily' },
                            { id: 'weekly', label: 'Weekly' },
                            { id: 'monthly', label: 'Monthly' },
                            { id: 'yearly', label: 'Yearly' },
                            { id: 'all-time', label: 'All Time' },
                        ].map((period) => (
                            <button
                                key={period.id}
                                onClick={() => setLeaderboardPeriod(period.id as any)}
                                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${leaderboardPeriod === period.id
                                    ? 'bg-blue-600 text-slate-900 dark:text-white shadow-lg shadow-blue-600/20'
                                    : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                    }`}
                            >
                                {period.label}
                            </button>
                        ))}
                    </div>
                </div>

                <LeaderboardTable entries={leaderboard.entries.slice(0, 20)} highlightUser={true} />

                {leaderboard.yourEntry && leaderboard.yourEntry.rank > 20 && (
                    <div className="mt-4">
                        <div className="text-sm text-slate-400 mb-2">Your Position:</div>
                        <LeaderboardTable entries={[leaderboard.yourEntry]} highlightUser={true} />
                    </div>
                )}

                <div className="text-xs text-slate-500 text-center mt-4">
                    Last updated: {new Date(leaderboard.lastUpdated).toLocaleString()}
                </div>
            </div>

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Understanding Social Comparison</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-blue-400 font-bold mb-2">📊 Percentile Ranking</div>
                        <p>
                            Your percentile shows what percentage of peers you outperform. For example, 75th percentile means
                            you're performing better than 75% of peers.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">🏆 Leaderboards</div>
                        <p>
                            Leaderboards rank investors by portfolio return over different time periods. Your rank may change
                            as market conditions and portfolio performance fluctuate.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">🔒 Privacy First</div>
                        <p>
                            All data is anonymized and aggregated. You control what information is shared. Anonymous mode
                            hides your username from leaderboards while still allowing comparisons.
                        </p>
                    </div>
                </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-amber-400 mb-1">Important Disclaimer</h3>
                        <p className="text-xs text-amber-300">
                            Social comparisons are for informational and motivational purposes only. Past performance does not
                            guarantee future results. Every investor's situation, goals, and risk tolerance are unique. Do not
                            make investment decisions based solely on peer comparisons.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SocialView;
