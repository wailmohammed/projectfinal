import { Portfolio, Alert, AlertNotification, AlertType, Notification } from '../types';

/**
 * Smart Alerts & Notifications Engine
 * Evaluate portfolio conditions and trigger alerts
 */

/**
 * Evaluate price alerts
 */
export const evaluatePriceAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggeredAlerts: Alert[] = [];

    alerts
        .filter(alert => alert.type === 'price' && alert.enabled && !alert.triggered)
        .forEach(alert => {
            const holding = portfolio.holdings.find(h => h.symbol === alert.symbol);
            if (!holding) return;

            const currentPrice = holding.currentPrice;
            let shouldTrigger = false;

            switch (alert.condition) {
                case 'above':
                    shouldTrigger = currentPrice > alert.threshold;
                    break;
                case 'below':
                    shouldTrigger = currentPrice < alert.threshold;
                    break;
                case 'equals':
                    shouldTrigger = Math.abs(currentPrice - alert.threshold) < 0.01;
                    break;
                case 'change':
                    const changePercent = ((currentPrice - holding.avgPrice) / holding.avgPrice) * 100;
                    shouldTrigger = Math.abs(changePercent) >= alert.threshold;
                    break;
            }

            if (shouldTrigger) {
                triggeredAlerts.push({
                    ...alert,
                    currentValue: currentPrice,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                });
            }
        });

    return triggeredAlerts;
};

/**
 * Evaluate dividend alerts
 */
export const evaluateDividendAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggeredAlerts: Alert[] = [];

    alerts
        .filter(alert => alert.type === 'dividend' && alert.enabled && !alert.triggered)
        .forEach(alert => {
            // Mock: Check if dividend announcement is within threshold days
            const daysUntilDividend = Math.floor(Math.random() * 30);

            if (daysUntilDividend <= alert.threshold) {
                triggeredAlerts.push({
                    ...alert,
                    currentValue: daysUntilDividend,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                });
            }
        });

    return triggeredAlerts;
};

/**
 * Evaluate rebalancing alerts
 */
export const evaluateRebalanceAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggeredAlerts: Alert[] = [];

    alerts
        .filter(alert => alert.type === 'rebalance' && alert.enabled && !alert.triggered)
        .forEach(alert => {
            // Calculate drift
            const totalValue = portfolio.totalValue;
            let maxDrift = 0;

            portfolio.holdings.forEach(holding => {
                if (holding.targetAllocation) {
                    const currentWeight = ((holding.shares * holding.currentPrice) / totalValue) * 100;
                    const drift = Math.abs(currentWeight - holding.targetAllocation);
                    maxDrift = Math.max(maxDrift, drift);
                }
            });

            if (maxDrift >= alert.threshold) {
                triggeredAlerts.push({
                    ...alert,
                    currentValue: maxDrift,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                });
            }
        });

    return triggeredAlerts;
};

/**
 * Evaluate tax-loss harvesting alerts
 */
export const evaluateTaxAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggeredAlerts: Alert[] = [];

    alerts
        .filter(alert => alert.type === 'tax' && alert.enabled && !alert.triggered)
        .forEach(alert => {
            // Count positions with losses
            const losers = portfolio.holdings.filter(h =>
                (h.shares * h.currentPrice) < (h.shares * h.avgPrice)
            );

            if (losers.length >= alert.threshold) {
                triggeredAlerts.push({
                    ...alert,
                    currentValue: losers.length,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                });
            }
        });

    return triggeredAlerts;
};

/**
 * Evaluate goal progress alerts
 */
export const evaluateGoalAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggeredAlerts: Alert[] = [];

    alerts
        .filter(alert => alert.type === 'goal' && alert.enabled && !alert.triggered)
        .forEach(alert => {
            // Mock: Check if portfolio value reached goal threshold
            const goalProgress = (portfolio.totalValue / alert.threshold) * 100;

            if (goalProgress >= 100) {
                triggeredAlerts.push({
                    ...alert,
                    currentValue: goalProgress,
                    triggered: true,
                    triggeredAt: new Date().toISOString(),
                });
            }
        });

    return triggeredAlerts;
};

/**
 * Evaluate all alerts
 */
export const evaluateAllAlerts = (portfolio: Portfolio, alerts: Alert[]): Alert[] => {
    const triggered: Alert[] = [];

    triggered.push(...evaluatePriceAlerts(portfolio, alerts));
    triggered.push(...evaluateDividendAlerts(portfolio, alerts));
    triggered.push(...evaluateRebalanceAlerts(portfolio, alerts));
    triggered.push(...evaluateTaxAlerts(portfolio, alerts));
    triggered.push(...evaluateGoalAlerts(portfolio, alerts));

    return triggered;
};

/**
 * Create a notification from an alert
 */
export const createNotification = (alert: Alert): Notification => {
    return {
        id: crypto.randomUUID(),
        title: alert.name,
        message: `Alert triggered: ${alert.name}`,
        type: alert.type === 'rebalance' ? 'warning' : alert.type === 'dividend' || alert.type === 'goal' ? 'success' : 'info',
        timestamp: new Date().toISOString(),
        read: false
    };
};

/**
 * Generate mock alerts for demonstration
 */
export const generateMockAlerts = (): Alert[] => {
    return [
        {
            id: 'alert-1',
            type: 'price',
            symbol: 'AAPL',
            name: 'AAPL Price Above $200',
            condition: 'above',
            threshold: 200,
            triggered: false,
            enabled: true,
            notificationChannels: ['app', 'email'],
            createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
            id: 'alert-2',
            type: 'dividend',
            symbol: 'MSFT',
            name: 'MSFT Dividend in 7 Days',
            condition: 'below',
            threshold: 7,
            triggered: false,
            enabled: true,
            notificationChannels: ['app'],
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
            id: 'alert-3',
            type: 'rebalance',
            name: 'Portfolio Drift >5%',
            condition: 'above',
            threshold: 5,
            triggered: false,
            enabled: true,
            notificationChannels: ['app', 'email'],
            createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
            id: 'alert-4',
            type: 'tax',
            name: 'Tax-Loss Harvesting Opportunities',
            condition: 'above',
            threshold: 3,
            triggered: true,
            triggeredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            enabled: true,
            notificationChannels: ['app', 'email', 'push'],
            createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
            id: 'alert-5',
            type: 'goal',
            name: 'Portfolio Value $150K',
            condition: 'above',
            threshold: 150000,
            triggered: false,
            enabled: true,
            notificationChannels: ['app', 'email', 'push'],
            createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        },
    ];
};

/**
 * Format currency
 */
export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

/**
 * Get alert type color
 */
export const getAlertTypeColor = (type: AlertType) => {
    switch (type) {
        case 'price':
            return { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400' };
        case 'dividend':
            return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' };
        case 'rebalance':
            return { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400' };
        case 'tax':
            return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' };
        case 'goal':
            return { bg: 'bg-pink-500/10', border: 'border-pink-500/30', text: 'text-pink-400' };
        case 'custom':
            return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400' };
    }
};
