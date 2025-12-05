import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { Portfolio, Holding, PortfolioSummary, Transaction, Notification, ViewState, Watchlist, ManualAsset, Liability, AssetType, Goal } from '../types';
import { Achievement } from '../utils/achievements';
import { AchievementEngine } from '../utils/achievementEngine';
import { MOCK_MARKET_ASSETS, MOCK_PORTFOLIO, MOCK_PORTFOLIOS_LIST } from '../constants';
import { useAuth } from './AuthContext';

interface PortfolioContextType {
    portfolios: PortfolioSummary[];
    activePortfolio: Portfolio;
    activePortfolioId: string;
    switchPortfolio: (id: string) => void;
    addNewPortfolio: (name: string, type: 'Stock' | 'Crypto' | 'Mixed') => void;
    importPortfolio: (name: string, transactions: Array<{ symbol: string, name: string, date: string, type: 'BUY' | 'SELL', shares: number, price: number }>, portfolioId?: string) => Promise<void>;
    syncBrokerData: (providerId: string, credentials: any, portfolioId?: string) => Promise<{ success: boolean, error?: string }>;
    renamePortfolio: (id: string, newName: string) => void;
    deletePortfolio: (id: string) => void;

    addTransaction: (assetId: string, type: 'BUY' | 'SELL', shares: number, price: number, date: string) => void;
    addManualAsset: (asset: Omit<ManualAsset, 'id'>) => void;
    addLiability: (liability: Omit<Liability, 'id'>) => void;

    watchlists: Watchlist[];
    activeWatchlistId: string;
    toggleWatchlist: (symbol: string) => void;
    createWatchlist: (name: string) => void;
    switchWatchlist: (id: string) => void;
    renameWatchlist: (id: string, newName: string) => void;
    deleteWatchlist: (id: string) => void;
    addStockToWatchlist: (watchlistId: string, symbol: string) => void;
    removeStockFromWatchlist: (watchlistId: string, symbol: string) => void;

    activeView: ViewState;
    switchView: (view: ViewState) => void;
    selectedResearchSymbol: string;
    viewStock: (symbol: string) => void;

    notifications: Notification[];
    markAsRead: (id: string) => void;
    clearNotifications: () => void;

    isAddAssetModalOpen: boolean;
    preSelectedAssetTicker: string | null;
    openAddAssetModal: (ticker?: string) => void;
    closeAddAssetModal: () => void;

    // Goals
    goals: Goal[];
    addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => void;
    updateGoal: (id: string, goal: Partial<Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>>) => void;
    deleteGoal: (id: string) => void;

    // Achievements
    achievements: Achievement[];
    newAchievements: Achievement[];
    dismissAchievement: (id: string) => void;

