
export enum AssetType {
  STOCK = 'Stock',
  ETF = 'ETF',
  CRYPTO = 'Crypto',
  CASH = 'Cash'
}

export type ManualAssetType = 'Real Estate' | 'Vehicle' | 'Art/Collectibles' | 'Private Equity' | 'Other';

export interface ManualAsset {
  id: string;
  name: string;
  type: ManualAssetType;
  value: number;
  currency: string;
  purchaseDate?: string;
  purchasePrice?: number;
}

export interface Liability {
  id: string;
  name: string;
  type: 'Mortgage' | 'Loan' | 'Credit Card' | 'Other';
  amount: number;
  interestRate: number;
  monthlyPayment?: number;
}

export interface Dividend {
  symbol: string;
  amount: number;
  exDate: string;
  payDate: string;
  frequency: 'Monthly' | 'Quarterly' | 'Annually';
}

export interface SnowflakeScore {
  value: number;
  future: number;
  past: number;
  health: number;
  dividend: number;
  total: number; // 0-25
}

export interface FinancialHealthData {
  year: string;
  assets: number;
  liabilities: number;
  equity: number;
  debt: number;
}

export interface Competitor {
  symbol: string;
  name: string;
  marketCap: string;
  peRatio: number;
  dividendYield: number;
  revenueGrowth: number;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  date: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  url: string;
  relatedSymbols: string[];
}

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  shares: number;
  avgPrice: number;
  currentPrice: number;
  assetType: AssetType;
  sector: string;
  country: string; // New field for Geo Analytics
  dividendYield: number;
  dividendGrowthYears?: number; // Years of consecutive dividend growth
  expenseRatio?: number; // New field for Fee Analysis (e.g., 0.03 for VOO)
  safetyScore: number; // 0-100
  snowflake: SnowflakeScore;
  targetAllocation?: number; // 0-100% for rebalancing
  logoUrl?: string;
  // Extended Data for Research
  financials?: FinancialHealthData[];
  competitors?: Competitor[];
}

export interface Transaction {
  id: string;
  date: string;
  type: 'BUY' | 'SELL' | 'ADJUST';
  symbol: string;
  shares: number;
  price: number;
  totalValue: number;
}

export interface Portfolio {
  id: string;
  name: string;
  totalValue: number;
  cashBalance: number;
  holdings: Holding[];
  transactions: Transaction[];
  manualAssets?: ManualAsset[]; // New: Real Estate, Cars
  liabilities?: Liability[]; // New: Mortgages
}

export interface PortfolioSummary {
  id: string;
  name: string;
  type: 'Growth' | 'Income' | 'Speculative' | 'Stock' | 'Crypto' | 'Mixed';
}

export interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
}

export interface SocialPost {
  id: string;
  user: string;
  avatar: string;
  content: string;
  timestamp: string;
  likes: number;
  comments: number;
  tickers: string[];
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'danger';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AlertConfig {
  id: string;
  symbol: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW';
  createdAt: string;
  isActive: boolean;
}

export type GoalType = 'retirement' | 'house' | 'college' | 'emergency' | 'custom';

export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  monthlyContribution?: number;
  createdAt: string;
  updatedAt: string;
}

// --- Tax-Loss Harvesting Types ---

export interface TaxLot {
  id: string;
  symbol: string;
  name: string;
  purchaseDate: string;
  shares: number;
  costBasis: number;
  currentValue: number;
  unrealizedLoss: number;
  unrealizedLossPercent: number;
}

export interface TaxLotHarvest extends TaxLot {
  washSaleRisk: boolean;
  washSaleEndDate?: string;
  recommendedAction: 'harvest' | 'hold' | 'review';
  potentialTaxSavings: number;
  replacementSuggestions?: string[];
}

export interface TaxHarvestingSummary {
  totalHarvestable: number;
  potentialTaxSavings: number;
  washSaleWarnings: number;
  opportunities: TaxLotHarvest[];
  totalUnrealizedLosses: number;
  harvestableCount: number;
}

