import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, PieChart, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface PropertyAnalytics {
    total_value: number;
    total_equity: number;
    total_cash_flow: number;
    avg_cap_rate: number;
    portfolio_distribution: Array<{ type: string; value: number }>;
    monthly_performance: Array<{ month: string; revenue: number; expenses: number }>;
}

export default function PropertyAnalyticsView() {
    const [data, setData] = useState<PropertyAnalytics | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAnalytics();
    }, []);

    const loadAnalytics = async () => {
        try {
            const analytics = await dbAPI.realEstate.getPortfolioAnalytics();
            setData(analytics);
        } catch (error) {
            console.error('Failed to load property analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    if (loading) {
        return <div className="p-6 text-center">Loading analytics...</div>;
    }

    if (!data) {
        return <div className="p-6 text-center">No analytics data available</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Property Analytics
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Deep dive into your real estate performance
                    </p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500">Total Equity</p>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                ${data.total_equity.toLocaleString()}
                            </h3>
                        </div>
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                            <DollarSign className="w-6 h-6 text-green-600" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-center text-sm text-green-600">
                        <ArrowUpRight className="w-4 h-4 mr-1" />
                        <span>+5.2% this month</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500">Monthly Cash Flow</p>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                ${data.total_cash_flow.toLocaleString()}
                            </h3>
                        </div>
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                            <TrendingUp className="w-6 h-6 text-blue-600" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-center text-sm text-gray-500">
                        <span>Net after expenses</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500">Avg Cap Rate</p>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                {data.avg_cap_rate.toFixed(2)}%
                            </h3>
                        </div>
                        <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                            <BarChart3 className="w-6 h-6 text-purple-600" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-center text-sm text-gray-500">
                        <span>Portfolio average</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500">Total Value</p>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                ${data.total_value.toLocaleString()}
                            </h3>
                        </div>
                        <div className="p-2 bg-orange-100 dark:bg-orange-900/20 rounded-lg">
                            <PieChart className="w-6 h-6 text-orange-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue vs Expenses */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                        Revenue vs Expenses
                    </h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data.monthly_performance}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '0.5rem', color: '#fff' }}
                                />
                                <Bar dataKey="revenue" fill="#10B981" name="Revenue" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="expenses" fill="#EF4444" name="Expenses" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Portfolio Distribution */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                        Portfolio Distribution
                    </h3>
                    <div className="h-80 flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsPie>
                                <Pie
                                    data={data.portfolio_distribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data.portfolio_distribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </RechartsPie>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center space-x-6 mt-4">
                        {data.portfolio_distribution.map((entry, index) => (
                            <div key={entry.type} className="flex items-center text-sm">
                                <div
                                    className="w-3 h-3 rounded-full mr-2"
                                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                />
                                <span className="text-gray-600 dark:text-gray-400 capitalize">
                                    {entry.type.replace('_', ' ')}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