    // Holding Management
    removeHolding: (id: string) => void;
    updateHolding: (id: string, updates: Partial<Holding>) => void;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

// Default empty state to avoid null checks everywhere
const EMPTY_PORTFOLIO: Portfolio = {
    id: 'loading',
    name: 'Loading...',
    totalValue: 0,
    cashBalance: 0,
    holdings: [],
    transactions: [],
    manualAssets: [],
    liabilities: []
};

export const PortfolioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user } = useAuth();

    // Navigation State
    const [activeView, setActiveView] = useState<ViewState>('dashboard');
    const [selectedResearchSymbol, setSelectedResearchSymbol] = useState<string>('AAPL');

    // Data State
    const [portfolios, setPortfolios] = useState<PortfolioSummary[]>([]);
    const [activePortfolioId, setActivePortfolioId] = useState<string>('');
    const [activePortfolio, setActivePortfolio] = useState<Portfolio>(EMPTY_PORTFOLIO);
    // Watchlist State
    const [watchlists, setWatchlists] = useState<Watchlist[]>([{ id: 'w1', name: 'Main Watchlist', symbols: ['AAPL', 'MSFT', 'GOOGL'] }]);
    const [activeWatchlistId, setActiveWatchlistId] = useState<string>('w1');

    // Achievements State
    const [achievements, setAchievements] = useState<Achievement[]>(AchievementEngine.initializeAchievements());
    const [newAchievements, setNewAchievements] = useState<Achievement[]>([]);
    const [loginStreak, setLoginStreak] = useState<number>(0);

    // Goals State
    const [goals, setGoals] = useState<Goal[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('wealthos_goals');
            return saved ? JSON.parse(saved) : [];
        }
        return [];
    });

    // Save goals to localStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('wealthos_goals', JSON.stringify(goals));
        }
    }, [goals]);

    // Persist Watchlists
    useEffect(() => {
        if (typeof window !== 'undefined' && !isSupabaseConfigured && watchlists.length > 0) {
            localStorage.setItem('wealthos_watchlists', JSON.stringify(watchlists));
        }
    }, [watchlists]);

    // Persist Portfolios (Mock Mode)
    useEffect(() => {
        if (typeof window !== 'undefined' && !isSupabaseConfigured && portfolios.length > 0) {
            localStorage.setItem('wealthos_portfolios', JSON.stringify(portfolios));
        }
    }, [portfolios]);

    // Notification State
    const [notifications, setNotifications] = useState<Notification[]>([]);

    // Modal State
    const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
    const [preSelectedAssetTicker, setPreSelectedAssetTicker] = useState<string | null>(null);

    // --- Achievement Checking Logic ---
    useEffect(() => {
        // Check achievements whenever portfolio changes
        if (activePortfolio && activePortfolio.id !== 'loading') {
            const stats = {
                totalTransactions: activePortfolio.transactions?.length || 0,
                loginStreak: loginStreak,
                annualDividendIncome: activePortfolio.holdings.reduce((sum, h) => {
                    const value = h.shares * h.currentPrice;
                    return sum + (value * h.dividendYield / 100);
                }, 0),
            };

            const newlyUnlocked = AchievementEngine.checkAchievements(
                activePortfolio,
                achievements,
                stats
            );

            if (newlyUnlocked.length > 0) {
                // Update achievements with newly unlocked ones
                setAchievements(prev => prev.map(a => {
                    const unlocked = newlyUnlocked.find(u => u.code === a.code);
                    return unlocked || a;
                }));
                // Add to new achievements for notifications
                setNewAchievements(prev => [...prev, ...newlyUnlocked]);
            }
        }
    }, [activePortfolio.totalValue, activePortfolio.holdings.length, activePortfolio.transactions?.length]);

    // --- 1. Fetch Portfolios List ---
    const fetchPortfoliosList = useCallback(async () => {
        if (!user) return;

        if (!isSupabaseConfigured) {
            if (typeof window !== 'undefined') {
                const saved = localStorage.getItem('wealthos_portfolios');
                if (saved) {
                    try {
                        const parsed = JSON.parse(saved);
                        setPortfolios(parsed);
                        if (parsed.length > 0 && !activePortfolioId) setActivePortfolioId(parsed[0].id);
                        return;
                    } catch (e) { console.error(e); }
                }
            }
            setPortfolios(MOCK_PORTFOLIOS_LIST);
            if (!activePortfolioId) setActivePortfolioId(MOCK_PORTFOLIOS_LIST[0].id);
            return;
        }

        const { data, error } = await supabase
            .from('portfolios')
            .select('id, name, type')
            .eq('user_id', user.id);

        if (error) {
            console.error('Error fetching portfolios:', error);
            return;
        }

        if (data && data.length > 0) {
            const summaries: PortfolioSummary[] = data.map(p => ({ id: p.id, name: p.name, type: p.type }));
            setPortfolios(summaries);
            // Only set default if none selected
            if (!activePortfolioId) {
                // Try to load saved default portfolio from localStorage
                let defaultId = null;
                try {
                    defaultId = localStorage.getItem('wealthos_default_portfolio');
                } catch (e) {
                    console.warn('Failed to load default portfolio:', e);
                }

                // Use saved default if it exists in the list, otherwise use first portfolio
                if (defaultId && data.find(p => p.id === defaultId)) {
                    setActivePortfolioId(defaultId);
                } else {
                    setActivePortfolioId(data[0].id);
                }
            }
        } else if (data && data.length === 0) {
            // Create a default portfolio if none exists
            addNewPortfolio('My First Portfolio', 'Mixed');
        }
    }, [user, activePortfolioId]);

    useEffect(() => {
        fetchPortfoliosList();
        fetchWatchlists();
    }, [user, fetchPortfoliosList]); // fetchPortfoliosList is stable due to useCallback

    // --- 2. Fetch Active Portfolio Data (Holdings, Txns, etc) ---
    const fetchPortfolioData = useCallback(async () => {
        if (!activePortfolioId || !user) return;

        if (!isSupabaseConfigured) {
            if (activePortfolioId === MOCK_PORTFOLIO.id || activePortfolioId === 'p1') {
                setActivePortfolio(MOCK_PORTFOLIO);
            } else {
                // Empty mock for other IDs
                setActivePortfolio({ ...EMPTY_PORTFOLIO, id: activePortfolioId, name: 'Mock Portfolio' });
            }
            return;
        }

        // Fetch Portfolio Details
        const { data: portData } = await supabase.from('portfolios').select('*').eq('id', activePortfolioId).single();

        // Fetch Holdings
        const { data: holdingsData } = await supabase.from('holdings').select('*').eq('portfolio_id', activePortfolioId);

        // Fetch Transactions
        const { data: txData } = await supabase.from('transactions').select('*').eq('portfolio_id', activePortfolioId).order('date', { ascending: false });

        // Fetch Manual Assets
        const { data: assetsData } = await supabase.from('manual_assets').select('*').eq('portfolio_id', activePortfolioId);

        // Fetch Liabilities
        const { data: liabData } = await supabase.from('liabilities').select('*').eq('portfolio_id', activePortfolioId);

        if (portData) {
            // Transform Snake Case (DB) to Camel Case (App)
            // Filter out holdings with zero or negative shares (fully sold positions)
            const mappedHoldings: Holding[] = (holdingsData || [])
                .filter(h => parseFloat(h.shares) > 0) // Only show holdings with positive shares
                .map(h => ({
                    id: h.id,
                    symbol: h.symbol,
                    name: h.name,
                    shares: parseFloat(h.shares),
                    avgPrice: parseFloat(h.avg_price),
                    // Use mock current price if not real-time, otherwise we'd need a price feed
                    currentPrice: MOCK_MARKET_ASSETS.find(m => m.symbol === h.symbol)?.currentPrice || parseFloat(h.avg_price),
                    assetType: h.asset_type as AssetType,
                    sector: h.sector || 'Diversified',
                    country: h.country || 'Global',
                    dividendYield: parseFloat(h.dividend_yield) || 0,
                    dividendGrowthYears: h.dividend_growth_years || 0, // Added dividendGrowthYears
                    safetyScore: h.safety_score || 50,
                    snowflake: h.snowflake_data || { value: 3, future: 3, past: 3, health: 3, dividend: 3, total: 15 },
                    targetAllocation: parseFloat(h.target_allocation) || 0,
                    logoUrl: `https://logo.clearbit.com/${h.name ? h.name.split(' ')[0] : 'google'}.com`
                }));

            const mappedTx: Transaction[] = (txData || []).map(t => ({
                id: t.id,
                date: t.date,
                type: t.type,
                symbol: t.symbol,
                shares: parseFloat(t.shares),
                price: parseFloat(t.price),
                totalValue: parseFloat(t.total_value) || (parseFloat(t.shares) * parseFloat(t.price))
            }));

            const mappedAssets: ManualAsset[] = (assetsData || []).map(a => ({
                id: a.id,
                name: a.name,
                type: a.type,
                value: parseFloat(a.value),
                currency: a.currency,
                purchaseDate: a.purchase_date,
                purchasePrice: parseFloat(a.purchase_price)
            }));

            const mappedLiabilities: Liability[] = (liabData || []).map(l => ({
                id: l.id,
                name: l.name,
                type: l.type,
                amount: parseFloat(l.amount),
                interestRate: parseFloat(l.interest_rate),
                monthlyPayment: parseFloat(l.monthly_payment)
            }));

            // Calculate Dynamic Total Value
            const calculatedTotalValue = mappedHoldings.reduce((sum, h) => sum + (h.shares * h.currentPrice), 0);

            setActivePortfolio({
                id: portData.id,
                name: portData.name,
                totalValue: calculatedTotalValue,
                cashBalance: parseFloat(portData.cash_balance) || 0,
                holdings: mappedHoldings,
                transactions: mappedTx,
                manualAssets: mappedAssets,
                liabilities: mappedLiabilities
            });
        }
    }, [activePortfolioId, user]);

    // Initial Load Effect
    useEffect(() => {
        fetchPortfolioData();
    }, [fetchPortfolioData]);

    // --- 3. Real-time Subscription Effect ---
    useEffect(() => {
        if (!activePortfolioId || !user || !isSupabaseConfigured) return;

        console.log('🔌 Subscribing to realtime updates for portfolio:', activePortfolioId);

        const channel = supabase
            .channel(`portfolio-${activePortfolioId}`)
            // Listen for changes to holdings
            .on('postgres_changes', { event: '*', schema: 'public', table: 'holdings', filter: `portfolio_id=eq.${activePortfolioId}` }, () => {
                console.log('⚡ Realtime: Holdings updated');
                fetchPortfolioData();
            })
            // Listen for changes to transactions
            .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `portfolio_id=eq.${activePortfolioId}` }, () => {
                console.log('⚡ Realtime: Transactions updated');
                fetchPortfolioData();
            })
            // Listen for changes to portfolio metadata (e.g. name, cash)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'portfolios', filter: `id=eq.${activePortfolioId}` }, () => {
                console.log('⚡ Realtime: Portfolio details updated');
                fetchPortfolioData();
            })
            // Listen for changes to liabilities
            .on('postgres_changes', { event: '*', schema: 'public', table: 'liabilities', filter: `portfolio_id=eq.${activePortfolioId}` }, () => {
                fetchPortfolioData();
            })
            // Listen for changes to manual assets
            .on('postgres_changes', { event: '*', schema: 'public', table: 'manual_assets', filter: `portfolio_id=eq.${activePortfolioId}` }, () => {
                fetchPortfolioData();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        }
    }, [activePortfolioId, user, fetchPortfolioData]);


    const fetchWatchlists = async () => {
        if (!user) return;
        if (!isSupabaseConfigured) {
            // Try loading from local storage first
            if (typeof window !== 'undefined') {
                const saved = localStorage.getItem('wealthos_watchlists');
                if (saved) {
                    try {
                        setWatchlists(JSON.parse(saved));
                        // Set active to first one if not set
                        const parsed = JSON.parse(saved);
                        if (parsed.length > 0 && !activeWatchlistId) setActiveWatchlistId(parsed[0].id);
                        return;
                    } catch (e) {
                        console.error("Failed to parse local watchlists", e);
                    }
                }
            }

            // Fallback to default if no local storage
            const defaultW = [{ id: 'w1', name: 'My First Watchlist', symbols: ['AAPL', 'TSLA', 'BTC'] }];
            setWatchlists(defaultW);
            setActiveWatchlistId('w1');
            return;
        }

        const { data } = await supabase.from('watchlists').select('*').eq('user_id', user.id);
        if (data && data.length > 0) {
            setWatchlists(data.map(w => ({ id: w.id, name: w.name, symbols: w.symbols || [] })));
            setActiveWatchlistId(data[0].id);
        } else {
            // Create default watchlist
            createWatchlist('My First Watchlist');
        }
    };

    // --- Actions ---

    const addNewPortfolio = async (name: string, type: 'Stock' | 'Crypto' | 'Mixed') => {
        if (!user) return;

        // Helper to update local storage safely
        const saveToLocalStorage = (newPortfolio: any) => {
            try {
                const saved = localStorage.getItem('wealthos_portfolios');
                const current = saved ? JSON.parse(saved) : [];
                // Check if already exists to avoid duplicates
                if (!current.find((p: any) => p.id === newPortfolio.id)) {
                    const updated = [...current, newPortfolio];
                    localStorage.setItem('wealthos_portfolios', JSON.stringify(updated));
                }
            } catch (e) {
                console.warn('Failed to save to localStorage:', e);
            }
        };

        if (!isSupabaseConfigured) {
            const newId = `mock-p-${Date.now()}`;
            const newPortfolio = { id: newId, name, type };
            setPortfolios(prev => [...prev, newPortfolio]);
            setActivePortfolioId(newId);
            saveToLocalStorage(newPortfolio);
            return;
        }

        try {
            // Create a timeout promise (3 seconds)
            const timeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Supabase request timed out')), 3000)
            );

            // Race Supabase against timeout
            const result = await Promise.race([
                supabase.from('portfolios').insert({
                    user_id: user.id,
                    name,
                    type,
                    cash_balance: 0
                }).select().single(),
                timeout
            ]) as any;

            const { data, error } = result;

            if (error) throw error;

            if (data) {
                setPortfolios(prev => [...prev, { id: data.id, name: data.name, type: data.type }]);
                setActivePortfolioId(data.id);
            }
        } catch (error) {
            console.error('Supabase portfolio creation failed/timed out, falling back to mock mode:', error);

            // Fallback to mock mode
            const newId = `mock-p-${Date.now()}`;
            const newPortfolio = { id: newId, name, type };

            setPortfolios(prev => [...prev, newPortfolio]);
            setActivePortfolioId(newId);
            saveToLocalStorage(newPortfolio);
        }
    };

    const importPortfolio = async (
        name: string,
        transactions: Array<{ symbol: string, name: string, date: string, type: 'BUY' | 'SELL', shares: number, price: number }>,
        portfolioId?: string
    ) => {
        if (!user) {
            console.error('Import failed: User not authenticated');
            throw new Error('User not authenticated. Please log in first.');
        }

        const targetPortfolioId = portfolioId || activePortfolioId;
        if (!targetPortfolioId) {
            console.error('Import failed: No portfolio selected');
            throw new Error('No portfolio selected. Please select or create a portfolio first.');
        }

        console.log(`Importing ${transactions.length} transactions to portfolio ${targetPortfolioId}`);
        console.log('Supabase configured:', isSupabaseConfigured);
        console.log('User ID:', user.id);

        if (!isSupabaseConfigured) {
            console.warn('Supabase not configured - running in mock mode');
            // Mock mode - just save to localStorage
            try {
                const mockData = {
                    portfolioId: targetPortfolioId,
                    transactions,
                    importedAt: new Date().toISOString()
                };
                localStorage.setItem(`wealthos_import_${targetPortfolioId}`, JSON.stringify(mockData));
                console.log('Mock mode: Saved to localStorage');
                return;
            } catch (error) {
                console.error('Failed to save to localStorage:', error);
                throw new Error('Failed to save data in mock mode');
            }
        }

        // Import transactions to database
        let successCount = 0;
        let errorCount = 0;

        for (const tx of transactions) {
            try {
                console.log(`Inserting transaction: ${tx.symbol} ${tx.type} ${tx.shares} @ ${tx.price}`);

                // Insert transaction
                const { data: txData, error: txError } = await supabase.from('transactions').insert({
                    portfolio_id: targetPortfolioId,
                    symbol: tx.symbol,
                    type: tx.type,
                    date: tx.date,
                    shares: tx.shares,
                    price: tx.price,
                    total_value: tx.shares * tx.price
                });

                if (txError) {
                    console.error(`Transaction insert error for ${tx.symbol}:`, txError);
                    errorCount++;
                    continue;
                }

                console.log(`Transaction inserted successfully for ${tx.symbol}`);

                // Upsert holding
                const { data: existingHoldings, error: selectError } = await supabase
                    .from('holdings')
                    .select('*')
                    .eq('portfolio_id', targetPortfolioId)
                    .eq('symbol', tx.symbol)
                    .maybeSingle();

                if (selectError) {
                    console.error(`Error checking existing holdings for ${tx.symbol}:`, selectError);
                    errorCount++;
                    continue;
                }

                if (tx.type === 'BUY') {
                    if (existingHoldings) {
                        // Update existing holding
                        const currentShares = existingHoldings.shares || 0;
                        const currentAvg = existingHoldings.avg_price || 0;
                        const newShares = currentShares + tx.shares;
                        const newAvg = ((currentShares * currentAvg) + (tx.shares * tx.price)) / newShares;

                        const { error: updateError } = await supabase.from('holdings').update({
                            shares: newShares,
                            avg_price: newAvg
                        }).eq('id', existingHoldings.id);

                        if (updateError) {
                            console.error(`Error updating holding for ${tx.symbol}:`, updateError);
                            errorCount++;
                        } else {
                            console.log(`Updated holding for ${tx.symbol}: ${newShares} shares @ ${newAvg}`);
                            successCount++;
                        }
                    } else {
                        // Create new holding
                        const { error: insertError } = await supabase.from('holdings').insert({
                            portfolio_id: targetPortfolioId,
                            symbol: tx.symbol,
                            name: tx.name,
                            shares: tx.shares,
                            avg_price: tx.price,
                            asset_type: 'STOCK'
                        });

                        if (insertError) {
                            console.error(`Error creating holding for ${tx.symbol}:`, insertError);
                            errorCount++;
                        } else {
                            console.log(`Created new holding for ${tx.symbol}: ${tx.shares} shares @ ${tx.price}`);
                            successCount++;
                        }
                    }
                } else if (tx.type === 'SELL') {
                    // Handle sell - reduce shares
                    if (existingHoldings) {
                        const newShares = Math.max(0, existingHoldings.shares - tx.shares);
                        if (newShares > 0) {
                            const { error: updateError } = await supabase.from('holdings').update({
                                shares: newShares
                            }).eq('id', existingHoldings.id);

                            if (updateError) {
                                console.error(`Error updating holding for ${tx.symbol}:`, updateError);
                                errorCount++;
                            } else {
                                console.log(`Updated holding for ${tx.symbol}: ${newShares} shares remaining`);
                                successCount++;
                            }
                        } else {
                            // Delete holding if shares reach 0
                            const { error: deleteError } = await supabase.from('holdings').delete().eq('id', existingHoldings.id);

                            if (deleteError) {
                                console.error(`Error deleting holding for ${tx.symbol}:`, deleteError);
                                errorCount++;
                            } else {
                                console.log(`Deleted holding for ${tx.symbol}: sold all shares`);
                                successCount++;
                            }
                        }
                    } else {
                        console.warn(`Cannot sell ${tx.symbol}: no existing holding found`);
                    }
                }
            } catch (error) {
                console.error(`Error importing transaction for ${tx.symbol}:`, error);
                errorCount++;
            }
        }

        console.log(`Import complete: ${successCount} successful, ${errorCount} errors`);

        // Don't throw error - let import complete even with some errors
        // The user can see the results in the database

        // Refresh portfolio data
        await fetchPortfolioData();

        console.log('Import complete!');
    };

    const syncBrokerData = async (
        providerId: string,
        credentials: any,
        portfolioId?: string
    ): Promise<{ success: boolean, error?: string }> => {
        if (!user) return { success: false, error: 'User not authenticated' };

        const targetPortfolioId = portfolioId || activePortfolioId;
        if (!targetPortfolioId) return { success: false, error: 'No portfolio selected' };

        console.log(`Syncing broker data from ${providerId} to portfolio ${targetPortfolioId}`);

        try {
            // Call backend API to fetch broker data
            const response = await fetch('http://localhost:8000/api/brokers/sync-with-credentials', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    provider_id: providerId,
                    credentials: credentials
                })
            });

            if (!response.ok) {
                throw new Error(`Backend API error: ${response.status}`);
            }

            const data = await response.json();

            if (!data.success) {
                return { success: false, error: data.error || 'Failed to fetch broker data' };
            }

            console.log(`Fetched ${data.holdings.length} holdings and ${data.transactions.length} transactions`);

            if (!isSupabaseConfigured) {
                console.log('Mock mode: Skipping database save');
                return { success: true };
            }

            // Save holdings to database
            for (const holding of data.holdings) {
                try {
                    // Check if holding already exists
                    const { data: existing } = await supabase
                        .from('holdings')
                        .select('*')
                        .eq('portfolio_id', targetPortfolioId)
                        .eq('symbol', holding.symbol)
                        .maybeSingle();

                    if (existing) {
                        // Update existing holding
                        await supabase.from('holdings').update({
                            shares: holding.shares,
                            avg_price: holding.avgPrice || holding.avg_price,
                            asset_type: holding.assetType || holding.asset_type || 'STOCK'
                        }).eq('id', existing.id);
                    } else {
                        // Insert new holding
                        await supabase.from('holdings').insert({
                            portfolio_id: targetPortfolioId,
                            symbol: holding.symbol,
                            name: holding.name || holding.symbol,
                            shares: holding.shares,
                            avg_price: holding.avgPrice || holding.avg_price || 0,
                            asset_type: holding.assetType || holding.asset_type || 'STOCK'
                        });
                    }
                } catch (error) {
                    console.error(`Error saving holding ${holding.symbol}:`, error);
                }
            }

            // Save transactions to database
            for (const tx of data.transactions) {
                try {
                    await supabase.from('transactions').insert({
                        portfolio_id: targetPortfolioId,
                        symbol: tx.symbol,
                        type: tx.type || tx.txType,
                        date: tx.date,
                        shares: tx.shares,
                        price: tx.price,
                        total_value: tx.totalValue || (tx.shares * tx.price)
                    });
                } catch (error) {
                    console.error(`Error saving transaction for ${tx.symbol}:`, error);
                }
            }

            // Refresh portfolio data
            await fetchPortfolioData();

            console.log('Broker data sync complete!');
            return { success: true };

        } catch (error) {
            console.error('Error syncing broker data:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    };


    const addTransaction = async (assetId: string, type: 'BUY' | 'SELL', shares: number, price: number, date: string) => {
        if (!activePortfolioId || !user) return;

        const marketAsset = MOCK_MARKET_ASSETS.find(a => a.id === assetId);
        if (!marketAsset) return;

        if (!isSupabaseConfigured) {
            // Mock Logic
            const newTx: Transaction = {
                id: `tx-${Date.now()}`,
                date,
                type,
                symbol: marketAsset.symbol,
                shares,
                price,
                totalValue: shares * price
            };

            // Update active portfolio state locally for mock mode
            const updatedTx = [newTx, ...activePortfolio.transactions];
            // Also need to update holdings in memory for mock...
            // This is complex to replicate fully, simplified:
            setActivePortfolio(prev => ({ ...prev, transactions: updatedTx }));

            const newNotif: Notification = {
                id: Date.now().toString(),
                type: 'success',
                title: 'Transaction Saved (Mock)',
                message: `Saved ${type} ${shares} ${marketAsset.symbol}`,
                timestamp: 'Just now',
                read: false
            };
            setNotifications(prev => [newNotif, ...prev]);
            return;
        }

        // 1. Insert Transaction
        await supabase.from('transactions').insert({
            portfolio_id: activePortfolioId,
            symbol: marketAsset.symbol,
            type,
            date,
            shares,
            price,
            total_value: shares * price
        });

        // 2. Upsert Holding (Simplified logic - in real app, use DB trigger or calculation)
        const existingHolding = activePortfolio.holdings.find(h => h.symbol === marketAsset.symbol);

        if (type === 'BUY') {
            const currentShares = existingHolding?.shares || 0;
            const currentAvg = existingHolding?.avgPrice || 0;
            const newShares = currentShares + shares;
            const newAvg = ((currentShares * currentAvg) + (shares * price)) / newShares;

            if (existingHolding) {
                await supabase.from('holdings').update({
                    shares: newShares,
                    avg_price: newAvg
                }).eq('id', existingHolding.id);
            } else {
                await supabase.from('holdings').insert({
                    portfolio_id: activePortfolioId,
                    symbol: marketAsset.symbol,
                    name: marketAsset.name,
                    shares: shares,
                    avg_price: price,
                    asset_type: marketAsset.assetType,
                    sector: marketAsset.sector,
                    country: marketAsset.country,
                    dividend_yield: marketAsset.dividendYield,
                    safety_score: marketAsset.safetyScore,
                    snowflake_data: marketAsset.snowflake
                });
            }
        }

        // NOTE: State update will happen automatically via Realtime subscription!
        const newNotif: Notification = {
            id: Date.now().toString(),
            type: 'success',
            title: 'Transaction Saved',
            message: `Saved ${type} ${shares} ${marketAsset.symbol}`,
            timestamp: 'Just now',
            read: false
        };
        setNotifications(prev => [newNotif, ...prev]);
    };

    const addManualAsset = async (asset: Omit<ManualAsset, 'id'>) => {
        if (!activePortfolioId) return;
        if (!isSupabaseConfigured) return; // Skip in mock for now
        await supabase.from('manual_assets').insert({
            portfolio_id: activePortfolioId,
            name: asset.name,
            type: asset.type,
            value: asset.value,
            currency: asset.currency,
            purchase_date: asset.purchaseDate,
            purchase_price: asset.purchasePrice
        });
    };

    const addLiability = async (liability: Omit<Liability, 'id'>) => {
        if (!activePortfolioId) return;
        if (!isSupabaseConfigured) return; // Skip in mock for now
        await supabase.from('liabilities').insert({
            portfolio_id: activePortfolioId,
            name: liability.name,
            type: liability.type,
            amount: liability.amount,
            interest_rate: liability.interestRate,
            monthly_payment: liability.monthlyPayment
        });
    };

    const createWatchlist = async (name: string) => {
        if (!user) return;
        if (!isSupabaseConfigured) {
            setWatchlists(prev => [...prev, { id: `w-${Date.now()}`, name, symbols: [] }]);
            return;
        }
        const { data } = await supabase.from('watchlists').insert({
            user_id: user.id,
            name,
            symbols: []
        }).select().single();

        if (data) {
            setWatchlists(prev => [...prev, { id: data.id, name: data.name, symbols: [] }]);
            setActiveWatchlistId(data.id);
        }
    };

    const toggleWatchlist = async (symbol: string) => {
        const watchlist = watchlists.find(w => w.id === activeWatchlistId);
        if (!watchlist) return;

        const exists = watchlist.symbols.includes(symbol);
        const newSymbols = exists
            ? watchlist.symbols.filter(s => s !== symbol)
            : [...watchlist.symbols, symbol];

        // Optimistic update
        setWatchlists(prev => prev.map(w => w.id === activeWatchlistId ? { ...w, symbols: newSymbols } : w));

        if (isSupabaseConfigured) {
            await supabase.from('watchlists').update({ symbols: newSymbols }).eq('id', activeWatchlistId);
        }
    };

    // Helpers
    const switchPortfolio = (id: string) => {
        setActivePortfolioId(id);
        // Save selected portfolio as default
        try {
            localStorage.setItem('wealthos_default_portfolio', id);
        } catch (e) {
            console.warn('Failed to save default portfolio:', e);
        }
    };
    const switchView = (view: ViewState) => setActiveView(view);
    const viewStock = (symbol: string) => { setSelectedResearchSymbol(symbol); setActiveView('research'); };
    const markAsRead = (id: string) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    const clearNotifications = () => setNotifications([]);
    const openAddAssetModal = (ticker?: string) => { setPreSelectedAssetTicker(ticker || null); setIsAddAssetModalOpen(true); };
    const closeAddAssetModal = () => { setIsAddAssetModalOpen(false); setPreSelectedAssetTicker(null); };
    const switchWatchlist = (id: string) => setActiveWatchlistId(id);

    // Portfolio Management Functions
    const renamePortfolio = (id: string, newName: string) => {
        setPortfolios(prev => prev.map(p => p.id === id ? { ...p, name: newName } : p));
        if (activePortfolioId === id) {
            setActivePortfolio(prev => ({ ...prev, name: newName }));
        }
    };

    const deletePortfolio = async (id: string) => {
        if (portfolios.length <= 1) {
            alert('Cannot delete the last portfolio');
            return;
        }

        // Confirm deletion
        const portfolio = portfolios.find(p => p.id === id);
        if (!confirm(`Are you sure you want to delete "${portfolio?.name}"? This action cannot be undone.`)) {
            return;
        }

        // Delete from database if configured
        if (isSupabaseConfigured && user) {
            try {
                // Delete all related data first
                await supabase.from('holdings').delete().eq('portfolio_id', id);
                await supabase.from('transactions').delete().eq('portfolio_id', id);
                await supabase.from('manual_assets').delete().eq('portfolio_id', id);
                await supabase.from('liabilities').delete().eq('portfolio_id', id);

                // Delete the portfolio itself
                await supabase.from('portfolios').delete().eq('id', id);
            } catch (error) {
                console.error('Error deleting portfolio from database:', error);
                alert('Failed to delete portfolio from database. Please try again.');
                return;
            }
        }

        // Update local state
        setPortfolios(prev => {
            const updated = prev.filter(p => p.id !== id);

            // Save to localStorage
            try {
                localStorage.setItem('wealthos_portfolios', JSON.stringify(updated));
            } catch (e) {
                console.warn('Failed to save to localStorage:', e);
            }

            return updated;
        });

        // If deleting active portfolio, switch to another one
        if (activePortfolioId === id) {
            const remaining = portfolios.filter(p => p.id !== id);
            if (remaining.length > 0) {
                switchPortfolio(remaining[0].id);
            }
        }
    };

    // Watchlist Management Functions
    const renameWatchlist = (id: string, newName: string) => {
        setWatchlists(prev => prev.map(w => w.id === id ? { ...w, name: newName } : w));
    };

    const deleteWatchlist = (id: string) => {
        if (watchlists.length <= 1) {
            alert('Cannot delete the last watchlist');
            return;
        }
        setWatchlists(prev => prev.filter(w => w.id !== id));
        if (activeWatchlistId === id) {
            const remaining = watchlists.filter(w => w.id !== id);
            if (remaining.length > 0) {
                switchWatchlist(remaining[0].id);
            }
        }
    };

    const addStockToWatchlist = (watchlistId: string, symbol: string) => {
        setWatchlists(prev => prev.map(w => {
            if (w.id === watchlistId && !w.symbols.includes(symbol)) {
                return { ...w, symbols: [...w.symbols, symbol] };
            }
            return w;
        }));
    };

    const removeStockFromWatchlist = (watchlistId: string, symbol: string) => {
        setWatchlists(prev => prev.map(w => {
            if (w.id === watchlistId) {
                return { ...w, symbols: w.symbols.filter(s => s !== symbol) };
            }
            return w;
        }));
    };

    // --- Goal Management Functions ---
    const addGoal = (goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
        const newGoal: Goal = {
            ...goalData,
            id: `goal-${Date.now()}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        setGoals(prev => [...prev, newGoal]);
    };

    const updateGoal = (id: string, goalData: Partial<Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>>) => {
        setGoals(prev => prev.map(goal =>
            goal.id === id
                ? { ...goal, ...goalData, updatedAt: new Date().toISOString() }
                : goal
        ));
    };

    const deleteGoal = (id: string) => {
        setGoals(prev => prev.filter(goal => goal.id !== id));
    };

    // --- Achievement Management Functions ---
    const dismissAchievement = (id: string) => {
        setNewAchievements(prev => prev.filter(a => a.id !== id));
    };

    // --- Holding Management ---
    const removeHolding = async (id: string) => {
        if (!activePortfolioId) return;

        // Optimistic update
        const updatedHoldings = activePortfolio.holdings.filter(h => h.id !== id);
        setActivePortfolio(prev => ({ ...prev, holdings: updatedHoldings }));

        if (isSupabaseConfigured) {
            await supabase.from('holdings').delete().eq('id', id);
        }
    };

    const updateHolding = async (id: string, updates: Partial<Holding>) => {
        if (!activePortfolioId) return;

        // Optimistic update
        const updatedHoldings = activePortfolio.holdings.map(h =>
            h.id === id ? { ...h, ...updates } : h
        );
        setActivePortfolio(prev => ({ ...prev, holdings: updatedHoldings }));

        if (isSupabaseConfigured) {
            // Map camelCase to snake_case for DB
            const dbUpdates: any = {};
            if (updates.shares !== undefined) dbUpdates.shares = updates.shares;
            if (updates.avgPrice !== undefined) dbUpdates.avg_price = updates.avgPrice;
            if (updates.targetAllocation !== undefined) dbUpdates.target_allocation = updates.targetAllocation;

            if (Object.keys(dbUpdates).length > 0) {
                await supabase.from('holdings').update(dbUpdates).eq('id', id);
            }
        }
    };

    return (
        <PortfolioContext.Provider value={{
            portfolios,
            activePortfolio,
            activePortfolioId,
            switchPortfolio,
            addNewPortfolio,
            importPortfolio,
            syncBrokerData,
            renamePortfolio,
            deletePortfolio,
            addTransaction,
            addManualAsset,
            addLiability,
            watchlists,
            activeWatchlistId,
            toggleWatchlist,
            createWatchlist,
            switchWatchlist,
            renameWatchlist,
            deleteWatchlist,
            addStockToWatchlist,
            removeStockFromWatchlist,
            activeView,
            switchView,
            selectedResearchSymbol,
            viewStock,
            notifications,
            markAsRead,
            clearNotifications,
            isAddAssetModalOpen,
            preSelectedAssetTicker,
            openAddAssetModal,
            closeAddAssetModal,

            // Goals
            goals,
            addGoal,
            updateGoal,
            deleteGoal,

            // Achievements
            achievements,
            newAchievements,
            dismissAchievement,
            removeHolding,
            updateHolding,
        }}
        >
            {children}
        </PortfolioContext.Provider>
    );
};

export const usePortfolio = () => {
    const context = useContext(PortfolioContext);
    if (context === undefined) {
        throw new Error('usePortfolio must be used within a PortfolioProvider');
    }
    return context;
};