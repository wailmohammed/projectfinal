import React, { useState, useEffect } from 'react';
import { Book, Code, Copy, ChevronRight, ChevronDown } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface Endpoint {
    path: string;
    method: string;
    description: string;
    parameters?: Array<{ name: string; type: string; required: boolean; description: string }>;
    response?: any;
}

interface ApiSection {
    title: string;
    description: string;
    endpoints: Endpoint[];
}

export default function APIDocsView() {
    const [activeSection, setActiveSection] = useState<string>('experts');
    const [copiedEndpoint, setCopiedEndpoint] = useState<string | null>(null);

    const sections: Record<string, ApiSection> = {
        experts: {
            title: 'Expert Insights',
            description: 'Access expert profiles, insights, and social interactions.',
            endpoints: [
                {
                    path: '/api/v1/experts',
                    method: 'GET',
                    description: 'List all verified experts',
                    parameters: [
                        { name: 'category', type: 'string', required: false, description: 'Filter by category' },
                        { name: 'limit', type: 'integer', required: false, description: 'Max results (default 20)' }
                    ]
                },
                {
                    path: '/api/v1/experts/insights',
                    method: 'GET',
                    description: 'Get insights feed',
                    parameters: [
                        { name: 'expert_id', type: 'uuid', required: false, description: 'Filter by expert' }
                    ]
                }
            ]
        },
        predictions: {
            title: 'ML Predictions',
            description: 'Get AI-powered stock and market predictions.',
            endpoints: [
                {
                    path: '/api/v1/predictions/{symbol}/price',
                    method: 'GET',
                    description: 'Get price prediction for a symbol',
                    parameters: [
                        { name: 'symbol', type: 'string', required: true, description: 'Stock symbol (e.g., AAPL)' }
                    ]
                }
            ]
        },
        crypto: {
            title: 'Cryptocurrency',
            description: 'Manage crypto wallets and view holdings.',
            endpoints: [
                {
                    path: '/api/v1/crypto/wallets',
                    method: 'GET',
                    description: 'List connected wallets'
                },
                {
                    path: '/api/v1/crypto/wallets/{id}/holdings',
                    method: 'GET',
                    description: 'Get wallet holdings'
                }
            ]
        }
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedEndpoint(text);
        setTimeout(() => setCopiedEndpoint(null), 2000);
    };

    const getMethodColor = (method: string) => {
        switch (method) {
            case 'GET': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'POST': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'PUT': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
            case 'DELETE': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="flex h-[calc(100vh-100px)]">
            {/* Sidebar */}
            <div className="w-64 border-r border-gray-200 dark:border-gray-700 pr-4 overflow-y-auto">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 px-2">
                    API Reference
                </h2>
                <div className="space-y-1">
                    {Object.keys(sections).map((key) => (
                        <button
                            key={key}
                            onClick={() => setActiveSection(key)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSection === key
                                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                                }`}
                        >
                            {sections[key].title}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 pl-8 overflow-y-auto">
                <div className="max-w-3xl">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                            {sections[activeSection].title}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            {sections[activeSection].description}
                        </p>
                    </div>

                    <div className="space-y-8">
                        {sections[activeSection].endpoints.map((endpoint, index) => (
                            <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <span className={`px-2 py-1 rounded text-xs font-bold font-mono ${getMethodColor(endpoint.method)}`}>
                                            {endpoint.method}
                                        </span>
                                        <code className="text-sm font-mono text-gray-700 dark:text-gray-300">
                                            {endpoint.path}
                                        </code>
                                    </div>
                                    <button
                                        onClick={() => handleCopy(endpoint.path)}
                                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                    >
                                        {copiedEndpoint === endpoint.path ? (
                                            <span className="text-green-600 text-xs">Copied!</span>
                                        ) : (
                                            <Copy className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>

                                <div className="p-6">
                                    <p className="text-gray-900 dark:text-white mb-4">
                                        {endpoint.description}
                                    </p>

                                    {endpoint.parameters && endpoint.parameters.length > 0 && (
                                        <div className="mt-4">
                                            <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                                                Parameters
                                            </h4>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="text-xs text-gray-500 uppercase bg-gray-50 dark:bg-gray-700/50">
                                                        <tr>
                                                            <th className="px-4 py-2">Name</th>
                                                            <th className="px-4 py-2">Type</th>
                                                            <th className="px-4 py-2">Required</th>
                                                            <th className="px-4 py-2">Description</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {endpoint.parameters.map((param) => (
                                                            <tr key={param.name} className="border-b border-gray-100 dark:border-gray-700">
                                                                <td className="px-4 py-2 font-mono text-blue-600">{param.name}</td>
                                                                <td className="px-4 py-2 text-gray-500">{param.type}</td>
                                                                <td className="px-4 py-2">
                                                                    {param.required ? (
                                                                        <span className="text-red-500 text-xs font-bold">YES</span>
                                                                    ) : (
                                                                        <span className="text-gray-400 text-xs">NO</span>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                                                    {param.description}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
