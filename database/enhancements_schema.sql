-- WealthOS Database Schema - Enhancements
-- Phase 1-3 Feature Persistence Tables

-- ============================================
-- PHASE 1: Core Features
-- ============================================

-- Achievement System
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  achievement_id VARCHAR(50) NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT NOW(),
  progress DECIMAL(5,2) DEFAULT 0,
  tier VARCHAR(20),
  notified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_unlocked ON user_achievements(unlocked_at DESC);

-- Achievement Points & Levels
CREATE TABLE IF NOT EXISTS achievement_points (
  user_id UUID PRIMARY KEY ,
  total_points INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  rank VARCHAR(50),
  last_updated TIMESTAMP DEFAULT NOW()
);

-- Financial Goals
CREATE TABLE IF NOT EXISTS financial_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(50) NOT NULL,
  target_amount DECIMAL(15,2) NOT NULL,
  current_amount DECIMAL(15,2) DEFAULT 0,
  target_date DATE,
  monthly_contribution DECIMAL(10,2),
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_financial_goals_user ON financial_goals(user_id);
CREATE INDEX idx_financial_goals_status ON financial_goals(status);

-- Goal Milestones
CREATE TABLE IF NOT EXISTS goal_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES financial_goals(id) ON DELETE CASCADE,
  percentage INTEGER NOT NULL,
  reached_at TIMESTAMP NOT NULL DEFAULT NOW(),
  amount DECIMAL(15,2) NOT NULL,
  notified BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_goal_milestones_goal ON goal_milestones(goal_id);

-- Dividend Streak History
CREATE TABLE IF NOT EXISTS dividend_streak_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  symbol VARCHAR(10) NOT NULL,
  streak_years INTEGER NOT NULL,
  last_increase_date DATE,
  recorded_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_dividend_streak_user_symbol ON dividend_streak_history(user_id, symbol);
CREATE INDEX idx_dividend_streak_recorded ON dividend_streak_history(recorded_at DESC);

-- ============================================
-- PHASE 2: Advanced Analytics
-- ============================================

-- Tax-Loss Harvesting History
CREATE TABLE IF NOT EXISTS tax_harvest_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  symbol VARCHAR(10) NOT NULL,
  shares DECIMAL(15,4) NOT NULL,
  cost_basis DECIMAL(15,2) NOT NULL,
  sale_price DECIMAL(15,2) NOT NULL,
  loss_amount DECIMAL(15,2) NOT NULL,
  tax_savings DECIMAL(15,2) NOT NULL,
  tax_rate DECIMAL(5,2),
  executed_at TIMESTAMP NOT NULL DEFAULT NOW(),
  replacement_symbol VARCHAR(10),
  wash_sale_risk BOOLEAN DEFAULT FALSE,
  notes TEXT
);

CREATE INDEX idx_tax_harvest_user ON tax_harvest_history(user_id);
CREATE INDEX idx_tax_harvest_executed ON tax_harvest_history(executed_at DESC);
CREATE INDEX idx_tax_harvest_symbol ON tax_harvest_history(symbol);

-- Dividend Payments
CREATE TABLE IF NOT EXISTS dividend_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  symbol VARCHAR(10) NOT NULL,
  ex_date DATE NOT NULL,
  payment_date DATE NOT NULL,
  record_date DATE,
  amount DECIMAL(10,4) NOT NULL,
  shares DECIMAL(15,4) NOT NULL,
  total_payment DECIMAL(15,2) NOT NULL,
  frequency VARCHAR(20),
  status VARCHAR(20) DEFAULT 'pending',
  received_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_dividend_payments_user ON dividend_payments(user_id);
CREATE INDEX idx_dividend_payments_symbol ON dividend_payments(symbol);
CREATE INDEX idx_dividend_payments_date ON dividend_payments(payment_date DESC);
CREATE INDEX idx_dividend_payments_status ON dividend_payments(status);

-- Rebalancing Plans
CREATE TABLE IF NOT EXISTS rebalancing_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  portfolio_id UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  executed_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending',
  total_trades INTEGER DEFAULT 0,
  estimated_cost DECIMAL(10,2),
  tax_impact DECIMAL(10,2),
  drift_threshold DECIMAL(5,2),
  notes TEXT
);

