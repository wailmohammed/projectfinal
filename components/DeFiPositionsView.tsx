import React, { useState, useEffect } from 'react';
import { Layers, TrendingUp, DollarSign, ExternalLink, RefreshCw } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface DeFiPosition {
    id: string;
    protocol: string;
    chain: string;
    type: 'staking' | 'liquidity_pool' | 'lending' | 'farming';
    assets: Array<{ symbol: string; amount: number; value: number }>;
    total_value: number;
    apy: number;
    pending_rewards: number;
}

export default function DeFiPositionsView() {
    const [positions, setPositions] = useState<DeFiPosition[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadPositions();
    }, []);

    const loadPositions = async () => {
        try {
            // In a real app, we'd iterate through all wallets or have an aggregated endpoint
            // For now, we'll assume we fetch for the first wallet or a summary
            const wallets = await dbAPI.crypto.listWallets();
            if (wallets.length > 0) {
                const data = await dbAPI.crypto.getDeFiPositions(wallets[0].id);
                setPositions(data);
            }
        } catch (error) {
            console.error('Failed to load DeFi positions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadPositions();
        setRefreshing(false);
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'liquidity_pool': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'staking': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
            case 'lending': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'farming': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
        }
    };

    if (loading) {
        return <div className="p-6 text-center">Loading DeFi positions...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        DeFi Positions
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Track your liquidity pools, staking, and yield farming
                    </p>
                </div>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="p-2 text-gray-600 hover:text-blue-600 transition-colors"
                >
                    <RefreshCw className={`w-6 h-6 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {positions.map((position) => (
                    <div key={position.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-3">
                                <Layers className="w-8 h-8 text-blue-600" />
                                <div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white">
                                        {position.protocol}
                                    </h3>
                                    <span className="text-xs text-gray-500 uppercase">{position.chain}</span>
                                </div>
                            </div>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(position.type)}`}>
                                {position.type.replace('_', ' ')}
                            </span>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Total Value</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    ${position.total_value.toLocaleString()}
                                </p>
                            </div>

                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">APY</p>
                                    <div className="flex items-center space-x-1 text-green-600 font-semibold">
                                        <TrendingUp className="w-4 h-4" />
                                        <span>{position.apy.toFixed(2)}%</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Pending Rewards</p>
                                    <p className="font-semibold text-yellow-600">
                                        ${position.pending_rewards.toFixed(2)}
                                    </p>
                                </div>
                            </div>

                            <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
                                <p className="text-xs text-gray-500 mb-2">Assets</p>
                                <div className="space-y-2">
                                    {position.assets.map((asset) => (
                                        <div key={asset.symbol} className="flex justify-between text-sm">
                                            <span className="text-gray-700 dark:text-gray-300">
                                                {asset.amount} {asset.symbol}
                                            </span>
                                            <span className="text-gray-500">
                                                ${asset.value.toLocaleString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {positions.length === 0 && (
                <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700">
                    <Layers className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">No DeFi positions found</p>
                    <p className="text-sm text-gray-500 mt-1">Connect a wallet with active positions to see them here</p>
                </div>
            )}
        </div>
    );
}
