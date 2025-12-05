import React, { useState } from 'react';
import { Goal, GoalType } from '../types';
import { X, DollarSign, Calendar, TrendingUp } from 'lucide-react';

interface AddGoalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => void;
    editingGoal?: Goal | null;
}

const AddGoalModal: React.FC<AddGoalModalProps> = ({ isOpen, onClose, onSave, editingGoal }) => {
    const [name, setName] = useState(editingGoal?.name || '');
    const [type, setType] = useState<GoalType>(editingGoal?.type || 'custom');
    const [targetAmount, setTargetAmount] = useState(editingGoal?.targetAmount.toString() || '');
    const [currentAmount, setCurrentAmount] = useState(editingGoal?.currentAmount.toString() || '0');
    const [targetDate, setTargetDate] = useState(editingGoal?.targetDate || '');
    const [monthlyContribution, setMonthlyContribution] = useState(editingGoal?.monthlyContribution?.toString() || '');

    const goalTypes: { value: GoalType; label: string; icon: string }[] = [
        { value: 'retirement', label: 'Retirement', icon: '🏖️' },
        { value: 'house', label: 'House Down Payment', icon: '🏠' },
        { value: 'college', label: 'College Fund', icon: '🎓' },
        { value: 'emergency', label: 'Emergency Fund', icon: '🚨' },
        { value: 'custom', label: 'Custom Goal', icon: '🎯' },
    ];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        onSave({
            name,
            type,
            targetAmount: parseFloat(targetAmount),
            currentAmount: parseFloat(currentAmount) || 0,
            targetDate: targetDate || undefined,
            monthlyContribution: monthlyContribution ? parseFloat(monthlyContribution) : undefined,
        });

        // Reset form
        setName('');
        setType('custom');
        setTargetAmount('');
        setCurrentAmount('0');
        setTargetDate('');
        setMonthlyContribution('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800">
                    <h2 className="text-2xl font-bold text-white">
                        {editingGoal ? 'Edit Goal' : 'Add New Goal'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Goal Type */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-3">Goal Type</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {goalTypes.map((gt) => (
                                <button
                                    key={gt.value}
                                    type="button"
                                    onClick={() => setType(gt.value)}
                                    className={`p-4 rounded-xl border-2 transition-all ${type === gt.value
                                            ? 'border-brand-500 bg-brand-500/10 text-white'
                                            : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                        }`}
                                >
                                    <div className="text-2xl mb-2">{gt.icon}</div>
                                    <div className="text-sm font-medium">{gt.label}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Goal Name */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Goal Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., Retirement Fund, Dream Home"
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                            required
                        />
                    </div>

                    {/* Target Amount */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            <DollarSign className="w-4 h-4 inline mr-1" />
                            Target Amount
                        </label>
                        <input
                            type="number"
                            value={targetAmount}
                            onChange={(e) => setTargetAmount(e.target.value)}
                            placeholder="100000"
                            min="0"
                            step="100"
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                            required
                        />
                    </div>

                    {/* Current Amount */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            <DollarSign className="w-4 h-4 inline mr-1" />
                            Current Amount
                        </label>
                        <input
                            type="number"
                            value={currentAmount}
                            onChange={(e) => setCurrentAmount(e.target.value)}
                            placeholder="0"
                            min="0"
                            step="100"
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                        />
                    </div>

                    {/* Monthly Contribution */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            <TrendingUp className="w-4 h-4 inline mr-1" />
                            Monthly Contribution (Optional)
                        </label>
                        <input
                            type="number"
                            value={monthlyContribution}
                            onChange={(e) => setMonthlyContribution(e.target.value)}
                            placeholder="500"
                            min="0"
                            step="10"
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                            Used to calculate projected completion date
                        </p>
                    </div>

                    {/* Target Date */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            <Calendar className="w-4 h-4 inline mr-1" />
                            Target Date (Optional)
                        </label>
                        <input
                            type="date"
                            value={targetDate}
                            onChange={(e) => setTargetDate(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20"
                        >
                            {editingGoal ? 'Update Goal' : 'Create Goal'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddGoalModal;