// --- Dividend Calendar Types ---

export type DividendFrequency = 'monthly' | 'quarterly' | 'semi-annual' | 'annual';
export type DividendStatus = 'upcoming' | 'paid' | 'estimated';

export interface DividendPayment {
  id: string;
  symbol: string;
  name: string;
  exDividendDate: string;
  paymentDate: string;
  recordDate?: string;
  amount: number;
  shares: number;
  totalPayment: number;
  frequency: DividendFrequency;
  status: DividendStatus;
  yield: number;
}

export interface MonthlyIncome {
  month: string;
  year: number;
  amount: number;
  paymentCount: number;
}

export interface DividendCalendarData {
  upcomingPayments: DividendPayment[];
  monthlyIncome: MonthlyIncome[];
  annualProjection: number;
  nextPaymentDate?: string;
  nextPaymentAmount?: number;
  averageMonthlyIncome: number;
}

// --- Portfolio Rebalancing Types ---

export type RebalanceActionType = 'buy' | 'sell' | 'hold';

export interface RebalanceAction {
  symbol: string;
  name: string;
  currentWeight: number;
  targetWeight: number;
  deviation: number;
  deviationPercent: number;
  action: RebalanceActionType;
  shares: number;
  estimatedCost: number;
  currentValue: number;
  targetValue: number;
  priority: 'high' | 'medium' | 'low';
}

export interface RebalancePlan {
  id: string;
  createdAt: string;
  totalDeviation: number;
  actions: RebalanceAction[];
  estimatedCost: number;
  taxImpact?: number;
  rebalanceThreshold: number;
  portfolioValue: number;
}

export interface RebalanceSettings {
  threshold: number; // Percentage drift threshold (e.g., 5%)
  minTradeSize: number; // Minimum trade size in dollars
  taxAware: boolean; // Consider tax implications
  allowPartialShares: boolean; // Allow fractional shares
}

// --- Risk Analysis Types ---

export interface RiskMetrics {
  portfolioBeta: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  volatility: number;
  valueAtRisk: number; // VaR 95%
  conditionalVaR: number; // CVaR
  riskAdjustedReturn: number;
}

export interface StressTestScenario {
  name: string;
  description: string;
  marketDrop: number; // percentage
  estimatedLoss: number;
  estimatedValue: number;
  recoveryTime: string;
}

export interface CorrelationData {
  symbol1: string;
  symbol2: string;
  correlation: number;
}

// --- AI Portfolio Insights Types ---

export type InsightType = 'recommendation' | 'warning' | 'opportunity' | 'trend';
export type InsightPriority = 'high' | 'medium' | 'low';

export interface AIInsight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  confidence: number; // 0-1
  priority: InsightPriority;
  actionable: boolean;
  action?: string;
  relatedSymbol?: string;
  createdAt: string;
  dismissed: boolean;
}

export interface PortfolioHealthScore {
  overall: number; // 0-100
  diversification: number;
  riskManagement: number;
  taxEfficiency: number;
  costEfficiency: number;
  breakdown: HealthScoreBreakdown[];
  lastUpdated: string;
}

export interface HealthScoreBreakdown {
  category: string;
  score: number;
  feedback: string;
  suggestions: string[];
}

// --- Social Portfolio Comparison Types ---

export interface PeerComparison {
  metric: string;
  yourValue: number;
  peerAverage: number;
  peerMedian: number;
  percentile: number; // 0-100 (your rank)
  rank: number;
  totalPeers: number;
  betterThan: number; // percentage
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  avatarUrl?: string;
  return: number;
  portfolioValue: number;
  isYou: boolean;
  change: number; // rank change from previous period
}

export interface Leaderboard {
  period: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time';
  entries: LeaderboardEntry[];
  yourEntry?: LeaderboardEntry;
  lastUpdated: string;
}

