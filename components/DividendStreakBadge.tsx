import React from 'react';
import { Crown, Award, Medal, TrendingUp } from 'lucide-react';

interface DividendStreakBadgeProps {
    years: number;
    size?: 'sm' | 'md' | 'lg';
    showLabel?: boolean;
}

export const getDividendStreakTier = (years: number) => {
    if (years >= 100) return { tier: 'champion', label: 'Dividend Champion', color: 'text-purple-400', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/30', icon: Crown };
    if (years >= 50) return { tier: 'king', label: 'Dividend King', color: 'text-amber-400', bgColor: 'bg-amber-500/10', borderColor: 'border-amber-500/30', icon: Crown };
    if (years >= 25) return { tier: 'aristocrat', label: 'Dividend Aristocrat', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/30', icon: Award };
    if (years >= 10) return { tier: 'achiever', label: 'Dividend Achiever', color: 'text-blue-400', bgColor: 'bg-blue-500/10', borderColor: 'border-blue-500/30', icon: Medal };
    if (years >= 5) return { tier: 'grower', label: 'Dividend Grower', color: 'text-slate-400', bgColor: 'bg-slate-500/10', borderColor: 'border-slate-500/30', icon: TrendingUp };
    return null;
};

const DividendStreakBadge: React.FC<DividendStreakBadgeProps> = ({ years, size = 'md', showLabel = true }) => {
    const streak = getDividendStreakTier(years);

    if (!streak) return null;

    const Icon = streak.icon;

    const sizeClasses = {
        sm: 'text-xs px-2 py-1',
        md: 'text-xs px-2.5 py-1.5',
        lg: 'text-sm px-3 py-2'
    };

    const iconSizes = {
        sm: 'w-3 h-3',
        md: 'w-3.5 h-3.5',
        lg: 'w-4 h-4'
    };

    return (
        <div
            className={`inline-flex items-center gap-1.5 ${sizeClasses[size]} ${streak.bgColor} ${streak.borderColor} border rounded-full font-bold ${streak.color} transition-all hover:scale-105`}
            title={`${streak.label} - ${years} years of consecutive dividend growth`}
        >
            <Icon className={iconSizes[size]} />
            {showLabel && (
                <span className="whitespace-nowrap">
                    {years}Y
                </span>
            )}
        </div>
    );
};

export default DividendStreakBadge;
