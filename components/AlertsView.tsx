import React, { useMemo, useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Bell, Plus, Download, Info, RefreshCw } from 'lucide-react';
import { evaluateAllAlerts, createNotification } from '../utils/alertEngine';
import { Alert, Notification } from '../types';
import AlertCard from './AlertCard';
import dbAPI from '../services/dbAPI';
import { subscribeToAlerts } from '../services/websocket';

const AlertsView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'active' | 'triggered'>('all');
    const [isNewAlertModalOpen, setIsNewAlertModalOpen] = useState(false);

    useEffect(() => {
        loadAlerts();
        const unsubscribe = subscribeToAlerts((data) => {
            // showToast(`🔔 Alert Triggered: ${data.message}`);
            loadAlerts();
        });
        return () => unsubscribe();
    }, []);

    const loadAlerts = async () => {
        try {
            setLoading(true);
            const data = await dbAPI.alerts.getAll();
            setAlerts(data);
        } catch (error) {
            console.error('Failed to load alerts:', error);
        } finally {
            setLoading(false);
        }
    };

    // Evaluate alerts (client-side evaluation for immediate feedback, though backend handles it too)
    const triggeredAlerts = useMemo(() => {
        return evaluateAllAlerts(activePortfolio, alerts);
    }, [activePortfolio, alerts]);

    // Filter alerts
    const filteredAlerts = useMemo(() => {
        if (filter === 'active') return alerts.filter(a => a.enabled && !a.triggered);
        if (filter === 'triggered') return alerts.filter(a => a.triggered);
        return alerts;
    }, [alerts, filter]);

    // Count alerts
    const alertCounts = useMemo(() => {
        return {
            all: alerts.length,
            active: alerts.filter(a => a.enabled && !a.triggered).length,
            triggered: alerts.filter(a => a.triggered).length,
        };
    }, [alerts]);

    const handleToggle = async (id: string) => {
        const alert = alerts.find(a => a.id === id);
        if (!alert) return;

        try {
            // Optimistic update
            setAlerts(prev => prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
            await dbAPI.alerts.update(id, { enabled: !alert.enabled });
        } catch (error) {
            console.error('Failed to toggle alert:', error);
            loadAlerts(); // Revert on error
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this alert?')) return;
        try {
            setAlerts(prev => prev.filter(a => a.id !== id));
            await dbAPI.alerts.delete(id);
        } catch (error) {
            console.error('Failed to delete alert:', error);
            loadAlerts();
        }
    };

    const handleEdit = (id: string) => {
        // TODO: Implement edit modal
        console.log('Edit alert:', id);
    };

    const handleExport = () => {
        const headers = ['Type,Symbol,Name,Condition,Threshold,Status,Triggered'];
        const rows = filteredAlerts.map(a =>
            `${a.type},${a.symbol || ''},"${a.name}",${a.condition},${a.threshold},${a.enabled ? 'Active' : 'Inactive'},${a.triggered ? 'Yes' : 'No'}`
        );
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `alerts_${new Date().toISOString().split('T')[0]}.csv`);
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
                        <Bell className="w-8 h-8 text-orange-500" />
                        Smart Alerts
                    </h1>
                    <p className="text-slate-400 mt-1">Get notified about important portfolio events</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setIsNewAlertModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        New Alert
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                </div>
            </div>

            {/* Info Banner */}
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-orange-400 mb-1">How Smart Alerts Work</h3>
                        <p className="text-xs text-orange-300">
                            Set up custom alerts for price movements, dividend announcements, rebalancing needs, tax opportunities,
                            and goal achievements. Choose how you want to be notified: in-app, email, or push notifications.
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="text-sm text-slate-400 mb-1">Total Alerts</div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{alertCounts.all}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="text-sm text-slate-400 mb-1">Active Alerts</div>
                    <div className="text-3xl font-bold text-emerald-400">{alertCounts.active}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="text-sm text-slate-400 mb-1">Triggered</div>
                    <div className="text-3xl font-bold text-amber-400">{alertCounts.triggered}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="text-sm text-slate-400 mb-1">This Week</div>
                    <div className="text-3xl font-bold text-blue-400">
                        {triggeredAlerts.length}
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Your Alerts</h3>
                <div className="flex gap-2">
                    {[
                        { id: 'all', label: 'All', count: alertCounts.all },
                        { id: 'active', label: 'Active', count: alertCounts.active },
                        { id: 'triggered', label: 'Triggered', count: alertCounts.triggered },
                    ].map((f) => (
                        <button
                            key={f.id}
                            onClick={() => setFilter(f.id as any)}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${filter === f.id
                                ? 'bg-orange-600 text-slate-900 dark:text-white shadow-lg shadow-orange-600/20'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                }`}
                        >
                            {f.label} ({f.count})
                        </button>
                    ))}
                </div>
            </div>

            {/* Alerts Grid */}
            {filteredAlerts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredAlerts.map((alert) => (
                        <AlertCard
                            key={alert.id}
                            alert={alert}
                            onToggle={handleToggle}
                            onDelete={handleDelete}
                            onEdit={handleEdit}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <Bell className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Alerts</h3>
                    <p className="text-slate-400 mb-6">
                        {filter === 'all'
                            ? "You haven't created any alerts yet."
                            : `No ${filter} alerts at this time.`}
                    </p>
                    <button
                        className="inline-flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        Create Your First Alert
                    </button>
                </div>
            )}

            {/* Alert Types */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Alert Types</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-blue-400 font-bold mb-2">💰 Price Alerts</div>
                        <p>
                            Get notified when a stock reaches a target price, drops below a threshold, or changes
                            by a certain percentage.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">💵 Dividend Alerts</div>
                        <p>
                            Receive reminders about upcoming dividend payments, ex-dividend dates, and dividend
                            announcements.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">⚖️ Rebalancing Alerts</div>
                        <p>
                            Know when your portfolio drifts from target allocations and needs rebalancing to
                            maintain your strategy.
                        </p>
                    </div>
                    <div>
                        <div className="text-amber-400 font-bold mb-2">📊 Tax Alerts</div>
                        <p>
                            Identify tax-loss harvesting opportunities when positions drop below cost basis,
                            helping you optimize taxes.
                        </p>
                    </div>
                    <div>
                        <div className="text-pink-400 font-bold mb-2">🎯 Goal Alerts</div>
                        <p>
                            Celebrate when you reach portfolio value milestones and financial goals you've set
                            for yourself.
                        </p>
                    </div>
                    <div>
                        <div className="text-slate-400 font-bold mb-2">⭐ Custom Alerts</div>
                        <p>
                            Create custom alerts with your own conditions and thresholds for any metric that
                            matters to you.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AlertsView;
