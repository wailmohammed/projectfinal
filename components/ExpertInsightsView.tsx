import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, ThumbsUp, MessageCircle, Star, Filter } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface ExpertProfile {
    id: string;
    verified: boolean;
    expertise_areas: string[];
    bio: string;
    rating: number;
    total_followers: number;
    total_insights: number;
}

interface Insight {
    id: string;
    expert_id: string;
    title: string;
    content: string;
    symbols: string[];
    category: string;
    premium: boolean;
    price: number;
    views: number;
    likes: number;
    comments_count: number;
    published_at: string;
}

export default function ExpertInsightsView() {
    const [insights, setInsights] = useState<Insight[]>([]);
    const [experts, setExperts] = useState<ExpertProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'feed' | 'experts'>('feed');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');

    useEffect(() => {
        loadData();
    }, [activeTab, categoryFilter]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'feed') {
                const params = categoryFilter !== 'all' ? { category: categoryFilter } : {};
                const data = await dbAPI.experts.getInsightsFeed(params);
                setInsights(data);
            } else {
                const data = await dbAPI.experts.listExperts();
                setExperts(data);
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async (insightId: string) => {
        try {
            await dbAPI.experts.likeInsight(insightId);
            loadData(); // Refresh to show updated like count
        } catch (error) {
            console.error('Failed to like insight:', error);
        }
    };

    const handleFollowExpert = async (expertId: string) => {
        try {
            await dbAPI.experts.followExpert(expertId);
            loadData(); // Refresh to show updated follower count
        } catch (error) {
            console.error('Failed to follow expert:', error);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Expert Insights
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Learn from verified investment professionals
                    </p>
                </div>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    Become an Expert
                </button>
            </div>

            {/* Tabs */}
            <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
                <button
                    onClick={() => setActiveTab('feed')}
                    className={`px-4 py-2 font-medium transition-colors ${activeTab === 'feed'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Insights Feed
                </button>
                <button
                    onClick={() => setActiveTab('experts')}
                    className={`px-4 py-2 font-medium transition-colors ${activeTab === 'experts'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    Top Experts
                </button>
            </div>

            {/* Filters */}
            {activeTab === 'feed' && (
                <div className="flex items-center space-x-4">
                    <Filter className="w-5 h-5 text-gray-600" />
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    >
                        <option value="all">All Categories</option>
                        <option value="analysis">Analysis</option>
                        <option value="trade_idea">Trade Ideas</option>
                        <option value="market_outlook">Market Outlook</option>
                        <option value="education">Education</option>
                    </select>
                </div>
            )}

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : activeTab === 'feed' ? (
                <div className="space-y-4">
                    {insights.map((insight) => (
                        <div
                            key={insight.id}
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
                        >
                            {/* Insight Header */}
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                                        {insight.title}
                                    </h3>
                                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                                        <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded">
                                            {insight.category}
                                        </span>
                                        {insight.symbols.map((symbol) => (
                                            <span key={symbol} className="font-mono font-semibold">
                                                ${symbol}
                                            </span>
                                        ))}
                                        <span>{new Date(insight.published_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                {insight.premium && (
                                    <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-full text-sm font-medium">
                                        Premium ${insight.price}
                                    </span>
                                )}
                            </div>

                            {/* Insight Content */}
                            <p className="text-gray-700 dark:text-gray-300 mb-4 line-clamp-3">
                                {insight.content}
                            </p>

                            {/* Insight Actions */}
                            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex items-center space-x-6 text-sm text-gray-600 dark:text-gray-400">
                                    <button
                                        onClick={() => handleLike(insight.id)}
                                        className="flex items-center space-x-2 hover:text-blue-600 transition-colors"
                                    >
                                        <ThumbsUp className="w-4 h-4" />
                                        <span>{insight.likes}</span>
                                    </button>
                                    <div className="flex items-center space-x-2">
                                        <MessageCircle className="w-4 h-4" />
                                        <span>{insight.comments_count}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <TrendingUp className="w-4 h-4" />
                                        <span>{insight.views} views</span>
                                    </div>
                                </div>
                                <button className="px-4 py-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                                    Read More
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {experts.map((expert) => (
                        <div
                            key={expert.id}
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
                        >
                            {/* Expert Header */}
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center space-x-3">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                                        {expert.bio.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900 dark:text-white">
                                            Expert #{expert.id.slice(0, 8)}
                                        </h3>
                                        {expert.verified && (
                                            <span className="text-xs text-blue-600 flex items-center">
                                                <Star className="w-3 h-3 mr-1 fill-current" />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-center text-yellow-500">
                                        <Star className="w-4 h-4 fill-current" />
                                        <span className="ml-1 font-semibold">{expert.rating.toFixed(1)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Expert Bio */}
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                                {expert.bio}
                            </p>

                            {/* Expertise Areas */}
                            <div className="flex flex-wrap gap-2 mb-4">
                                {expert.expertise_areas.map((area) => (
                                    <span
                                        key={area}
                                        className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs"
                                    >
                                        {area}
                                    </span>
                                ))}
                            </div>

                            {/* Expert Stats */}
                            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-4">
                                <div className="flex items-center">
                                    <Users className="w-4 h-4 mr-1" />
                                    <span>{expert.total_followers} followers</span>
                                </div>
                                <div>{expert.total_insights} insights</div>
                            </div>

                            {/* Follow Button */}
                            <button
                                onClick={() => handleFollowExpert(expert.id)}
                                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Follow
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
