import React, { useState, useEffect } from 'react';
import { Wallet, TrendingUp, DollarSign, RefreshCw, Plus, ExternalLink } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface CryptoWallet {
    id: string;
    wallet_address: string;
    blockchain: string;
    wallet_type: string;
    label: string;
    last_synced_at: string;
}

interface CryptoHolding {
    id: string;
    token_symbol: string;
    token_name: string;
    balance: number;
    usd_value: number;
    cost_basis: number;
}

interface CryptoAnalytics {
    total_value: number;
    total_wallets: number;
    unique_tokens: number;
    by_blockchain: Array<{ blockchain: string; value: number }>;
    top_holdings: Array<{ token_symbol: string; total_value: number }>;
    defi_value: number;
    defi_rewards: number;
}

export default function CryptoPortfolioView() {
    const [wallets, setWallets] = useState<CryptoWallet[]>([]);
    const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
    const [holdings, setHoldings] = useState<CryptoHolding[]>([]);
    const [analytics, setAnalytics] = useState<CryptoAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [showAddWallet, setShowAddWallet] = useState(false);

    useEffect(() => {
        loadWallets();
        loadAnalytics();
    }, []);

    useEffect(() => {
        if (selectedWallet) {
            loadHoldings(selectedWallet);
        }
    }, [selectedWallet]);

    const loadWallets = async () => {
        try {
            const data = await dbAPI.crypto.listWallets();
            setWallets(data);
            if (data.length > 0 && !selectedWallet) {
                setSelectedWallet(data[0].id);
            }
        } catch (error) {
            console.error('Failed to load wallets:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadHoldings = async (walletId: string) => {
        try {
            const data = await dbAPI.crypto.getWalletHoldings(walletId);
            setHoldings(data);
        } catch (error) {
            console.error('Failed to load holdings:', error);
        }
    };

    const loadAnalytics = async () => {
        try {
            const data = await dbAPI.crypto.getAnalytics();
            setAnalytics(data);
        } catch (error) {
            console.error('Failed to load analytics:', error);
        }
    };

    const handleSyncWallet = async (walletId: string) => {
        setSyncing(true);
        try {
            await dbAPI.crypto.syncWallet(walletId);
            await loadHoldings(walletId);
            await loadAnalytics();
            alert('Wallet synced successfully!');
        } catch (error) {
            console.error('Failed to sync wallet:', error);
            alert('Failed to sync wallet');
        } finally {
            setSyncing(false);
        }
    };

    const getBlockchainColor = (blockchain: string) => {
        const colors: Record<string, string> = {
            ethereum: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
            bsc: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
            polygon: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
            solana: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            bitcoin: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
        };
        return colors[blockchain] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Crypto Portfolio
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Track your cryptocurrency holdings across multiple blockchains
                    </p>
                </div>
                <button
                    onClick={() => setShowAddWallet(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    <span>Add Wallet</span>
                </button>
            </div>

            {/* Analytics Cards */}
            {analytics && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Total Value</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    ${analytics.total_value.toLocaleString()}
                                </p>
                            </div>
                            <DollarSign className="w-10 h-10 text-green-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Wallets</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    {analytics.total_wallets}
                                </p>
                            </div>
                            <Wallet className="w-10 h-10 text-blue-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">DeFi Value</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    ${analytics.defi_value.toLocaleString()}
                                </p>
                            </div>
                            <TrendingUp className="w-10 h-10 text-purple-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Rewards Earned</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    ${analytics.defi_rewards.toLocaleString()}
                                </p>
                            </div>
                            <DollarSign className="w-10 h-10 text-yellow-600" />
                        </div>
                    </div>
                </div>
            )}

            {/* Wallets & Holdings */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Wallets List */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        My Wallets
                    </h2>
                    <div className="space-y-3">
                        {wallets.map((wallet) => (
                            <div
                                key={wallet.id}
                                onClick={() => setSelectedWallet(wallet.id)}
                                className={`p-4 rounded-lg cursor-pointer transition-colors ${selectedWallet === wallet.id
                                        ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-600'
                                        : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'
                                    }`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-medium text-gray-900 dark:text-white">
                                        {wallet.label || 'Unnamed Wallet'}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs ${getBlockchainColor(wallet.blockchain)}`}>
                                        {wallet.blockchain}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-600 dark:text-gray-400 font-mono truncate">
                                    {wallet.wallet_address}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-gray-500">
                                        {wallet.last_synced_at
                                            ? `Synced ${new Date(wallet.last_synced_at).toLocaleDateString()}`
                                            : 'Never synced'}
                                    </span>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleSyncWallet(wallet.id);
                                        }}
                                        disabled={syncing}
                                        className="text-blue-600 hover:text-blue-700"
                                    >
                                        <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Holdings */}
                <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        Holdings
                    </h2>
                    {holdings.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-700">
                                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                            Token
                                        </th>
                                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                            Balance
                                        </th>
                                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                            Value
                                        </th>
                                        <th className="text-right py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">
                                            P&L
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {holdings.map((holding) => {
                                        const pnl = holding.usd_value - (holding.cost_basis || 0);
                                        const pnlPercent = holding.cost_basis
                                            ? ((pnl / holding.cost_basis) * 100).toFixed(2)
                                            : '0.00';

                                        return (
                                            <tr
                                                key={holding.id}
                                                className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                                            >
                                                <td className="py-3 px-4">
                                                    <div>
                                                        <p className="font-semibold text-gray-900 dark:text-white">
                                                            {holding.token_symbol}
                                                        </p>
                                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                                            {holding.token_name}
                                                        </p>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-right font-mono text-gray-900 dark:text-white">
                                                    {holding.balance.toFixed(4)}
                                                </td>
                                                <td className="py-3 px-4 text-right font-semibold text-gray-900 dark:text-white">
                                                    ${holding.usd_value.toLocaleString()}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className={pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                                                        <p className="font-semibold">
                                                            {pnl >= 0 ? '+' : ''}${pnl.toLocaleString()}
                                                        </p>
                                                        <p className="text-sm">
                                                            {pnl >= 0 ? '+' : ''}{pnlPercent}%
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-12 text-gray-600 dark:text-gray-400">
                            <Wallet className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No holdings found in this wallet</p>
                            <button
                                onClick={() => selectedWallet && handleSyncWallet(selectedWallet)}
                                className="mt-4 text-blue-600 hover:text-blue-700"
                            >
                                Sync Wallet
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
