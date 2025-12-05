import React from 'react';
import { Achievement, getTierColor } from '../utils/achievements';
import { CheckCircle, Lock } from 'lucide-react';

interface AchievementBadgeProps {
    achievement: Achievement;
    size?: 'sm' | 'md' | 'lg';
    showProgress?: boolean;
}

const AchievementBadge: React.FC<AchievementBadgeProps> = ({ achievement, size = 'md', showProgress = false }) => {
    const tierColors = getTierColor(achievement.tier);
    const progress = achievement.unlocked ? 100 : Math.min(100, (achievement.progress / achievement.threshold) * 100);

    const sizeClasses = {
        sm: 'w-16 h-16',
        md: 'w-24 h-24',
        lg: 'w-32 h-32'
    };

    const iconSizes = {
        sm: 'text-2xl',
        md: 'text-4xl',
        lg: 'text-5xl'
    };

    return (
        <div className="flex flex-col items-center gap-2">
            <div className={`relative ${sizeClasses[size]} flex items-center justify-center rounded-full border-2 ${tierColors.border} ${tierColors.bg} ${achievement.unlocked ? tierColors.glow + ' shadow-lg' : 'opacity-50'} transition-all hover:scale-105`}>
                {achievement.unlocked ? (
                    <>
                        <span className={iconSizes[size]}>{achievement.icon}</span>
                        <div className="absolute -top-1 -right-1 bg-emerald-500 rounded-full p-1">
                            <CheckCircle className="w-4 h-4 text-white" />
                        </div>
                    </>
                ) : (
                    <>
                        <span className={`${iconSizes[size]} grayscale`}>{achievement.icon}</span>
                        <div className="absolute -top-1 -right-1 bg-slate-700 rounded-full p-1">
                            <Lock className="w-4 h-4 text-slate-400" />
                        </div>
                    </>
                )}
            </div>

            <div className="text-center">
                <div className={`text-sm font-bold ${achievement.unlocked ? tierColors.text : 'text-slate-500'}`}>
                    {achievement.name}
                </div>
                <div className="text-xs text-slate-500">{achievement.description}</div>

                {showProgress && !achievement.unlocked && (
                    <div className="mt-2 w-full">
                        <div className="flex justify-between text-xs text-slate-500 mb-1">
                            <span>{achievement.progress.toLocaleString()}</span>
                            <span>{achievement.threshold.toLocaleString()}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className={`h-full ${tierColors.bg} transition-all duration-500`}
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AchievementBadge;
