import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Clock, ExternalLink, AlertCircle, Loader2 } from 'lucide-react';
import { PlanTier } from '../types';

interface PaymentVerificationProps {
    paymentId: string;
    planId: PlanTier;
    amount: number;
    currency: 'BTC' | 'ETH';
    walletAddress: string;
    onClose: () => void;
    onSuccess: (planId: PlanTier) => void;
}

interface VerificationStatus {
    verified: boolean;
    status: string;
    confirmations: number;
    required_confirmations: number;
    message: string;
    estimated_time: number;
}

const PaymentVerification: React.FC<PaymentVerificationProps> = ({
    paymentId,
    planId,
    amount,
    currency,
    walletAddress,
    onClose,
    onSuccess
}) => {
    const [txHash, setTxHash] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [status, setStatus] = useState<VerificationStatus | null>(null);
    const [polling, setPolling] = useState(false);

    // Poll for payment status
    useEffect(() => {
        if (!polling) return;

        const interval = setInterval(async () => {
            try {
                const response = await fetch(`/api/payments/${paymentId}`);
                const data = await response.json();

                if (data.status === 'confirmed') {
                    setPolling(false);
                    onSuccess(planId);
                }
            } catch (error) {
                console.error('Error polling payment status:', error);
            }
        }, 10000); // Poll every 10 seconds

        return () => clearInterval(interval);
    }, [polling, paymentId, planId, onSuccess]);

    const handleVerify = async () => {
        if (!txHash.trim()) {
            alert('Please enter a transaction hash');
            return;
        }

        setVerifying(true);

        try {
            const response = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_id: paymentId,
                    tx_hash: txHash.trim()
                })
            });

            const data = await response.json();
            setStatus(data);

            if (data.verified) {
                setTimeout(() => {
                    onSuccess(planId);
                }, 2000);
            } else if (data.status === 'pending') {
                // Start polling for confirmations
                setPolling(true);
            }
        } catch (error) {
            console.error('Verification error:', error);
            setStatus({
                verified: false,
                status: 'error',
                confirmations: 0,
                required_confirmations: 0,
                message: 'Failed to verify payment. Please try again.',
                estimated_time: 0
            });
        } finally {
            setVerifying(false);
        }
    };

    const getBlockExplorerUrl = () => {
        if (!txHash) return '';
        if (currency === 'BTC') {
            return `https://blockchain.com/btc/tx/${txHash}`;
        } else if (currency === 'ETH') {
            return `https://etherscan.io/tx/${txHash}`;
        }
        return '';
    };

    const formatTime = (seconds: number) => {
        if (seconds < 60) return `${seconds}s`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        return `${hours}h ${minutes % 60}m`;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white">Payment Verification</h3>
                    <button onClick={onClose} disabled={verifying || polling}>
                        <X className="w-5 h-5 text-slate-400 hover:text-white" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Payment Details */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                        <div className="text-sm text-slate-400 mb-3">Payment Details</div>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-slate-500 text-sm">Plan</span>
                                <span className="text-white font-bold">{planId}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500 text-sm">Amount</span>
                                <span className="text-white font-bold">{amount} {currency}</span>
                            </div>
                            <div className="flex justify-between items-start">
                                <span className="text-slate-500 text-sm">Send to</span>
                                <span className="text-white font-mono text-xs text-right break-all max-w-[60%]">
                                    {walletAddress}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Instructions */}
                    {!status && (
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                            <div className="flex gap-3">
                                <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                                <div className="text-sm text-blue-300">
                                    <p className="font-bold mb-1">How to complete payment:</p>
                                    <ol className="list-decimal list-inside space-y-1 text-blue-200">
                                        <li>Send exactly <strong>{amount} {currency}</strong> to the address above</li>
                                        <li>Copy your transaction hash from your wallet</li>
                                        <li>Paste it below and click "Verify Payment"</li>
                                        <li>Wait for blockchain confirmations</li>
                                    </ol>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Transaction Hash Input */}
                    {!status?.verified && (
                        <div>
                            <label className="block text-sm font-bold text-slate-400 mb-2">
                                Transaction Hash
                            </label>
                            <input
                                type="text"
                                value={txHash}
                                onChange={(e) => setTxHash(e.target.value)}
                                placeholder={`Enter your ${currency} transaction hash`}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white font-mono text-sm focus:border-brand-500 outline-none"
                                disabled={verifying || polling}
                            />
                        </div>
                    )}

                    {/* Status Display */}
                    {status && (
                        <div className={`border rounded-xl p-4 ${status.verified
                                ? 'bg-emerald-500/10 border-emerald-500/20'
                                : status.status === 'pending'
                                    ? 'bg-amber-500/10 border-amber-500/20'
                                    : 'bg-red-500/10 border-red-500/20'
                            }`}>
                            <div className="flex items-start gap-3">
                                {status.verified ? (
                                    <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0" />
                                ) : status.status === 'pending' ? (
                                    <Clock className="w-6 h-6 text-amber-400 shrink-0 animate-pulse" />
                                ) : (
                                    <AlertCircle className="w-6 h-6 text-red-400 shrink-0" />
                                )}
                                <div className="flex-1">
                                    <div className={`font-bold mb-1 ${status.verified ? 'text-emerald-400' :
                                            status.status === 'pending' ? 'text-amber-400' :
                                                'text-red-400'
                                        }`}>
                                        {status.verified ? 'Payment Confirmed!' :
                                            status.status === 'pending' ? 'Awaiting Confirmations' :
                                                'Verification Failed'}
                                    </div>
                                    <div className="text-sm text-slate-300 mb-2">
                                        {status.message}
                                    </div>

                                    {status.status === 'pending' && (
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 bg-slate-900 rounded-full h-2 overflow-hidden">
                                                    <div
                                                        className="bg-amber-500 h-full transition-all duration-500"
                                                        style={{
                                                            width: `${(status.confirmations / status.required_confirmations) * 100}%`
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-xs text-slate-400 font-mono">
                                                    {status.confirmations}/{status.required_confirmations}
                                                </span>
                                            </div>
                                            {status.estimated_time > 0 && (
                                                <div className="text-xs text-slate-500">
                                                    Estimated time: ~{formatTime(status.estimated_time)}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {txHash && (
                                        <a
                                            href={getBlockExplorerUrl()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 mt-2"
                                        >
                                            View on blockchain explorer
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Button */}
                    {!status?.verified && (
                        <button
                            onClick={handleVerify}
                            disabled={verifying || polling || !txHash.trim()}
                            className="w-full bg-brand-600 hover:bg-brand-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-brand-600/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {verifying || polling ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    {polling ? 'Monitoring confirmations...' : 'Verifying...'}
                                </>
                            ) : (
                                'Verify Payment'
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentVerification;
