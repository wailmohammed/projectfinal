import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, DollarSign, Target, ArrowUp, ArrowDown, Loader2 } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface AnalyticsDashboardProps {
    className?: string;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ className = '' }) => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [timeRange, setTimeRange] = useState(30);

    useEffect(() => {
        fetchAnalytics();
    }, [timeRange]);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const response = await fetch(`/api/analytics/dashboard?days=${timeRange}`);
            const result = await response.json();
            setData(result);
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="text-center text-slate-400 py-12">
                Failed to load analytics data
            </div>
        );
    }

    const { revenue, users, conversions } = data;

    const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe'];

    return (
        <div className={`space-y-6 ${className}`}>
            {/* Time Range Selector */}
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Analytics Dashboard</h2>
                <div className="flex gap-2">
                    {[7, 30, 90].map(days => (
                        <button
                            key={days}
                            onClick={() => setTimeRange(days)}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${timeRange === days
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                }`}
                        >
                            {days}D
                        </button>
                    ))}
                </div>
            </div>

            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Revenue */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-slate-400 text-sm">Total Revenue</div>
                        <DollarSign className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                        ${revenue.total_revenue.toFixed(2)}
                    </div>
                    <div className={`flex items-center gap-1 text-sm ${revenue.revenue_growth_percent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {revenue.revenue_growth_percent >= 0 ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                        {Math.abs(revenue.revenue_growth_percent)}% vs last month
                    </div>
                </div>

                {/* Total Users */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-slate-400 text-sm">Total Users</div>
                        <Users className="w-5 h-5 text-blue-500" />
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                        {users.total_users.toLocaleString()}
                    </div>
                    <div className={`flex items-center gap-1 text-sm ${users.growth_percent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {users.growth_percent >= 0 ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                        {Math.abs(users.growth_percent)}% growth
                    </div>
                </div>

                {/* Conversion Rate */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-slate-400 text-sm">Conversion Rate</div>
                        <Target className="w-5 h-5 text-purple-500" />
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                        {conversions.conversion_rate}%
                    </div>
                    <div className="text-sm text-slate-400">
                        {conversions.paying_users} paying users
                    </div>
                </div>

                {/* ARPU */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-slate-400 text-sm">ARPU</div>
                        <TrendingUp className="w-5 h-5 text-amber-500" />
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                        ${conversions.arpu.toFixed(2)}
                    </div>
                    <div className="text-sm text-slate-400">
                        Avg revenue per user
                    </div>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Revenue Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={revenue.daily_data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                labelStyle={{ color: '#f1f5f9' }}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name="Revenue ($)" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* User Signups Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">User Signups</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={users.daily_signups}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                            <YAxis stroke="#94a3b8" fontSize={12} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                labelStyle={{ color: '#f1f5f9' }}
                            />
                            <Legend />
                            <Bar dataKey="signups" fill="#3b82f6" name="New Signups" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Plan Distribution */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Plan Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={users.plan_distribution}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ plan, percentage }) => `${plan}: ${percentage}%`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="count"
                            >
                                {users.plan_distribution.map((entry: any, index: number) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Conversion Funnel */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Conversion Funnel</h3>
                    <div className="space-y-4">
                        {[
                            { label: 'Signups', value: conversions.funnel.signups, percent: 100 },
                            { label: 'Created Portfolio', value: conversions.funnel.created_portfolio, percent: conversions.funnel_percentages.signup_to_portfolio },
                            { label: 'Connected Broker', value: conversions.funnel.connected_broker, percent: conversions.funnel_percentages.portfolio_to_broker },
                            { label: 'Upgraded', value: conversions.funnel.upgraded, percent: conversions.funnel_percentages.broker_to_upgrade }
                        ].map((step, index) => (
                            <div key={index}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-slate-300">{step.label}</span>
                                    <span className="text-white font-bold">{step.value} ({step.percent}%)</span>
                                </div>
                                <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-brand-600 to-purple-600 h-full transition-all duration-500"
                                        style={{ width: `${step.percent}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsDashboard;
