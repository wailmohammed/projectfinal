-- WealthOS Phase 4: Premium Features Database Schema
-- This schema adds support for:
-- 1. Expert Insights Platform
-- 2. ML Predictions
-- 3. Cryptocurrency Integration
-- 4. Real Estate Tracking
-- 5. Investment Simulator
-- 6. Webinars
-- 7. Public API

-- ============================================
-- 1. EXPERT INSIGHTS PLATFORM
-- ============================================

-- Expert profiles with verification
CREATE TABLE IF NOT EXISTS expert_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    verified BOOLEAN DEFAULT false,
    verification_date TIMESTAMP,
    expertise_areas TEXT[],
    bio TEXT,
    track_record JSONB, -- {total_return: 15.5, years_experience: 10, win_rate: 0.75}
    rating DECIMAL(3,2) DEFAULT 0.00,
    total_followers INTEGER DEFAULT 0,
    total_insights INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Expert insights and analysis
CREATE TABLE IF NOT EXISTS expert_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expert_id UUID REFERENCES expert_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    symbols TEXT[], -- Related stock symbols
    category TEXT, -- 'analysis', 'trade_idea', 'market_outlook', 'education'
    premium BOOLEAN DEFAULT false,
    price DECIMAL(10,2) DEFAULT 0.00,
    views INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    published_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Insight likes
CREATE TABLE IF NOT EXISTS insight_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    insight_id UUID REFERENCES expert_insights(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(insight_id, user_id)
);

-- Insight comments
CREATE TABLE IF NOT EXISTS insight_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    insight_id UUID REFERENCES expert_insights(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Expert followers
CREATE TABLE IF NOT EXISTS expert_followers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expert_id UUID REFERENCES expert_profiles(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(expert_id, user_id)
);

-- ============================================
-- 2. ML PREDICTIONS
-- ============================================

-- ML model predictions
CREATE TABLE IF NOT EXISTS ml_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol TEXT NOT NULL,
    prediction_type TEXT NOT NULL, -- 'price', 'dividend_cut', 'earnings', 'volatility'
    model_version TEXT NOT NULL,
    prediction_value DECIMAL(15,4),
    confidence_score DECIMAL(3,2), -- 0.00 to 1.00
    prediction_date DATE NOT NULL,
    target_date DATE, -- When the prediction is for
    actual_value DECIMAL(15,4),
    accuracy_score DECIMAL(3,2), -- Calculated after actual value is known
    metadata JSONB, -- Additional model-specific data
    created_at TIMESTAMP DEFAULT NOW()
);

-- Model performance tracking
CREATE TABLE IF NOT EXISTS ml_model_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_version TEXT NOT NULL,
    model_type TEXT NOT NULL,
    accuracy DECIMAL(5,4),
    precision_score DECIMAL(5,4),
    recall DECIMAL(5,4),
    f1_score DECIMAL(5,4),
    total_predictions INTEGER DEFAULT 0,
    evaluation_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- 3. CRYPTOCURRENCY INTEGRATION
-- ============================================

-- User crypto wallets
CREATE TABLE IF NOT EXISTS crypto_wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_address TEXT NOT NULL,
    blockchain TEXT NOT NULL, -- 'ethereum', 'bsc', 'polygon', 'solana', 'bitcoin'
    wallet_type TEXT, -- 'metamask', 'coinbase', 'ledger', 'trezor'
    label TEXT,
    is_active BOOLEAN DEFAULT true,
    last_synced_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Crypto holdings
CREATE TABLE IF NOT EXISTS crypto_holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID REFERENCES crypto_wallets(id) ON DELETE CASCADE,
    token_address TEXT NOT NULL,
    token_symbol TEXT NOT NULL,
    token_name TEXT,
    balance DECIMAL(30,18),
    usd_value DECIMAL(15,2),
    cost_basis DECIMAL(15,2),
    last_updated TIMESTAMP DEFAULT NOW()
);

-- DeFi positions
CREATE TABLE IF NOT EXISTS defi_positions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID REFERENCES crypto_wallets(id) ON DELETE CASCADE,
    protocol TEXT NOT NULL, -- 'uniswap', 'aave', 'compound', 'curve'
    position_type TEXT NOT NULL, -- 'liquidity', 'lending', 'borrowing', 'staking'
    tokens JSONB, -- [{symbol: 'ETH', amount: 1.5}, {symbol: 'USDC', amount: 3000}]
    usd_value DECIMAL(15,2),
    apy DECIMAL(5,2),
    rewards_earned DECIMAL(15,2),
    last_updated TIMESTAMP DEFAULT NOW()
);

