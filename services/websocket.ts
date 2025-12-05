/**
 * WebSocket Service for Real-Time Updates
 * Handles live price updates, alerts, and notifications
 */

type MessageHandler = (data: any) => void;

interface WebSocketConfig {
    url: string;
    reconnectInterval?: number;
    maxReconnectAttempts?: number;
}

class WebSocketService {
    private ws: WebSocket | null = null;
    private config: WebSocketConfig;
    private reconnectAttempts = 0;
    private messageHandlers: Map<string, Set<MessageHandler>> = new Map();
    private reconnectTimeout: NodeJS.Timeout | null = null;
    private isIntentionallyClosed = false;

    constructor(config: WebSocketConfig) {
        this.config = {
            reconnectInterval: 5000,
            maxReconnectAttempts: 10,
            ...config,
        };
    }

    /**
     * Connect to WebSocket server
     */
    connect(): void {
        if (this.ws?.readyState === WebSocket.OPEN) {
            console.log('WebSocket already connected');
            return;
        }

        this.isIntentionallyClosed = false;

        try {
            this.ws = new WebSocket(this.config.url);

            this.ws.onopen = () => {
                console.log('✅ WebSocket connected');
                this.reconnectAttempts = 0;
                this.emit('connected', {});
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleMessage(data);
                } catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.emit('error', error);
            };

            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                this.emit('disconnected', {});

                if (!this.isIntentionallyClosed) {
                    this.attemptReconnect();
                }
            };

        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
            this.attemptReconnect();
        }
    }

    /**
     * Disconnect from WebSocket server
     */
    disconnect(): void {
        this.isIntentionallyClosed = true;

        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }

        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }

    /**
     * Attempt to reconnect
     */
    private attemptReconnect(): void {
        if (this.reconnectAttempts >= (this.config.maxReconnectAttempts || 10)) {
            console.error('Max reconnect attempts reached');
            this.emit('max_reconnect_attempts', {});
            return;
        }

        this.reconnectAttempts++;
        console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.config.maxReconnectAttempts})...`);

        this.reconnectTimeout = setTimeout(() => {
            this.connect();
        }, this.config.reconnectInterval);
    }

    /**
     * Send message to server
     */
    send(type: string, data: any): void {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type, data }));
        } else {
            console.warn('WebSocket not connected. Message not sent.');
        }
    }

    /**
     * Subscribe to message type
     */
    on(type: string, handler: MessageHandler): () => void {
        if (!this.messageHandlers.has(type)) {
            this.messageHandlers.set(type, new Set());
        }

        this.messageHandlers.get(type)!.add(handler);

        // Return unsubscribe function
        return () => {
            this.messageHandlers.get(type)?.delete(handler);
        };
    }

    /**
     * Handle incoming message
     */
    private handleMessage(message: { type: string; data: any }): void {
        const handlers = this.messageHandlers.get(message.type);

        if (handlers) {
            handlers.forEach(handler => {
                try {
                    handler(message.data);
                } catch (error) {
                    console.error(`Error in message handler for ${message.type}:`, error);
                }
            });
        }
    }

    /**
     * Emit event to handlers
     */
    private emit(type: string, data: any): void {
        this.handleMessage({ type, data });
    }

    /**
     * Get connection status
     */
    isConnected(): boolean {
        return this.ws?.readyState === WebSocket.OPEN;
    }
}

// Create singleton instance
const wsURL = (import.meta as any).env?.VITE_WS_URL || 'ws://localhost:8000/ws';
const wsService = new WebSocketService({ url: wsURL });

// Auto-connect on initialization
if (typeof window !== 'undefined') {
    wsService.connect();
}

export default wsService;

// ============================================
// REAL-TIME EVENT HANDLERS
// ============================================

/**
 * Subscribe to price updates
 */
export function subscribeToPriceUpdates(callback: (data: {
    symbol: string;
    price: number;
    change: number;
    changePercent: number;
}) => void) {
    return wsService.on('price_update', callback);
}

/**
 * Subscribe to alert triggers
 */
export function subscribeToAlerts(callback: (data: {
    alertId: string;
    type: string;
    message: string;
    priority: string;
}) => void) {
    return wsService.on('alert_triggered', callback);
}

/**
 * Subscribe to goal milestones
 */
export function subscribeToGoalMilestones(callback: (data: {
    goalId: string;
    goalName: string;
    percentage: number;
    amount: number;
}) => void) {
    return wsService.on('goal_milestone', callback);
}

/**
 * Subscribe to achievement unlocks
 */
export function subscribeToAchievements(callback: (data: {
    achievementId: string;
    name: string;
    tier: string;
}) => void) {
    return wsService.on('achievement_unlocked', callback);
}

/**
 * Subscribe to rebalancing needs
 */
export function subscribeToRebalanceNeeds(callback: (data: {
    drift: number;
    symbols: string[];
}) => void) {
    return wsService.on('rebalance_needed', callback);
}

/**
 * Subscribe to dividend announcements
 */
export function subscribeToDividends(callback: (data: {
    symbol: string;
    amount: number;
    exDate: string;
    paymentDate: string;
}) => void) {
    return wsService.on('dividend_announced', callback);
}

/**
 * Subscribe to leaderboard updates
 */
export function subscribeToLeaderboard(callback: (data: {
    period: string;
    entries: any[];
}) => void) {
    return wsService.on('leaderboard_update', callback);
}
