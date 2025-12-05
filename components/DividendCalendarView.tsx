import React, { useMemo, useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Calendar, DollarSign, TrendingUp, Download, CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { analyzeDividendCalendar, formatCurrency } from '../utils/dividendCalendar';
import DividendPaymentCard from './DividendPaymentCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, LineChart } from 'recharts';
import dbAPI from '../services/dbAPI';
import { subscribeToDividends } from '../services/websocket';

const DividendCalendarView: React.FC = () => {
    const { activePortfolio } = usePortfolio();
    const [timeframe, setTimeframe] = useState<'30' | '90' | '365'>('90');
    const [syncing, setSyncing] = useState(false);
    const [recordedDividends, setRecordedDividends] = useState<any[]>([]);

    useEffect(() => {
        loadDividends();
        const unsubscribe = subscribeToDividends((data) => {
            loadDividends();
        });
        return () => unsubscribe();
    }, []);

    const loadDividends = async () => {
        try {
            const data = await dbAPI.dividends.getAll();
            if (data) {
                setRecordedDividends(data);
            }
        } catch (error) {
            console.error('Failed to load dividends:', error);
        }
    };

    const handleRecordDividend = async () => {
        try {
            setSyncing(true);
            // In a real app, open a modal to get details. For now, mock a realistic entry.
            await dbAPI.dividends.record({
                symbol: 'AAPL',
                ex_date: new Date().toISOString(),
                payment_date: new Date().toISOString(),
                amount: 0.24,
                shares: 10,
                total_payment: 2.40,
                frequency: 'quarterly'
            });
            await loadDividends(); // Reload to show new entry
            alert('Dividend recorded successfully!');
        } catch (error) {
            alert('Failed to record dividend');
        } finally {
            setSyncing(false);
        }
    };

    const handleExport = () => {
        const headers = ['Symbol', 'Name', 'Payment Date', 'Amount', 'Total Payment', 'Status'];
        const csvContent = [
            headers.join(','),
            ...filteredPayments.map(p =>
                [p.symbol, p.name, p.paymentDate, p.amount, p.totalPayment, p.status].join(',')
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dividend_schedule_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    };

    // Analyze dividend calendar
    const calendarData = useMemo(() => {
        const projected = analyzeDividendCalendar(activePortfolio);

        // Merge recorded dividends if any (simple append for now, ideally dedup)
        if (recordedDividends.length > 0) {
            const recordedPayments = recordedDividends.map(d => ({
                id: d.id,
                symbol: d.symbol,
                name: d.symbol, // Placeholder
                exDividendDate: d.ex_date,
                paymentDate: d.payment_date,
                amount: d.amount,
                shares: d.shares,
                totalPayment: d.total_payment,
                frequency: d.frequency,
                status: 'paid', // Assumed paid if recorded
                yield: 0
            }));

            // Add to upcoming if date is future
            const futureRecorded = recordedPayments.filter(p => new Date(p.paymentDate) > new Date());
            projected.upcomingPayments = [...projected.upcomingPayments, ...futureRecorded].sort((a, b) =>
                new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime()
            );
        }

        return projected;
    }, [activePortfolio, recordedDividends]);

    // Filter upcoming payments by timeframe
    const filteredPayments = useMemo(() => {
        const days = parseInt(timeframe);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() + days);

        return calendarData.upcomingPayments.filter(payment => {
            const paymentDate = new Date(payment.paymentDate);
            return paymentDate <= cutoffDate && paymentDate >= new Date();
        });
    }, [calendarData.upcomingPayments, timeframe]);

    // Prepare chart data
    const chartData = calendarData.monthlyIncome.map(m => ({
        month: m.month,
        amount: m.amount,
        count: m.paymentCount,
    }));

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <CalendarDays className="w-8 h-8 text-brand-500" />
                        Dividend Calendar
                    </h1>
                    <p className="text-slate-400 mt-1">Track upcoming dividend payments and income projections</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleRecordDividend}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20 disabled:opacity-50"
                    >
                        {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Record Dividend
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Export Schedule
                    </button>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-brand-500/10 rounded-lg">
                            <DollarSign className="w-5 h-5 text-brand-400" />
                        </div>
                        <div className="text-sm text-slate-400">Annual Projection</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(calendarData.annualProjection)}</div>
                    <div className="text-xs text-slate-500 mt-1">Based on current holdings</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-500/10 rounded-lg">
                            <TrendingUp className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="text-sm text-slate-400">Avg Monthly Income</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(calendarData.averageMonthlyIncome)}</div>
                    <div className="text-xs text-slate-500 mt-1">Last 12 months average</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <Calendar className="w-5 h-5 text-purple-400" />
                        </div>
                        <div className="text-sm text-slate-400">Next Payment</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">
                        {calendarData.nextPaymentAmount ? formatCurrency(calendarData.nextPaymentAmount) : 'N/A'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        {calendarData.nextPaymentDate ? new Date(calendarData.nextPaymentDate).toLocaleDateString() : 'No upcoming'}
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <CalendarDays className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="text-sm text-slate-400">Upcoming Payments</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{filteredPayments.length}</div>
                    <div className="text-xs text-slate-500 mt-1">Next {timeframe} days</div>
                </div>
            </div>

            {/* Monthly Income Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Monthly Dividend Income (Next 12 Months)</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            dataKey="month"
                            stroke="#94a3b8"
                            style={{ fontSize: '12px' }}
                        />
                        <YAxis
                            stroke="#94a3b8"
                            style={{ fontSize: '12px' }}
                            tickFormatter={(value) => `$${value.toFixed(0)}`}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                                color: '#fff',
                            }}
                            formatter={(value: any) => [formatCurrency(value), 'Income']}
                            labelFormatter={(label) => `${label}`}
                        />
                        <Bar
                            dataKey="amount"
                            fill="#6366f1"
                            radius={[8, 8, 0, 0]}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Income Trend */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Income Trend</h3>
                <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            dataKey="month"
                            stroke="#94a3b8"
                            style={{ fontSize: '12px' }}
                        />
                        <YAxis
                            stroke="#94a3b8"
                            style={{ fontSize: '12px' }}
                            tickFormatter={(value) => `$${value.toFixed(0)}`}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                                color: '#fff',
                            }}
                            formatter={(value: any) => [formatCurrency(value), 'Income']}
                        />
                        <Line
                            type="monotone"
                            dataKey="amount"
                            stroke="#10b981"
                            strokeWidth={2}
                            dot={{ fill: '#10b981', r: 4 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Timeframe Filter */}
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Upcoming Payments</h3>
                <div className="flex gap-2">
                    {[
                        { id: '30', label: '30 Days' },
                        { id: '90', label: '90 Days' },
                        { id: '365', label: '1 Year' },
                    ].map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTimeframe(t.id as any)}
                            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${timeframe === t.id
                                ? 'bg-brand-600 text-slate-900 dark:text-white shadow-lg shadow-brand-600/20'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Upcoming Payments Grid */}
            {filteredPayments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPayments.map((payment) => (
                        <DividendPaymentCard key={payment.id} payment={payment} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <CalendarDays className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Upcoming Payments</h3>
                    <p className="text-slate-400 mb-6">
                        No dividend payments scheduled in the next {timeframe} days.
                    </p>
                </div>
            )}

            {/* Educational Content */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Understanding Dividend Dates</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                    <div>
                        <div className="text-brand-400 font-bold mb-2">📅 Ex-Dividend Date</div>
                        <p>
                            You must own the stock before this date to receive the dividend. If you buy on or after this date,
                            you won't receive the upcoming payment.
                        </p>
                    </div>
                    <div>
                        <div className="text-emerald-400 font-bold mb-2">📋 Record Date</div>
                        <p>
                            The company checks its records on this date to determine who receives the dividend.
                            Usually 1-2 business days after the ex-dividend date.
                        </p>
                    </div>
                    <div>
                        <div className="text-purple-400 font-bold mb-2">💰 Payment Date</div>
                        <p>
                            The actual date when the dividend is paid to shareholders. This is when you'll see the cash
                            in your brokerage account.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DividendCalendarView;