-- NFT holdings
CREATE TABLE IF NOT EXISTS nft_holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID REFERENCES crypto_wallets(id) ON DELETE CASCADE,
    contract_address TEXT NOT NULL,
    token_id TEXT NOT NULL,
    collection_name TEXT,
    token_name TEXT,
    image_url TEXT,
    floor_price DECIMAL(15,4),
    last_sale_price DECIMAL(15,4),
    metadata JSONB,
    last_updated TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- 4. REAL ESTATE TRACKING
-- ============================================

-- Real estate properties
CREATE TABLE IF NOT EXISTS real_estate_properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    property_type TEXT, -- 'residential', 'commercial', 'land', 'multi_family'
    purchase_price DECIMAL(15,2),
    purchase_date DATE,
    current_value DECIMAL(15,2),
    mortgage_balance DECIMAL(15,2),
    mortgage_rate DECIMAL(5,4),
    mortgage_term_months INTEGER,
    monthly_rent DECIMAL(10,2),
    monthly_expenses DECIMAL(10,2),
    square_feet INTEGER,
    bedrooms INTEGER,
    bathrooms DECIMAL(3,1),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Property value history
CREATE TABLE IF NOT EXISTS property_value_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES real_estate_properties(id) ON DELETE CASCADE,
    value DECIMAL(15,2) NOT NULL,
    source TEXT, -- 'zillow', 'redfin', 'manual'
    recorded_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- 5. INVESTMENT SIMULATOR
-- ============================================

-- Simulator portfolios
CREATE TABLE IF NOT EXISTS simulator_portfolios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    starting_cash DECIMAL(15,2) DEFAULT 100000.00,
    current_cash DECIMAL(15,2),
    total_value DECIMAL(15,2),
    total_return DECIMAL(10,2),
    total_return_pct DECIMAL(5,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Simulator trades
CREATE TABLE IF NOT EXISTS simulator_trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    portfolio_id UUID REFERENCES simulator_portfolios(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    action TEXT NOT NULL, -- 'BUY', 'SELL'
    shares DECIMAL(10,4),
    price DECIMAL(10,2),
    total_cost DECIMAL(15,2),
    commission DECIMAL(10,2) DEFAULT 0.00,
    executed_at TIMESTAMP DEFAULT NOW()
);

-- Simulator holdings
CREATE TABLE IF NOT EXISTS simulator_holdings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    portfolio_id UUID REFERENCES simulator_portfolios(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    shares DECIMAL(10,4),
    avg_cost DECIMAL(10,2),
    current_price DECIMAL(10,2),
    current_value DECIMAL(15,2),
    unrealized_gain DECIMAL(15,2),
    unrealized_gain_pct DECIMAL(5,2),
    last_updated TIMESTAMP DEFAULT NOW(),
    UNIQUE(portfolio_id, symbol)
);

-- Simulator challenges
CREATE TABLE IF NOT EXISTS simulator_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    starting_cash DECIMAL(15,2) DEFAULT 100000.00,
    duration_days INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    rules JSONB, -- {max_position_size: 0.2, allowed_sectors: ['tech', 'finance']}
    prize_description TEXT,
    status TEXT DEFAULT 'upcoming', -- 'upcoming', 'active', 'completed'
    created_at TIMESTAMP DEFAULT NOW()
);

-- Challenge participants
CREATE TABLE IF NOT EXISTS challenge_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_id UUID REFERENCES simulator_challenges(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    portfolio_id UUID REFERENCES simulator_portfolios(id) ON DELETE CASCADE,
    final_value DECIMAL(15,2),
    final_return_pct DECIMAL(5,2),
    rank INTEGER,
    joined_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(challenge_id, user_id)
);

-- ============================================
-- 6. WEBINARS
-- ============================================

-- Webinars
CREATE TABLE IF NOT EXISTS webinars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    host_id UUID REFERENCES expert_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    scheduled_at TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    max_attendees INTEGER,
    is_premium BOOLEAN DEFAULT false,
    price DECIMAL(10,2) DEFAULT 0.00,
    recording_url TEXT,
    thumbnail_url TEXT,
    status TEXT DEFAULT 'scheduled', -- 'scheduled', 'live', 'completed', 'cancelled'
    actual_attendees INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Webinar registrations