export interface SocialSettings {
  sharePortfolio: boolean;
  showOnLeaderboard: boolean;
  anonymousMode: boolean;
  allowComparisons: boolean;
}

// --- Smart Alerts & Notifications Types ---

export type AlertType = 'price' | 'dividend' | 'rebalance' | 'tax' | 'goal' | 'custom';
export type AlertCondition = 'above' | 'below' | 'equals' | 'change';
export type NotificationChannel = 'app' | 'email' | 'push';

export interface Alert {
  id: string;
  type: AlertType;
  symbol?: string;
  name: string;
  condition: AlertCondition;
  threshold: number;
  currentValue?: number;
  triggered: boolean;
  triggeredAt?: string;
  enabled: boolean;
  notificationChannels: NotificationChannel[];
  createdAt: string;
}

export interface AlertRule {
  type: AlertType;
  condition: AlertCondition;
  threshold: number;
  message: string;
  createdAt: string;
}

export interface AlertNotification {
  id: string;
  alertId: string;
  title: string;
  message: string;
  alertType: AlertType;
  priority: 'high' | 'medium' | 'low';
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

// --- Portfolio Optimization Types ---

export type OptimizationObjective = 'max-return' | 'min-risk' | 'max-sharpe';

export interface AllocationPoint {
  allocations: { [symbol: string]: number };
  expectedReturn: number;
  expectedRisk: number;
  sharpeRatio: number;
}

export interface OptimizationResult {
  id: string;
  createdAt: string;
  objective: OptimizationObjective;
  currentAllocation: AllocationPoint;
  optimizedAllocation: AllocationPoint;
  efficientFrontier: AllocationPoint[];
  improvement: {
    returnIncrease: number;
    riskReduction: number;
    sharpeIncrease: number;
  };
}

export interface OptimizationConstraint {
  type: 'min-weight' | 'max-weight' | 'sector-limit';
  target: string;
  value: number;
}

export type ViewState = 'dashboard' | 'holdings' | 'dividends' | 'analytics' | 'research' | 'community' | 'settings' | 'admin' | 'networth' | 'knowledge-base' | 'achievements' | 'goals' | 'tax-harvest' | 'dividend-calendar' | 'rebalance' | 'risk-analysis' | 'ai-insights' | 'social' | 'alerts' | 'optimizer';

// --- Auth & System Types ---

export type UserRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';
export type PlanTier = 'Free' | 'Pro' | 'Ultimate';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  plan: PlanTier;
  avatar?: string;
  joinedDate: string;
}

export interface CryptoWallet {
  id: string;
  coin: string; // BTC, ETH, etc.
  network: string; // Bitcoin, ERC20, TRC20, etc.
  address: string;
  qrCodeUrl?: string; // Optional URL for QR image
  isEnabled: boolean;
}

export interface PlanLimits {
  portfolios: number; // -1 for unlimited
  holdings: number;   // -1 for unlimited
  connections: number; // Broker API connections, -1 for unlimited, 0 for manual only
  watchlists: number; // -1 for unlimited
}

export interface SubscriptionPlan {
  id: PlanTier;
  name: string;
  price: number;
  features: string[];
  limits: PlanLimits;
  description: string;
  isPopular?: boolean;
}

// Admin Managed Provider Template
export interface BrokerProvider {
  id: string;
  name: string;
  type: 'Stock' | 'Crypto' | 'Mixed';
  logo: string;
  isEnabled: boolean;
}

// User Specific Connection
export interface BrokerIntegration {
  id: string;
  providerId: string; // Links to BrokerProvider.id
  name: string;
  type: 'Stock' | 'Crypto' | 'Mixed';
  status: 'Connected' | 'Syncing' | 'Error';
  lastSync: string;
  logo: string;
  apiCredentials?: {
    apiKey: string;
    apiSecret?: string;
  };
}
