// Phase 4 API Service Layer Extensions
// Add these methods to your existing dbAPI.ts file

export const phase4API = {
    // Expert Insights API
    experts: {
        async applyToBeExpert(data: any) {
            return await apiCall('/api/v1/experts/apply', 'POST', data);
        },
        async listExperts(params?: any) {
            return await apiCall('/api/v1/experts', 'GET', null, params);
        },
        async getExpert(id: string) {
            return await apiCall(`/api/v1/experts/${id}`, 'GET');
        },
        async followExpert(id: string) {
            return await apiCall(`/api/v1/experts/${id}/follow`, 'POST');
        },
        async unfollowExpert(id: string) {
            return await apiCall(`/api/v1/experts/${id}/follow`, 'DELETE');
        },
        async createInsight(data: any) {
            return await apiCall('/api/v1/experts/insights', 'POST', data);
        },
        async getInsightsFeed(params?: any) {
            return await apiCall('/api/v1/experts/insights/feed', 'GET', null, params);
        },
        async likeInsight(id: string) {
            return await apiCall(`/api/v1/experts/insights/${id}/like`, 'POST');
        },
        async unlikeInsight(id: string) {
            return await apiCall(`/api/v1/experts/insights/${id}/like`, 'DELETE');
        },
    },

    // ML Predictions API
    predictions: {
        async getPricePredictions(symbol: string, params?: any) {
            return await apiCall(`/api/v1/predictions/${symbol}/price`, 'GET', null, params);
        },
        async getDividendPrediction(symbol: string) {
            return await apiCall(`/api/v1/predictions/${symbol}/dividend`, 'GET');
        },
        async getEarningsPrediction(symbol: string) {
            return await apiCall(`/api/v1/predictions/${symbol}/earnings`, 'GET');
        },
        async getBatchPredictions(data: any) {
            return await apiCall('/api/v1/predictions/batch', 'POST', data);
        },
        async getModelAccuracy() {
            return await apiCall('/api/v1/predictions/accuracy', 'GET');
        },
    },

    // Cryptocurrency API
    crypto: {
        async addWallet(data: any) {
            return await apiCall('/api/v1/crypto/wallets', 'POST', data);
        },
        async listWallets() {
            return await apiCall('/api/v1/crypto/wallets', 'GET');
        },
        async removeWallet(id: string) {
            return await apiCall(`/api/v1/crypto/wallets/${id}`, 'DELETE');
        },
        async getWalletHoldings(id: string) {
            return await apiCall(`/api/v1/crypto/wallets/${id}/holdings`, 'GET');
        },
        async syncWallet(id: string) {
            return await apiCall(`/api/v1/crypto/wallets/${id}/sync`, 'POST');
        },
        async getDeFiPositions(id: string) {
            return await apiCall(`/api/v1/crypto/wallets/${id}/defi`, 'GET');
        },
        async getNFTs() {
            return await apiCall('/api/v1/crypto/nfts', 'GET');
        },
        async getAnalytics() {
            return await apiCall('/api/v1/crypto/analytics', 'GET');
        },
    },

    // Investment Simulator API
    simulator: {
        async createPortfolio(data: any) {
            return await apiCall('/api/v1/simulator/portfolios', 'POST', data);
        },
        async listPortfolios() {
            return await apiCall('/api/v1/simulator/portfolios', 'GET');
        },
        async getPortfolio(id: string) {
            return await apiCall(`/api/v1/simulator/portfolios/${id}`, 'GET');
        },
        async executeTrade(portfolioId: string, data: any) {
            return await apiCall(`/api/v1/simulator/portfolios/${portfolioId}/trade`, 'POST', data);
        },
        async getHoldings(portfolioId: string) {
            return await apiCall(`/api/v1/simulator/portfolios/${portfolioId}/holdings`, 'GET');
        },
        async getTradeHistory(portfolioId: string) {
            return await apiCall(`/api/v1/simulator/portfolios/${portfolioId}/trades`, 'GET');
        },
        async listChallenges() {
            return await apiCall('/api/v1/simulator/challenges', 'GET');
        },
        async joinChallenge(id: string) {
            return await apiCall(`/api/v1/simulator/challenges/${id}/join`, 'POST');
        },
        async getLeaderboard(params?: any) {
            return await apiCall('/api/v1/simulator/leaderboard', 'GET', null, params);
        },
    },

    // Real Estate API
    realEstate: {
        async addProperty(data: any) {
            return await apiCall('/api/v1/real-estate/properties', 'POST', data);
        },
        async listProperties(params?: any) {
            return await apiCall('/api/v1/real-estate/properties', 'GET', null, params);
        },
        async getProperty(id: string) {
            return await apiCall(`/api/v1/real-estate/properties/${id}`, 'GET');
        },
        async updateProperty(id: string, data: any) {
            return await apiCall(`/api/v1/real-estate/properties/${id}`, 'PUT', data);
        },
        async deleteProperty(id: string) {
            return await apiCall(`/api/v1/real-estate/properties/${id}`, 'DELETE');
        },
        async getPropertyAnalytics(id: string) {
            return await apiCall(`/api/v1/real-estate/properties/${id}/analytics`, 'GET');
        },
        async getPortfolioAnalytics() {
            return await apiCall('/api/v1/real-estate/analytics', 'GET');
        },
        async syncPropertyValue(id: string) {
            return await apiCall(`/api/v1/real-estate/properties/${id}/sync-value`, 'POST');
        },
    },

    // Webinars API
    webinars: {
        async createWebinar(data: any) {
            return await apiCall('/api/v1/webinars', 'POST', data);
        },
        async listWebinars(params?: any) {
            return await apiCall('/api/v1/webinars', 'GET', null, params);
        },
        async getWebinar(id: string) {
            return await apiCall(`/api/v1/webinars/${id}`, 'GET');
        },
        async register(id: string) {
            return await apiCall(`/api/v1/webinars/${id}/register`, 'POST');
        },
        async joinWebinar(id: string) {
            return await apiCall(`/api/v1/webinars/${id}/join`, 'POST');
        },
        async getRecording(id: string) {
            return await apiCall(`/api/v1/webinars/${id}/recording`, 'GET');
        },
    },

    // Developer API
    developer: {
        async createAPIKey(data: any) {
            return await apiCall('/api/v1/developer/keys', 'POST', data);
        },
        async listAPIKeys() {
            return await apiCall('/api/v1/developer/keys', 'GET');
        },
        async revokeAPIKey(id: string) {
            return await apiCall(`/api/v1/developer/keys/${id}`, 'DELETE');
        },
        async getUsageStats(params?: any) {
            return await apiCall('/api/v1/developer/usage', 'GET', null, params);
        },
        async getUsageLogs(params?: any) {
            return await apiCall('/api/v1/developer/usage/logs', 'GET', null, params);
        },
        async getRateLimits() {
            return await apiCall('/api/v1/developer/rate-limits', 'GET');
        },
    },
};

// Helper function (should already exist in your dbAPI.ts)
async function apiCall(endpoint: string, method: string, data?: any, params?: any) {
    const url = new URL(`${import.meta.env.VITE_API_URL}${endpoint}`);

    if (params) {
        Object.keys(params).forEach(key =>
            url.searchParams.append(key, params[key])
        );
    }

    const response = await fetch(url.toString(), {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
        throw new Error(`API call failed: ${response.statusText}`);
    }

    return await response.json();
}

// Export combined API
export const dbAPI = {
    ...existingDBAPI,  // Your existing Phase 1-3 APIs
    ...phase4API,      // New Phase 4 APIs
};
