import React from 'react';
import { Alert } from '../types';
import { Bell, BellOff, Trash2, Edit } from 'lucide-react';
import { getAlertTypeColor, formatCurrency } from '../utils/alertEngine';

interface AlertCardProps {
    alert: Alert;
    onToggle?: (id: string) => void;
    onDelete?: (id: string) => void;
    onEdit?: (id: string) => void;
}

const AlertCard: React.FC<AlertCardProps> = ({ alert, onToggle, onDelete, onEdit }) => {
    const colors = getAlertTypeColor(alert.type);

    const getConditionText = () => {
        switch (alert.condition) {
            case 'above': return 'above';
            case 'below': return 'below';
            case 'equals': return 'equals';
            case 'change': return 'changes by';
        }
    };

    const getThresholdText = () => {
        if (alert.type === 'price') {
            return formatCurrency(alert.threshold);
        } else if (alert.type === 'goal') {
            return formatCurrency(alert.threshold);
        } else if (alert.type === 'rebalance' || alert.type === 'dividend' || alert.type === 'tax') {
            return `${alert.threshold}${alert.type === 'rebalance' ? '%' : ''}`;
        }
        return alert.threshold.toString();
    };

    return (
        <div className={`bg-slate-900 border ${alert.triggered ? 'border-amber-500/50' : colors.border} rounded-xl p-5 hover:shadow-lg transition-all ${alert.triggered ? 'bg-amber-500/5' : ''}`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold uppercase ${colors.text}`}>
                            {alert.type}
                        </span>
                        {alert.symbol && (
                            <span className="text-xs text-slate-500">• {alert.symbol}</span>
                        )}
                        {alert.triggered && (
                            <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-500/30 rounded text-xs text-amber-400 font-semibold">
                                Triggered
                            </span>
                        )}
                    </div>
                    <h3 className="text-lg font-bold text-white">{alert.name}</h3>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    {onToggle && (
                        <button
                            onClick={() => onToggle(alert.id)}
                            className={`p-2 rounded-lg transition-colors ${alert.enabled
                                    ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                    : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                                }`}
                            title={alert.enabled ? 'Disable alert' : 'Enable alert'}
                        >
                            {alert.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                        </button>
                    )}
                    {onEdit && (
                        <button
                            onClick={() => onEdit(alert.id)}
                            className="p-2 bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
                            title="Edit alert"
                        >
                            <Edit className="w-4 h-4" />
                        </button>
                    )}
                    {onDelete && (
                        <button
                            onClick={() => onDelete(alert.id)}
                            className="p-2 bg-slate-800 text-slate-400 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
                            title="Delete alert"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Condition */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 mb-4">
                <div className="text-sm text-slate-400 mb-1">Condition</div>
                <div className="text-white font-medium">
                    {alert.symbol || 'Portfolio'} {getConditionText()} {getThresholdText()}
                </div>
                {alert.currentValue !== undefined && (
                    <div className="text-xs text-slate-500 mt-1">
                        Current value: {alert.type === 'price' || alert.type === 'goal'
                            ? formatCurrency(alert.currentValue)
                            : alert.currentValue.toFixed(1)}
                    </div>
                )}
            </div>

            {/* Notification Channels */}
            <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                    <span className="text-slate-400">Channels:</span>
                    <div className="flex gap-1">
                        {alert.notificationChannels.map((channel) => (
                            <span
                                key={channel}
                                className={`px-2 py-1 ${colors.bg} ${colors.border} border rounded text-xs ${colors.text}`}
                            >
                                {channel}
                            </span>
                        ))}
                    </div>
                </div>
                <div className="text-xs text-slate-500">
                    {alert.triggered && alert.triggeredAt
                        ? `Triggered ${new Date(alert.triggeredAt).toLocaleDateString()}`
                        : `Created ${new Date(alert.createdAt).toLocaleDateString()}`}
                </div>
            </div>
        </div>
    );
};

export default AlertCard;
