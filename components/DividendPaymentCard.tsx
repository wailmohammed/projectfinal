import React from 'react';
import { DividendPayment } from '../types';
import { Calendar, DollarSign, TrendingUp } from 'lucide-react';
import { formatCurrency, getFrequencyLabel } from '../utils/dividendCalendar';
import { format, parseISO } from 'date-fns';

interface DividendPaymentCardProps {
    payment: DividendPayment;
}

const DividendPaymentCard: React.FC<DividendPaymentCardProps> = ({ payment }) => {
    const getStatusColor = () => {
        switch (payment.status) {
            case 'upcoming': return { bg: 'bg-brand-500/10', border: 'border-brand-500/30', text: 'text-brand-400' };
            case 'paid': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' };
            case 'estimated': return { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' };
            default: return { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400' };
        }
    };

    const colors = getStatusColor();
    const paymentDate = parseISO(payment.paymentDate);
    const exDivDate = parseISO(payment.exDividendDate);

    return (
        <div className={`bg-slate-900 border ${colors.border} rounded-xl p-4 hover:shadow-lg transition-all`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div>
                    <h3 className="text-lg font-bold text-white">{payment.symbol}</h3>
                    <p className="text-xs text-slate-400">{payment.name}</p>
                </div>
                <div className={`${colors.bg} ${colors.border} border px-2 py-1 rounded`}>
                    <span className={`text-xs font-bold uppercase ${colors.text}`}>
                        {payment.status}
                    </span>
                </div>
            </div>

            {/* Payment Amount */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-3">
                <div className="text-xs text-slate-500 mb-1">Total Payment</div>
                <div className="text-2xl font-bold text-emerald-400">
                    {formatCurrency(payment.totalPayment)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                    {formatCurrency(payment.amount)} × {payment.shares.toFixed(2)} shares
                </div>
            </div>

            {/* Dates */}
            <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Payment Date
                    </span>
                    <span className="font-semibold text-white">
                        {format(paymentDate, 'MMM dd, yyyy')}
                    </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Ex-Dividend Date
                    </span>
                    <span className="font-semibold text-white">
                        {format(exDivDate, 'MMM dd, yyyy')}
                    </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Frequency
                    </span>
                    <span className="font-semibold text-white">
                        {getFrequencyLabel(payment.frequency)}
                    </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Yield
                    </span>
                    <span className="font-semibold text-white">
                        {payment.yield.toFixed(2)}%
                    </span>
                </div>
            </div>
        </div>
    );
};

export default DividendPaymentCard;