CREATE TABLE IF NOT EXISTS webinar_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    webinar_id UUID REFERENCES webinars(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    payment_status TEXT DEFAULT 'pending', -- 'pending', 'paid', 'refunded'
    payment_amount DECIMAL(10,2),
    registered_at TIMESTAMP DEFAULT NOW(),
    attended BOOLEAN DEFAULT false,
    attendance_duration_minutes INTEGER,
    UNIQUE(webinar_id, user_id)
);

-- Webinar Q&A
CREATE TABLE IF NOT EXISTS webinar_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    webinar_id UUID REFERENCES webinars(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT,
    answered_at TIMESTAMP,
    upvotes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- 7. PUBLIC API
-- ============================================

-- API keys
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    key_hash TEXT NOT NULL UNIQUE,
    key_prefix TEXT NOT NULL, -- First 8 chars for display
    name TEXT NOT NULL,
    scopes TEXT[], -- ['read:portfolio', 'write:trades', 'read:predictions']
    rate_limit INTEGER DEFAULT 1000, -- requests per hour
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    revoked BOOLEAN DEFAULT false,
    revoked_at TIMESTAMP
);

-- API usage logs
CREATE TABLE IF NOT EXISTS api_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id UUID REFERENCES api_keys(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    status_code INTEGER,
    response_time_ms INTEGER,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- API rate limit tracking
CREATE TABLE IF NOT EXISTS api_rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id UUID REFERENCES api_keys(id) ON DELETE CASCADE,
    window_start TIMESTAMP NOT NULL,
    request_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(api_key_id, window_start)
);

-- ============================================
-- INDEXES
-- ============================================

-- Expert Insights
CREATE INDEX idx_expert_insights_expert ON expert_insights(expert_id);
CREATE INDEX idx_expert_insights_published ON expert_insights(published_at DESC);
CREATE INDEX idx_expert_insights_symbols ON expert_insights USING GIN(symbols);
CREATE INDEX idx_insight_likes_insight ON insight_likes(insight_id);
CREATE INDEX idx_insight_comments_insight ON insight_comments(insight_id);
CREATE INDEX idx_expert_followers_expert ON expert_followers(expert_id);

-- ML Predictions
CREATE INDEX idx_ml_predictions_symbol ON ml_predictions(symbol);
CREATE INDEX idx_ml_predictions_date ON ml_predictions(prediction_date DESC);
CREATE INDEX idx_ml_predictions_type ON ml_predictions(prediction_type);
CREATE INDEX idx_ml_model_performance_version ON ml_model_performance(model_version);

-- Crypto
CREATE INDEX idx_crypto_wallets_user ON crypto_wallets(user_id);
CREATE INDEX idx_crypto_holdings_wallet ON crypto_holdings(wallet_id);
CREATE INDEX idx_defi_positions_wallet ON defi_positions(wallet_id);
CREATE INDEX idx_nft_holdings_wallet ON nft_holdings(wallet_id);

-- Real Estate
CREATE INDEX idx_properties_user ON real_estate_properties(user_id);
CREATE INDEX idx_property_history_property ON property_value_history(property_id);

-- Simulator
CREATE INDEX idx_simulator_portfolios_user ON simulator_portfolios(user_id);
CREATE INDEX idx_simulator_trades_portfolio ON simulator_trades(portfolio_id);
CREATE INDEX idx_simulator_holdings_portfolio ON simulator_holdings(portfolio_id);
CREATE INDEX idx_challenge_participants_challenge ON challenge_participants(challenge_id);

-- Webinars
CREATE INDEX idx_webinars_host ON webinars(host_id);
CREATE INDEX idx_webinars_scheduled ON webinars(scheduled_at);
CREATE INDEX idx_webinar_registrations_webinar ON webinar_registrations(webinar_id);
CREATE INDEX idx_webinar_questions_webinar ON webinar_questions(webinar_id);

