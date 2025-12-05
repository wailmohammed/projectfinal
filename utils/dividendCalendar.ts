import { Portfolio, DividendPayment, DividendCalendarData, MonthlyIncome } from '../types';
import { addMonths, format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

/**
 * Dividend Calendar Utilities
 * Track upcoming dividend payments and project future income
 */

/**
 * Generate mock dividend payments based on current holdings
 * In production, this would fetch from a financial data API
 */
export const generateDividendPayments = (portfolio: Portfolio): DividendPayment[] => {
    const payments: DividendPayment[] = [];
    const today = new Date();

    portfolio.holdings.forEach(holding => {
        // Only process dividend-paying stocks
        if (holding.dividendYield > 0) {
            const annualDividend = (holding.currentPrice * holding.dividendYield) / 100;
            const shares = holding.shares;

            // Determine frequency based on common patterns
            let frequency: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' = 'quarterly';
            let paymentsPerYear = 4;

            // Most stocks pay quarterly, some REITs pay monthly
            if (holding.assetType === 'Stock' && holding.sector === 'Real Estate') {
                frequency = 'monthly';
                paymentsPerYear = 12;
            }

            const dividendPerPayment = annualDividend / paymentsPerYear;
            const totalPerPayment = dividendPerPayment * shares;

            // Generate next 12 months of payments
            for (let i = 0; i < 12; i++) {
                const monthsToAdd = frequency === 'monthly' ? i : i * 3;
                if (monthsToAdd >= 12) break;

                const paymentDate = addMonths(today, monthsToAdd);
                const exDividendDate = addMonths(paymentDate, 0); // Simplified: ex-div same month
                exDividendDate.setDate(15); // Mid-month ex-div date
                paymentDate.setDate(28); // End of month payment

                const isPast = paymentDate < today;
                const status: 'upcoming' | 'paid' | 'estimated' = isPast ? 'paid' : 'upcoming';

                payments.push({
                    id: `${holding.id}-${i}`,
                    symbol: holding.symbol,
                    name: holding.name,
                    exDividendDate: format(exDividendDate, 'yyyy-MM-dd'),
                    paymentDate: format(paymentDate, 'yyyy-MM-dd'),
                    amount: dividendPerPayment,
                    shares,
                    totalPayment: totalPerPayment,
                    frequency,
                    status,
                    yield: holding.dividendYield,
                });
            }
        }
    });

    // Sort by payment date
    return payments.sort((a, b) =>
        new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime()
    );
};

/**
 * Calculate monthly income from dividend payments
 */
export const calculateMonthlyIncome = (payments: DividendPayment[]): MonthlyIncome[] => {
    const monthlyMap = new Map<string, MonthlyIncome>();

    payments.forEach(payment => {
        const date = parseISO(payment.paymentDate);
        const monthKey = format(date, 'yyyy-MM');
        const monthLabel = format(date, 'MMM yyyy');
        const year = date.getFullYear();

        if (monthlyMap.has(monthKey)) {
            const existing = monthlyMap.get(monthKey)!;
            existing.amount += payment.totalPayment;
            existing.paymentCount += 1;
        } else {
            monthlyMap.set(monthKey, {
                month: monthLabel,
                year,
                amount: payment.totalPayment,
                paymentCount: 1,
            });
        }
    });

    return Array.from(monthlyMap.values()).sort((a, b) => {
        const aDate = new Date(a.year, parseInt(a.month.split(' ')[0]) - 1);
        const bDate = new Date(b.year, parseInt(b.month.split(' ')[0]) - 1);
        return aDate.getTime() - bDate.getTime();
    });
};

/**
 * Get upcoming payments (next 90 days)
 */
export const getUpcomingPayments = (payments: DividendPayment[], days: number = 90): DividendPayment[] => {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + days);

    return payments.filter(payment => {
        const paymentDate = parseISO(payment.paymentDate);
        return payment.status === 'upcoming' &&
            paymentDate >= today &&
            paymentDate <= futureDate;
    });
};

/**
 * Get payments for a specific month
 */
export const getPaymentsForMonth = (payments: DividendPayment[], date: Date): DividendPayment[] => {
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);

    return payments.filter(payment => {
        const paymentDate = parseISO(payment.paymentDate);
        return isWithinInterval(paymentDate, { start: monthStart, end: monthEnd });
    });
};

/**
 * Calculate annual dividend projection
 */
export const calculateAnnualProjection = (portfolio: Portfolio): number => {
    return portfolio.holdings.reduce((total, holding) => {
        if (holding.dividendYield > 0) {
            const value = holding.shares * holding.currentPrice;
            const annualDividend = (value * holding.dividendYield) / 100;
            return total + annualDividend;
        }
        return total;
    }, 0);
};

/**
 * Analyze dividend calendar data
 */
export const analyzeDividendCalendar = (portfolio: Portfolio): DividendCalendarData => {
    const allPayments = generateDividendPayments(portfolio);
    const upcomingPayments = getUpcomingPayments(allPayments, 90);
    const monthlyIncome = calculateMonthlyIncome(allPayments);
    const annualProjection = calculateAnnualProjection(portfolio);

    // Find next payment
    const nextPayment = upcomingPayments[0];

    // Calculate average monthly income
    const averageMonthlyIncome = monthlyIncome.length > 0
        ? monthlyIncome.reduce((sum, m) => sum + m.amount, 0) / monthlyIncome.length
        : 0;

    return {
        upcomingPayments,
        monthlyIncome: monthlyIncome.slice(0, 12), // Next 12 months
        annualProjection,
        nextPaymentDate: nextPayment?.paymentDate,
        nextPaymentAmount: nextPayment?.totalPayment,
        averageMonthlyIncome,
    };
};

/**
 * Format currency for display
 */
export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
};

/**
 * Get frequency label
 */
export const getFrequencyLabel = (frequency: string): string => {
    const labels: { [key: string]: string } = {
        'monthly': 'Monthly',
        'quarterly': 'Quarterly',
        'semi-annual': 'Semi-Annual',
        'annual': 'Annual',
    };
    return labels[frequency] || frequency;
};