CREATE INDEX idx_rebalancing_plans_user ON rebalancing_plans(user_id);
CREATE INDEX idx_rebalancing_plans_status ON rebalancing_plans(status);
CREATE INDEX idx_rebalancing_plans_created ON rebalancing_plans(created_at DESC);

-- Rebalancing Trades
CREATE TABLE IF NOT EXISTS rebalancing_trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES rebalancing_plans(id) ON DELETE CASCADE,
  symbol VARCHAR(10) NOT NULL,
  action VARCHAR(10) NOT NULL,
  shares DECIMAL(15,4) NOT NULL,
  price DECIMAL(10,2),
  amount DECIMAL(15,2),
  executed BOOLEAN DEFAULT FALSE,
  executed_at TIMESTAMP
);

CREATE INDEX idx_rebalancing_trades_plan ON rebalancing_trades(plan_id);

-- Risk Snapshots
CREATE TABLE IF NOT EXISTS risk_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  portfolio_id UUID,
  beta DECIMAL(10,4),
  sharpe_ratio DECIMAL(10,4),
  sortino_ratio DECIMAL(10,4),
  max_drawdown DECIMAL(10,4),
  volatility DECIMAL(10,4),
  var_95 DECIMAL(10,4),
  cvar_95 DECIMAL(10,4),
  recorded_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_risk_snapshots_user ON risk_snapshots(user_id);
CREATE INDEX idx_risk_snapshots_recorded ON risk_snapshots(recorded_at DESC);

-- ============================================
-- PHASE 3: AI & Automation
-- ============================================

-- AI Insights History
CREATE TABLE IF NOT EXISTS ai_insights_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  portfolio_id UUID,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  confidence DECIMAL(3,2),
  priority VARCHAR(20),
  actionable BOOLEAN DEFAULT FALSE,
  action VARCHAR(200),
  related_symbol VARCHAR(10),
  dismissed BOOLEAN DEFAULT FALSE,
  dismissed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_ai_insights_user ON ai_insights_history(user_id);
CREATE INDEX idx_ai_insights_created ON ai_insights_history(created_at DESC);
CREATE INDEX idx_ai_insights_type ON ai_insights_history(type);


-- Alerts (Drop and recreate to ensure correct schema)
DROP TABLE IF EXISTS alerts CASCADE;
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type VARCHAR(50) NOT NULL,
  symbol VARCHAR(10),
  name VARCHAR(200) NOT NULL,
  condition VARCHAR(20) NOT NULL,
  threshold DECIMAL(15,2) NOT NULL,
  current_value DECIMAL(15,2),
  triggered BOOLEAN DEFAULT FALSE,
  triggered_at TIMESTAMP,
  enabled BOOLEAN DEFAULT TRUE,
  notification_channels TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_alerts_user ON alerts(user_id);
CREATE INDEX idx_alerts_enabled ON alerts(enabled);
CREATE INDEX idx_alerts_triggered ON alerts(triggered);
CREATE INDEX idx_alerts_type ON alerts(type);


-- Alert History
CREATE TABLE IF NOT EXISTS alert_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  triggered_at TIMESTAMP NOT NULL DEFAULT NOW(),
  value DECIMAL(15,2),
  notified BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_alert_history_alert ON alert_history(alert_id);
CREATE INDEX idx_alert_history_triggered ON alert_history(triggered_at DESC);

-- User Connections (Social)
CREATE TABLE IF NOT EXISTS user_connections (
  user_id UUID NOT NULL ,
  friend_id UUID NOT NULL ,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id != friend_id)
);

CREATE INDEX idx_user_connections_user ON user_connections(user_id);
CREATE INDEX idx_user_connections_friend ON user_connections(friend_id);
CREATE INDEX idx_user_connections_status ON user_connections(status);

-- Portfolio Shares (Social)
CREATE TABLE IF NOT EXISTS portfolio_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  portfolio_id UUID,
  shared_with UUID ,
  permissions VARCHAR(50) DEFAULT 'view',
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);

