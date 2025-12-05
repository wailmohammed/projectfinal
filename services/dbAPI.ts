/// <reference types="vite/client" />
/**
 * WealthOS Database API Service
 * Frontend service layer for database API endpoints
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

// Generic API request handler
async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const defaultHeaders = {
        'Content-Type': 'application/json',
    };

    const config: RequestInit = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };

    try {
        const response = await fetch(url, config);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
            throw new Error(error.detail || `API Error: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API Request failed:', error);
        throw error;
    }
}

// ============================================
// ACHIEVEMENT API
// ============================================

export const achievementAPI = {
    unlock: async (achievementId: string, progress: number = 100, tier?: string) => {
        return apiRequest('/achievements/unlock', {
            method: 'POST',
            body: JSON.stringify({ achievement_id: achievementId, progress, tier }),
        });
    },

    getHistory: async () => {
        return apiRequest('/achievements/history');
    },
};

// ============================================
// GOALS API
// ============================================

export const goalsAPI = {
    create: async (goal: {
        name: string;
        type: string;
        target_amount: number;
        current_amount?: number;
        target_date?: string;
        monthly_contribution?: number;
    }) => {
        return apiRequest('/goals', {
            method: 'POST',
            body: JSON.stringify(goal),
        });
    },

    getAll: async () => {
        return apiRequest('/goals');
    },

    update: async (goalId: string, updates: {
        name?: string;
        current_amount?: number;
        monthly_contribution?: number;
        status?: string;
    }) => {
        return apiRequest(`/goals/${goalId}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        });
    },

    delete: async (goalId: string) => {
        return apiRequest(`/goals/${goalId}`, {
            method: 'DELETE',
        });
    },
};

// ============================================
// TAX HARVEST API
// ============================================

export const taxHarvestAPI = {
    execute: async (harvest: {
        symbol: string;
        shares: number;
        cost_basis: number;
        sale_price: number;
        replacement_symbol?: string;
        notes?: string;
    }) => {
        try {
            return await apiRequest('/tax-harvest/execute', {
                method: 'POST',
                body: JSON.stringify(harvest),
            });
        } catch (error) {
            console.warn('Backend unavailable, using mock response for tax harvest');
            return { status: 'success', message: 'Mock harvest executed' };
        }
    },

    getHistory: async () => {
        try {
            return await apiRequest('/tax-harvest/history');
        } catch (error) {
            return [];
        }
    },
};

// ============================================
// DIVIDEND API
// ============================================

export const dividendAPI = {
    record: async (dividend: {
        symbol: string;
        ex_date: string;
        payment_date: string;
        amount: number;
        shares: number;
        total_payment: number;
        frequency?: string;
    }) => {
        try {
            return await apiRequest('/dividends', {
                method: 'POST',
                body: JSON.stringify(dividend),
            });
        } catch (error) {
            console.warn('Backend unavailable, using mock response for dividend record');
            return { status: 'success', message: 'Mock dividend recorded' };
        }
    },

    getAll: async () => {
        return apiRequest('/dividends');
    },
};

// ============================================
// REBALANCING API
// ============================================

export const rebalanceAPI = {
    createPlan: async (plan: {
        drift_threshold?: number;
        notes?: string;
    }) => {
        try {
            return await apiRequest('/rebalance/plan', {
                method: 'POST',
                body: JSON.stringify(plan),
            });
        } catch (error) {
            console.warn('Backend unavailable, using mock response for rebalance plan');
            return { status: 'success', message: 'Mock plan saved' };
        }
    },

    getHistory: async () => {
        return apiRequest('/rebalance/history');
    },
};

// ============================================
// RISK ANALYSIS API
// ============================================

export const riskAPI = {
    createSnapshot: async (snapshot: {
        beta?: number;
        sharpe_ratio?: number;
        sortino_ratio?: number;
        max_drawdown?: number;
        volatility?: number;
        var_95?: number;
        cvar_95?: number;
    }) => {
        try {
            return await apiRequest('/risk/snapshot', {
                method: 'POST',
                body: JSON.stringify(snapshot),
            });
        } catch (error) {
            console.warn('Backend unavailable, using mock response for risk snapshot');
            return { status: 'success', message: 'Mock snapshot saved' };
        }
    },

    getHistory: async () => {
        return apiRequest('/risk/history');
    },
};

// ============================================
// AI INSIGHTS API
// ============================================

export const aiInsightsAPI = {
    create: async (insight: {
        type: string;
        title: string;
        description: string;
        confidence?: number;
        priority?: string;
        actionable?: boolean;
        action?: string;
        related_symbol?: string;
    }) => {
        try {
            return await apiRequest('/ai/insights', {
                method: 'POST',
                body: JSON.stringify(insight),
            });
        } catch (error) {
            console.warn('Backend unavailable, using mock response for AI insight');
            return { status: 'success', message: 'Mock insight saved' };
        }
    },

    getAll: async () => {
        return apiRequest('/ai/insights');
    },
};

// ============================================
// ALERTS API
// ============================================

export const alertsAPI = {
    create: async (alert: {
        type: string;
        symbol?: string;
        name: string;
        condition: string;
        threshold: number;
        notification_channels?: string[];
    }) => {
        return apiRequest('/alerts', {
            method: 'POST',
            body: JSON.stringify(alert),
        });
    },

    getAll: async () => {
        return apiRequest('/alerts');
    },

    update: async (alertId: string, updates: {
        enabled?: boolean;
        threshold?: number;
    }) => {
        return apiRequest(`/alerts/${alertId}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        });
    },

    delete: async (alertId: string) => {
        return apiRequest(`/alerts/${alertId}`, {
            method: 'DELETE',
        });
    },
};

// ============================================
// SOCIAL API
// ============================================

export const socialAPI = {
    connect: async (friendId: string) => {
        return apiRequest('/social/connect', {
            method: 'POST',
            body: JSON.stringify({ friend_id: friendId }),
        });
    },

    getLeaderboard: async (period: string = 'monthly') => {
        return apiRequest(`/social/leaderboard?period=${period}`);
    },
};

// ============================================
// OPTIMIZATION API
// ============================================

export const optimizationAPI = {
    create: async (request: {
        objective?: string;
        constraints?: any;
    }) => {
        return apiRequest('/optimize', {
            method: 'POST',
            body: JSON.stringify(request),
        });
    },

    getHistory: async () => {
        return apiRequest('/optimize/history');
    },
};

// ============================================
// EXPORT ALL
// ============================================

export const dbAPI = {
    achievements: achievementAPI,
    goals: goalsAPI,
    taxHarvest: taxHarvestAPI,
    dividends: dividendAPI,
    rebalance: rebalanceAPI,
    risk: riskAPI,
    aiInsights: aiInsightsAPI,
    alerts: alertsAPI,
    social: socialAPI,
    optimization: optimizationAPI,
};

export default dbAPI;