-- API
CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_usage_key ON api_usage(api_key_id);
CREATE INDEX idx_api_usage_created ON api_usage(created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE expert_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE expert_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expert_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_model_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE crypto_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE crypto_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE defi_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE nft_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE real_estate_properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_value_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulator_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulator_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulator_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulator_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE webinars ENABLE ROW LEVEL SECURITY;
ALTER TABLE webinar_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE webinar_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Expert Profiles
CREATE POLICY "Users can view all expert profiles"
    ON expert_profiles FOR SELECT
    USING (true);

CREATE POLICY "Users can update own expert profile"
    ON expert_profiles FOR UPDATE
    USING (auth.uid() = user_id);

-- RLS Policies: Expert Insights
CREATE POLICY "Users can view published insights"
    ON expert_insights FOR SELECT
    USING (published_at IS NOT NULL);

CREATE POLICY "Experts can manage own insights"
    ON expert_insights FOR ALL
    USING (expert_id IN (SELECT id FROM expert_profiles WHERE user_id = auth.uid()));

-- RLS Policies: Crypto Wallets
CREATE POLICY "Users can manage own crypto wallets"
    ON crypto_wallets FOR ALL
    USING (user_id = auth.uid());

CREATE POLICY "Users can view own crypto holdings"
    ON crypto_holdings FOR SELECT
    USING (wallet_id IN (SELECT id FROM crypto_wallets WHERE user_id = auth.uid()));

-- RLS Policies: Real Estate
CREATE POLICY "Users can manage own properties"
    ON real_estate_properties FOR ALL
    USING (user_id = auth.uid());

-- RLS Policies: Simulator
CREATE POLICY "Users can manage own simulator portfolios"
    ON simulator_portfolios FOR ALL
    USING (user_id = auth.uid());

CREATE POLICY "Users can view own simulator trades"
    ON simulator_trades FOR SELECT
    USING (portfolio_id IN (SELECT id FROM simulator_portfolios WHERE user_id = auth.uid()));

-- RLS Policies: Webinars
CREATE POLICY "Users can view all webinars"
    ON webinars FOR SELECT
    USING (true);

CREATE POLICY "Experts can manage own webinars"
    ON webinars FOR ALL
    USING (host_id IN (SELECT id FROM expert_profiles WHERE user_id = auth.uid()));

-- RLS Policies: API Keys
CREATE POLICY "Users can manage own API keys"
    ON api_keys FOR ALL
    USING (user_id = auth.uid());

CREATE POLICY "Users can view own API usage"
    ON api_usage FOR SELECT
    USING (api_key_id IN (SELECT id FROM api_keys WHERE user_id = auth.uid()));

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Update expert follower count
CREATE OR REPLACE FUNCTION update_expert_follower_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE expert_profiles 
        SET total_followers = total_followers + 1
        WHERE id = NEW.expert_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE expert_profiles 
        SET total_followers = total_followers - 1
        WHERE id = OLD.expert_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_expert_followers
AFTER INSERT OR DELETE ON expert_followers
FOR EACH ROW EXECUTE FUNCTION update_expert_follower_count();

-- Update insight likes count
CREATE OR REPLACE FUNCTION update_insight_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE expert_insights 
        SET likes = likes + 1
        WHERE id = NEW.insight_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE expert_insights 
        SET likes = likes - 1
        WHERE id = OLD.insight_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_insight_likes
AFTER INSERT OR DELETE ON insight_likes
FOR EACH ROW EXECUTE FUNCTION update_insight_likes_count();

-- Update insight comments count
CREATE OR REPLACE FUNCTION update_insight_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE expert_insights 
        SET comments_count = comments_count + 1
        WHERE id = NEW.insight_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE expert_insights 
        SET comments_count = comments_count - 1
        WHERE id = OLD.insight_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_insight_comments
AFTER INSERT OR DELETE ON insight_comments
FOR EACH ROW EXECUTE FUNCTION update_insight_comments_count();

-- Update simulator portfolio value
CREATE OR REPLACE FUNCTION update_simulator_portfolio_value()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE simulator_portfolios
    SET total_value = current_cash + COALESCE((
        SELECT SUM(current_value)
        FROM simulator_holdings
        WHERE portfolio_id = NEW.portfolio_id
    ), 0),
    updated_at = NOW()
    WHERE id = NEW.portfolio_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_portfolio_value
AFTER INSERT OR UPDATE ON simulator_holdings
FOR EACH ROW EXECUTE FUNCTION update_simulator_portfolio_value();
