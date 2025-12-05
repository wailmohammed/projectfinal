import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Activity, Trophy, Play } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface SimulatorPortfolio {
    id: string;
    name: string;
    starting_cash: number;
    current_cash: number;
    total_value: number;
    total_return: number;
    total_return_pct: number;
    created_at: string;
}

interface SimulatorHolding {
    symbol: string;
    shares: number;
    avg_cost: number;
    current_price: number;
    current_value: number;
    unrealized_gain: number;
    unrealized_gain_pct: number;
}

interface LeaderboardEntry {
    rank: number;
    username: string;
    final_value: number;
    final_return_pct: number;
}

export default function SimulatorView() {
    const [portfolios, setPortfolios] = useState<SimulatorPortfolio[]>([]);
    const [selectedPortfolio, setSelectedPortfolio] = useState<string | null>(null);
    const [holdings, setHoldings] = useState<SimulatorHolding[]>([]);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'portfolio' | 'leaderboard'>('portfolio');
    const [showTradeModal, setShowTradeModal] = useState(false);
    const [tradeForm, setTradeForm] = useState({
        symbol: '',
        action: 'BUY',
        shares: 0,
        price: 0
    });

    useEffect(() => {
        loadPortfolios();
        loadLeaderboard();
    }, []);

    useEffect(() => {
        if (selectedPortfolio) {
            loadHoldings(selectedPortfolio);
        }
    }, [selectedPortfolio]);

    const loadPortfolios = async () => {
        try {
            const data = await dbAPI.simulator.listPortfolios();
            setPortfolios(data);
            if (data.length > 0 && !selectedPortfolio) {
                setSelectedPortfolio(data[0].id);
            }
        } catch (error) {
            console.error('Failed to load portfolios:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadHoldings = async (portfolioId: string) => {
        try {
            const data = await dbAPI.simulator.getHoldings(portfolioId);
            setHoldings(data);
        } catch (error) {
            console.error('Failed to load holdings:', error);
        }
    };

    const loadLeaderboard = async () => {
        try {
            const data = await dbAPI.simulator.getLeaderboard();
            setLeaderboard(data);
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
        }
    };

    const handleTrade = async () => {
        if (!selectedPortfolio) return;

        try {
            await dbAPI.simulator.executeTrade(selectedPortfolio, tradeForm);
            setShowTradeModal(false);
            setTradeForm({ symbol: '', action: 'BUY', shares: 0, price: 0 });
            await loadPortfolios();
            await loadHoldings(selectedPortfolio);
            alert('Trade executed successfully!');
        } catch (error) {
            console.error('Failed to execute trade:', error);
            alert('Failed to execute trade');
        }
    };

    const currentPortfolio = portfolios.find(p => p.id === selectedPortfolio);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Investment Simulator
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Practice trading with virtual money
                    </p>
                </div>
                <button
                    onClick={() => setShowTradeModal(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Play className="w-5 h-5" />
                    <span>Execute Trade</span>
                </button>
            </div>

            {/* Tabs */}
            <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
                <button
                    onClick={() => setActiveTab('portfolio')}
                    className={`px-4 py-2 font-medium transition-colors ${activeTab === 'portfolio'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}
                >
                    My Portfolio
                </button>
                <button
                    onClick={() => setActiveTab('leaderboard')}
                    className={`px-4 py-2 font-medium transition-colors ${activeTab === 'leaderboard'
                            ? 'text-blue-600 border-b-2 border-blue-600'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}
                >
                    Leaderboard
                </button>
            </div>

            {activeTab === 'portfolio' ? (
                <>
                    {/* Portfolio Stats */}
                    {currentPortfolio && (
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Value</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                            ${currentPortfolio.total_value.toLocaleString()}
                                        </p>
                                    </div>
                                    <DollarSign className="w-10 h-10 text-green-600" />
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Cash</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                            ${currentPortfolio.current_cash.toLocaleString()}
                                        </p>
                                    </div>
                                    <DollarSign className="w-10 h-10 text-blue-600" />
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Return</p>
                                        <p className={`text-2xl font-bold mt-1 ${currentPortfolio.total_return >= 0 ? 'text-green-600' : 'text-red-600'
                                            }`}>
                                            {currentPortfolio.total_return >= 0 ? '+' : ''}
                                            ${currentPortfolio.total_return.toLocaleString()}
                                        </p>
                                    </div>
                                    {currentPortfolio.total_return >= 0 ? (
                                        <TrendingUp className="w-10 h-10 text-green-600" />
                                    ) : (
                                        <TrendingDown className="w-10 h-10 text-red-600" />
                                    )}
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Return %</p>
                                        <p className={`text-2xl font-bold mt-1 ${currentPortfolio.total_return_pct >= 0 ? 'text-green-600' : 'text-red-600'
                                            }`}>
                                            {currentPortfolio.total_return_pct >= 0 ? '+' : ''}
                                            {currentPortfolio.total_return_pct.toFixed(2)}%
                                        </p>
                                    </div>
                                    <Activity className="w-10 h-10 text-purple-600" />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Holdings Table */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                            Holdings
                        </h2>
                        {holdings.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-gray-700">
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Symbol
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Shares
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Avg Cost
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Current Price
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Value
                                            </th>
                                            <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Gain/Loss
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {holdings.map((holding) => (
                                            <tr
                                                key={holding.symbol}
                                                className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                                            >
                                                <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                                                    {holding.symbol}
                                                </td>
                                                <td className="py-3 px-4 text-right text-gray-900 dark:text-white">
                                                    {holding.shares}
                                                </td>
                                                <td className="py-3 px-4 text-right text-gray-900 dark:text-white">
                                                    ${holding.avg_cost.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-right text-gray-900 dark:text-white">
                                                    ${holding.current_price.toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-right font-semibold text-gray-900 dark:text-white">
                                                    ${holding.current_value.toLocaleString()}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className={holding.unrealized_gain >= 0 ? 'text-green-600' : 'text-red-600'}>
                                                        <p className="font-semibold">
                                                            {holding.unrealized_gain >= 0 ? '+' : ''}
                                                            ${holding.unrealized_gain.toLocaleString()}
                                                        </p>
                                                        <p className="text-sm">
                                                            {holding.unrealized_gain >= 0 ? '+' : ''}
                                                            {holding.unrealized_gain_pct.toFixed(2)}%
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-600 dark:text-gray-400">
                                <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>No holdings yet</p>
                                <button
                                    onClick={() => setShowTradeModal(true)}
                                    className="mt-4 text-blue-600 hover:text-blue-700"
                                >
                                    Execute your first trade
                                </button>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                    <div className="flex items-center space-x-3 mb-6">
                        <Trophy className="w-8 h-8 text-yellow-500" />
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                            Global Leaderboard
                        </h2>
                    </div>
                    <div className="space-y-3">
                        {leaderboard.map((entry) => (
                            <div
                                key={entry.rank}
                                className={`flex items-center justify-between p-4 rounded-lg ${entry.rank <= 3
                                        ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20'
                                        : 'bg-gray-50 dark:bg-gray-700'
                                    }`}
                            >
                                <div className="flex items-center space-x-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${entry.rank === 1 ? 'bg-yellow-500 text-white' :
                                            entry.rank === 2 ? 'bg-gray-400 text-white' :
                                                entry.rank === 3 ? 'bg-orange-600 text-white' :
                                                    'bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                                        }`}>
                                        {entry.rank}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900 dark:text-white">
                                            {entry.username}
                                        </p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            ${entry.final_value.toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                                <div className={`text-right font-bold ${entry.final_return_pct >= 0 ? 'text-green-600' : 'text-red-600'
                                    }`}>
                                    {entry.final_return_pct >= 0 ? '+' : ''}
                                    {entry.final_return_pct.toFixed(2)}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Trade Modal */}
            {showTradeModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                            Execute Trade
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Symbol
                                </label>
                                <input
                                    type="text"
                                    value={tradeForm.symbol}
                                    onChange={(e) => setTradeForm({ ...tradeForm, symbol: e.target.value.toUpperCase() })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                    placeholder="AAPL"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Action
                                </label>
                                <select
                                    value={tradeForm.action}
                                    onChange={(e) => setTradeForm({ ...tradeForm, action: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                >
                                    <option value="BUY">Buy</option>
                                    <option value="SELL">Sell</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Shares
                                </label>
                                <input
                                    type="number"
                                    value={tradeForm.shares}
                                    onChange={(e) => setTradeForm({ ...tradeForm, shares: parseFloat(e.target.value) })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                    min="0"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Price (optional)
                                </label>
                                <input
                                    type="number"
                                    value={tradeForm.price}
                                    onChange={(e) => setTradeForm({ ...tradeForm, price: parseFloat(e.target.value) })}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                    placeholder="Market price"
                                    step="0.01"
                                />
                            </div>
                        </div>
                        <div className="flex space-x-3 mt-6">
                            <button
                                onClick={() => setShowTradeModal(false)}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleTrade}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Execute
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
