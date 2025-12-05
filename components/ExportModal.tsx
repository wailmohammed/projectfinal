import React, { useState } from 'react';
import { X, FileSpreadsheet, FileText, Download, Database, RefreshCw } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { exportToExcel, exportHoldingsToCSV } from '../utils/exportToExcel';
import { exportToPDF } from '../utils/exportToPDF';
import dbAPI from '../services/dbAPI';

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose }) => {
    const { activePortfolio } = usePortfolio();
    const [exportType, setExportType] = useState<'excel' | 'pdf' | 'csv' | 'json'>('excel');
    const [includeTransactions, setIncludeTransactions] = useState(true);
    const [includeCharts, setIncludeCharts] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            switch (exportType) {
                case 'excel':
                    exportToExcel(activePortfolio, includeTransactions);
                    break;
                case 'pdf':
                    await exportToPDF(activePortfolio, includeCharts);
                    break;
                case 'csv':
                    exportHoldingsToCSV(activePortfolio.holdings);
                    break;
                case 'json':
                    // Full database export
                    const [goals, achievements, dividends, history] = await Promise.all([
                        dbAPI.goals.getAll(),
                        dbAPI.achievements.getHistory(),
                        dbAPI.dividends.getAll(),
                        dbAPI.taxHarvest.getHistory()
                    ]);

                    const data = {
                        portfolio: activePortfolio,
                        goals,
                        achievements,
                        dividends,
                        taxHarvestHistory: history,
                        exportedAt: new Date().toISOString()
                    };

                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `wealthos-export-${new Date().toISOString().split('T')[0]}.json`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    break;
            }
            onClose();
        } catch (error) {
            console.error('Export failed:', error);
            alert('Export failed. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Download className="w-6 h-6 text-brand-500" />
                        Export Portfolio
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Export Type Selection */}
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-3">Export Format</label>
                        <div className="grid grid-cols-3 gap-3">
                            <button
                                onClick={() => setExportType('excel')}
                                className={`p-4 rounded-xl border-2 transition-all ${exportType === 'excel'
                                    ? 'border-brand-500 bg-brand-500/10 text-white'
                                    : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <FileSpreadsheet className="w-6 h-6 mx-auto mb-2" />
                                <div className="text-sm font-medium">Excel</div>
                                <div className="text-xs text-slate-500">.xlsx</div>
                            </button>

                            <button
                                onClick={() => setExportType('pdf')}
                                className={`p-4 rounded-xl border-2 transition-all ${exportType === 'pdf'
                                    ? 'border-brand-500 bg-brand-500/10 text-white'
                                    : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <FileText className="w-6 h-6 mx-auto mb-2" />
                                <div className="text-sm font-medium">PDF</div>
                                <div className="text-xs text-slate-500">Report</div>
                            </button>

                            <button
                                onClick={() => setExportType('csv')}
                                className={`p-4 rounded-xl border-2 transition-all ${exportType === 'csv'
                                    ? 'border-brand-500 bg-brand-500/10 text-white'
                                    : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <FileSpreadsheet className="w-6 h-6 mx-auto mb-2" />
                                <div className="text-sm font-medium">CSV</div>
                                <div className="text-xs text-slate-500">Simple</div>
                            </button>
                        </div>
                    </div>

                    {/* Options */}
                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-slate-300">Options</label>

                        {(exportType === 'excel' || exportType === 'pdf') && (
                            <label className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={includeTransactions}
                                    onChange={(e) => setIncludeTransactions(e.target.checked)}
                                    className="w-4 h-4 text-brand-600 bg-slate-700 border-slate-600 rounded focus:ring-brand-500 focus:ring-2"
                                />
                                <div>
                                    <div className="text-sm font-medium text-white">Include Transactions</div>
                                    <div className="text-xs text-slate-400">Export transaction history</div>
                                </div>
                            </label>
                        )}

                        {exportType === 'pdf' && (
                            <label className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors">
                                <input
                                    type="checkbox"
                                    checked={includeCharts}
                                    onChange={(e) => setIncludeCharts(e.target.checked)}
                                    className="w-4 h-4 text-brand-600 bg-slate-700 border-slate-600 rounded focus:ring-brand-500 focus:ring-2"
                                />
                                <div>
                                    <div className="text-sm font-medium text-white">Include Charts</div>
                                    <div className="text-xs text-slate-400">Add allocation charts to PDF</div>
                                </div>
                            </label>
                        )}
                    </div>

                    {/* Preview Info */}
                    <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                        <div className="text-sm text-slate-400 space-y-1">
                            <div className="flex justify-between">
                                <span>Portfolio:</span>
                                <span className="text-white font-medium">{activePortfolio.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Holdings:</span>
                                <span className="text-white font-medium">{activePortfolio.holdings.length}</span>
                            </div>
                            {includeTransactions && (
                                <div className="flex justify-between">
                                    <span>Transactions:</span>
                                    <span className="text-white font-medium">{activePortfolio.transactions.length}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 p-6 border-t border-slate-800">
                    <button
                        onClick={onClose}
                        className="flex-1 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleExport}
                        disabled={isExporting}
                        className="flex-1 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-brand-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isExporting ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download className="w-4 h-4" />
                                Export
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExportModal;
