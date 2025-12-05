import React, { useState, useEffect } from 'react';
import { Key, Activity, Code, Copy, Eye, EyeOff } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface APIKey {
    id: string;
    key_prefix: string;
    name: string;
    scopes: string[];
    rate_limit: number;
    created_at: string;
    last_used_at: string;
}

interface UsageStats {
    total_requests: number;
    successful_requests: number;
    failed_requests: number;
    avg_response_time_ms: number;
}

export default function DeveloperPortalView() {
    const [apiKeys, setApiKeys] = useState<APIKey[]>([]);
    const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newKey, setNewKey] = useState<string | null>(null);

    useEffect(() => {
        loadAPIKeys();
        loadUsageStats();
    }, []);

    const loadAPIKeys = async () => {
        try {
            const data = await dbAPI.developer.listAPIKeys();
            setApiKeys(data);
        } catch (error) {
            console.error('Failed to load API keys:', error);
        }
    };

    const loadUsageStats = async () => {
        try {
            const data = await dbAPI.developer.getUsageStats();
            setUsageStats(data);
        } catch (error) {
            console.error('Failed to load usage stats:', error);
        }
    };

    const handleCreateKey = async () => {
        try {
            const result = await dbAPI.developer.createAPIKey({
                name: 'New API Key',
                scopes: ['read:portfolio', 'read:predictions'],
                rate_limit: 1000
            });
            setNewKey(result.api_key);
            loadAPIKeys();
        } catch (error) {
            console.error('Failed to create API key:', error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Developer Portal
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Manage API keys and monitor usage
                    </p>
                </div>
                <button
                    onClick={handleCreateKey}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Create API Key
                </button>
            </div>

            {/* Usage Stats */}
            {usageStats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Requests</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                            {usageStats.total_requests.toLocaleString()}
                        </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Success Rate</p>
                        <p className="text-2xl font-bold text-green-600 mt-1">
                            {((usageStats.successful_requests / usageStats.total_requests) * 100).toFixed(1)}%
                        </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Avg Response Time</p>
                        <p className="text-2xl font-bold text-blue-600 mt-1">
                            {usageStats.avg_response_time_ms.toFixed(0)}ms
                        </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Failed Requests</p>
                        <p className="text-2xl font-bold text-red-600 mt-1">
                            {usageStats.failed_requests.toLocaleString()}
                        </p>
                    </div>
                </div>
            )}

            {/* API Keys */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                    API Keys
                </h2>
                <div className="space-y-4">
                    {apiKeys.map((key) => (
                        <div
                            key={key.id}
                            className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-3">
                                    <Key className="w-5 h-5 text-gray-600" />
                                    <div>
                                        <p className="font-semibold text-gray-900 dark:text-white">
                                            {key.name}
                                        </p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">
                                            {key.key_prefix}...
                                        </p>
                                    </div>
                                </div>
                                <button className="text-red-600 hover:text-red-700">
                                    Revoke
                                </button>
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                                <span>Rate Limit: {key.rate_limit}/hour</span>
                                <span>•</span>
                                <span>Created: {new Date(key.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Documentation */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                    Quick Start
                </h2>
                <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm text-gray-100">
                    <code>
                        curl https://api.wealthos.com/v1/portfolio \<br />
                        &nbsp;&nbsp;-H "Authorization: Bearer YOUR_API_KEY"
                    </code>
                </div>
            </div>
        </div>
    );
}
