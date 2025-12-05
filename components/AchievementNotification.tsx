import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Achievement, getTierColor } from '../utils/achievements';

interface AchievementNotificationProps {
    achievement: Achievement;
    onClose: () => void;
}

const AchievementNotification: React.FC<AchievementNotificationProps> = ({ achievement, onClose }) => {
    const tierColors = getTierColor(achievement.tier);

    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, 5000); // Auto-close after 5 seconds

        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className="fixed top-20 right-4 z-50 animate-slide-in-right">
            <div className={`bg-slate-900 border-2 ${tierColors.border} rounded-xl p-4 shadow-2xl ${tierColors.glow} max-w-sm`}>
                <div className="flex items-start gap-3">
                    <div className={`text-4xl ${tierColors.text}`}>{achievement.icon}</div>
                    <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-brand-400 uppercase tracking-wider">Achievement Unlocked!</span>
                            <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <h4 className={`font-bold ${tierColors.text} mb-1`}>{achievement.name}</h4>
                        <p className="text-sm text-slate-400">{achievement.description}</p>
                        <div className="mt-2 flex items-center gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${tierColors.bg} ${tierColors.text} border ${tierColors.border} font-bold uppercase`}>
                                {achievement.tier}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AchievementNotification;