CREATE INDEX idx_portfolio_shares_user ON portfolio_shares(user_id);
CREATE INDEX idx_portfolio_shares_shared_with ON portfolio_shares(shared_with);

-- Leaderboard Entries
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  period VARCHAR(20) NOT NULL,
  return_value DECIMAL(10,4) NOT NULL,
  portfolio_value DECIMAL(15,2),
  rank INTEGER,
  percentile DECIMAL(5,2),
  recorded_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, period, recorded_at)
);

CREATE INDEX idx_leaderboard_period ON leaderboard_entries(period, rank);
CREATE INDEX idx_leaderboard_user ON leaderboard_entries(user_id);
CREATE INDEX idx_leaderboard_recorded ON leaderboard_entries(recorded_at DESC);

-- Portfolio Optimization Results
CREATE TABLE IF NOT EXISTS optimization_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL ,
  portfolio_id UUID,
  objective VARCHAR(50) NOT NULL,
  constraints JSONB,
  current_allocation JSONB NOT NULL,
  optimized_allocation JSONB NOT NULL,
  efficient_frontier JSONB,
  expected_return DECIMAL(10,4),
  expected_risk DECIMAL(10,4),
  sharpe_ratio DECIMAL(10,4),
  improvement JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_optimization_user ON optimization_results(user_id);
CREATE INDEX idx_optimization_created ON optimization_results(created_at DESC);
CREATE INDEX idx_optimization_objective ON optimization_results(objective);

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_financial_goals_updated_at BEFORE UPDATE ON financial_goals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VIEWS FOR ANALYTICS
-- ============================================

-- Note: Views that reference auth.users are commented out
-- They can be enabled once Supabase auth is fully configured

-- Goal Progress Summary
CREATE OR REPLACE VIEW goal_progress_summary AS
SELECT 
    fg.id,
    fg.user_id,
    fg.name,
    fg.type,
    fg.target_amount,
    fg.current_amount,
    fg.target_date,
    ROUND((fg.current_amount / NULLIF(fg.target_amount, 0)) * 100, 2) as progress_percentage,
    CASE 
        WHEN fg.current_amount >= fg.target_amount THEN 'completed'
        WHEN fg.target_date < CURRENT_DATE THEN 'overdue'
        ELSE fg.status
    END as computed_status,
    COUNT(gm.id) as milestones_reached
FROM financial_goals fg
LEFT JOIN goal_milestones gm ON fg.id = gm.goal_id
GROUP BY fg.id;

-- Portfolio Performance Summary
CREATE OR REPLACE VIEW portfolio_performance_summary AS
SELECT 
    user_id,
    COUNT(DISTINCT symbol) as total_positions,
    SUM(total_payment) as total_dividends,
    COUNT(*) as dividend_payments
FROM dividend_payments
WHERE status = 'received'
GROUP BY user_id;


-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievement_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE dividend_streak_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_harvest_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE dividend_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE rebalancing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE rebalancing_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE optimization_results ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only access their own data
CREATE POLICY "Users can view own achievements" ON user_achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own achievements" ON user_achievements FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own achievements" ON user_achievements FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own goals" ON financial_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own goals" ON financial_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own goals" ON financial_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own goals" ON financial_goals FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own tax harvests" ON tax_harvest_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tax harvests" ON tax_harvest_history FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own dividends" ON dividend_payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own dividends" ON dividend_payments FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own rebalance plans" ON rebalancing_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own rebalance plans" ON rebalancing_plans FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own risk snapshots" ON risk_snapshots FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own risk snapshots" ON risk_snapshots FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own AI insights" ON ai_insights_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own AI insights" ON ai_insights_history FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own AI insights" ON ai_insights_history FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own alerts" ON alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own alerts" ON alerts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own alerts" ON alerts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own alerts" ON alerts FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view all leaderboard entries" ON leaderboard_entries FOR SELECT USING (true);
CREATE POLICY "Users can insert own leaderboard entries" ON leaderboard_entries FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own optimizations" ON optimization_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own optimizations" ON optimization_results FOR INSERT WITH CHECK (auth.uid() = user_id);

