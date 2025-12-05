import React, { useState, useEffect } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Target, Plus, TrendingUp, Calendar, DollarSign, Award, RefreshCw } from 'lucide-react';
import GoalCard from './GoalCard';
import AddGoalModal from './AddGoalModal';
import { Goal } from '../types';
import dbAPI from '../services/dbAPI';
import { subscribeToGoalMilestones } from '../services/websocket';

const GoalsView: React.FC = () => {
    const { goals: localGoals, addGoal: addLocalGoal, updateGoal: updateLocalGoal, deleteGoal: deleteLocalGoal } = usePortfolio();
    const [goals, setGoals] = useState<Goal[]>(localGoals);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);

    // Load goals from database on mount
    useEffect(() => {
        loadGoalsFromDB();

        // Subscribe to real-time goal milestone updates
        const unsubscribe = subscribeToGoalMilestones((data) => {
            console.log('🎯 Goal milestone reached:', data);
            // Show toast notification
            if (typeof window !== 'undefined' && (window as any).showToast) {
                (window as any).showToast(
                    `🎉 ${data.goalName} reached ${data.percentage}%!`,
                    'success'
                );
            }
            // Reload goals to get updated data
            loadGoalsFromDB();
        });

        return () => unsubscribe();
    }, []);

    const loadGoalsFromDB = async () => {
        try {
            setLoading(true);
            const dbGoals = await dbAPI.goals.getAll();
            setGoals(dbGoals);
        } catch (error) {
            console.error('Failed to load goals from database:', error);
            // Fallback to localStorage goals
            setGoals(localGoals);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveGoal = async (goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            setSyncing(true);

            if (editingGoal) {
                // Update existing goal
                await dbAPI.goals.update(editingGoal.id, {
                    name: goalData.name,
                    current_amount: goalData.currentAmount,
                    monthly_contribution: goalData.monthlyContribution,
                });

                // Also update local storage for offline support
                updateLocalGoal(editingGoal.id, goalData);

                setEditingGoal(null);
            } else {
                // Create new goal
                await dbAPI.goals.create({
                    name: goalData.name,
                    type: goalData.type,
                    target_amount: goalData.targetAmount,
                    current_amount: goalData.currentAmount || 0,
                    target_date: goalData.targetDate,
                    monthly_contribution: goalData.monthlyContribution,
                });

                // Also add to local storage
                addLocalGoal(goalData);
            }

            // Reload from database
            await loadGoalsFromDB();

            if (typeof window !== 'undefined' && (window as any).showToast) {
                (window as any).showToast(
                    editingGoal ? 'Goal updated successfully!' : 'Goal created successfully!',
                    'success'
                );
            }
        } catch (error) {
            console.error('Failed to save goal:', error);
            if (typeof window !== 'undefined' && (window as any).showToast) {
                (window as any).showToast('Failed to save goal. Please try again.', 'error');
            }
        } finally {
            setSyncing(false);
        }
    };

    const handleEditGoal = (goal: Goal) => {
        setEditingGoal(goal);
        setIsModalOpen(true);
    };

    const handleDeleteGoal = async (id: string) => {
        if (confirm('Are you sure you want to delete this goal?')) {
            try {
                setSyncing(true);
                await dbAPI.goals.delete(id);
                deleteLocalGoal(id);
                await loadGoalsFromDB();

                if (typeof window !== 'undefined' && (window as any).showToast) {
                    (window as any).showToast('Goal deleted successfully!', 'success');
                }
            } catch (error) {
                console.error('Failed to delete goal:', error);
                if (typeof window !== 'undefined' && (window as any).showToast) {
                    (window as any).showToast('Failed to delete goal. Please try again.', 'error');
                }
            } finally {
                setSyncing(false);
            }
        }
    };

    const filteredGoals = goals.filter(goal => {
        const progress = (goal.currentAmount / goal.targetAmount) * 100;
        if (filter === 'completed') return progress >= 100;
        if (filter === 'active') return progress < 100;
        return true;
    });

    const totalGoals = goals.length;
    const completedGoals = goals.filter(g => (g.currentAmount / g.targetAmount) * 100 >= 100).length;
    const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalCurrent = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const overallProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-10">
                <div className="flex items-center justify-center py-20">
                    <div className="text-center">
                        <RefreshCw className="w-12 h-12 text-brand-500 animate-spin mx-auto mb-4" />
                        <p className="text-slate-400">Loading goals...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Target className="w-8 h-8 text-brand-500" />
                        Financial Goals
                        {syncing && <RefreshCw className="w-5 h-5 text-brand-400 animate-spin" />}
                    </h1>
                    <p className="text-slate-400 mt-1">Track your progress towards financial milestones</p>
                </div>
                <button
                    onClick={() => {
                        setEditingGoal(null);
                        setIsModalOpen(true);
                    }}
                    disabled={syncing}
                    className="flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Plus className="w-5 h-5" />
                    Add Goal
                </button>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-brand-500/10 rounded-lg">
                            <Target className="w-5 h-5 text-brand-400" />
                        </div>
                        <div className="text-sm text-slate-400">Total Goals</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{totalGoals}</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-500/10 rounded-lg">
                            <Award className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="text-sm text-slate-400">Completed</div>
                    </div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">{completedGoals}</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <DollarSign className="w-5 h-5 text-purple-400" />
                        </div>
                        <div className="text-sm text-slate-400">Total Target</div>
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">${totalTarget.toLocaleString()}</div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <TrendingUp className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="text-sm text-slate-400">Overall Progress</div>
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">{overallProgress.toFixed(1)}%</div>
                    <div className="mt-2 w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-brand-500 transition-all duration-500"
                            style={{ width: `${Math.min(100, overallProgress)}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Filter */}
            <div className="flex gap-2">
                {[
                    { id: 'all', label: 'All Goals' },
                    { id: 'active', label: 'Active' },
                    { id: 'completed', label: 'Completed' },
                ].map((f) => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id as any)}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${filter === f.id
                            ? 'bg-brand-600 text-slate-900 dark:text-white shadow-lg shadow-brand-600/20'
                            : 'bg-slate-900 text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 border border-slate-800'
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Goals Grid */}
            {filteredGoals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredGoals.map((goal) => (
                        <GoalCard
                            key={goal.id}
                            goal={goal}
                            onEdit={handleEditGoal}
                            onDelete={handleDeleteGoal}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-xl">
                    <Target className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Goals Yet</h3>
                    <p className="text-slate-400 mb-6">
                        {filter === 'all'
                            ? 'Start tracking your financial goals today!'
                            : `No ${filter} goals found.`}
                    </p>
                    {filter === 'all' && (
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-slate-900 dark:text-white rounded-lg font-medium transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add Your First Goal
                        </button>
                    )}
                </div>
            )}

            {/* Add/Edit Goal Modal */}
            <AddGoalModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingGoal(null);
                }}
                onSave={handleSaveGoal}
                editingGoal={editingGoal}
            />
        </div>
    );
};

export default GoalsView;
