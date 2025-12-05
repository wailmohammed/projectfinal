import * as XLSX from 'xlsx';
import { Portfolio, Holding, Transaction } from '../types';

export const exportToExcel = (portfolio: Portfolio, includeTransactions: boolean = true) => {
    // Create a new workbook
    const wb = XLSX.utils.book_new();

    // Sheet 1: Portfolio Summary
    const summaryData = [
        ['Portfolio Summary', ''],
        ['Portfolio Name', portfolio.name],
        ['Total Value', `$${portfolio.totalValue.toLocaleString()}`],
        ['Cash Balance', `$${portfolio.cashBalance.toLocaleString()}`],
        ['Number of Holdings', portfolio.holdings.length],
        ['Export Date', new Date().toLocaleDateString()],
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    // Sheet 2: Holdings
    const holdingsData = portfolio.holdings.map(h => {
        const value = h.shares * h.currentPrice;
        const costBasis = h.shares * h.avgPrice;
        const gainLoss = value - costBasis;
        const gainLossPercent = costBasis > 0 ? (gainLoss / costBasis) * 100 : 0;
        const weight = (value / portfolio.totalValue) * 100;

        return {
            'Symbol': h.symbol,
            'Name': h.name,
            'Asset Type': h.assetType,
            'Sector': h.sector,
            'Shares': h.shares,
            'Avg Price': h.avgPrice,
            'Current Price': h.currentPrice,
            'Cost Basis': costBasis,
            'Market Value': value,
            'Gain/Loss': gainLoss,
            'Gain/Loss %': `${gainLossPercent.toFixed(2)}%`,
            'Weight %': `${weight.toFixed(2)}%`,
            'Dividend Yield': `${h.dividendYield}%`,
            'Safety Score': h.safetyScore,
        };
    });
    const holdingsSheet = XLSX.utils.json_to_sheet(holdingsData);
    XLSX.utils.book_append_sheet(wb, holdingsSheet, 'Holdings');

    // Sheet 3: Transactions (if included)
    if (includeTransactions && portfolio.transactions.length > 0) {
        const transactionsData = portfolio.transactions.map(t => ({
            'Date': t.date,
            'Type': t.type,
            'Symbol': t.symbol,
            'Shares': t.shares,
            'Price': t.price,
            'Total Value': t.totalValue,
        }));
        const transactionsSheet = XLSX.utils.json_to_sheet(transactionsData);
        XLSX.utils.book_append_sheet(wb, transactionsSheet, 'Transactions');
    }

    // Sheet 4: Asset Allocation
    const allocationData: { [key: string]: number } = {};
    portfolio.holdings.forEach(h => {
        const value = h.shares * h.currentPrice;
        if (allocationData[h.assetType]) {
            allocationData[h.assetType] += value;
        } else {
            allocationData[h.assetType] = value;
        }
    });

    const allocationSheet = XLSX.utils.json_to_sheet(
        Object.entries(allocationData).map(([type, value]) => ({
            'Asset Type': type,
            'Value': value,
            'Percentage': `${((value / portfolio.totalValue) * 100).toFixed(2)}%`,
        }))
    );
    XLSX.utils.book_append_sheet(wb, allocationSheet, 'Asset Allocation');

    // Sheet 5: Sector Allocation
    const sectorData: { [key: string]: number } = {};
    portfolio.holdings.forEach(h => {
        const value = h.shares * h.currentPrice;
        if (sectorData[h.sector]) {
            sectorData[h.sector] += value;
        } else {
            sectorData[h.sector] = value;
        }
    });

    const sectorSheet = XLSX.utils.json_to_sheet(
        Object.entries(sectorData).map(([sector, value]) => ({
            'Sector': sector,
            'Value': value,
            'Percentage': `${((value / portfolio.totalValue) * 100).toFixed(2)}%`,
        }))
    );
    XLSX.utils.book_append_sheet(wb, sectorSheet, 'Sector Allocation');

    // Generate file and download
    const fileName = `${portfolio.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
};

export const exportHoldingsToCSV = (holdings: Holding[]) => {
    const csvData = holdings.map(h => {
        const value = h.shares * h.currentPrice;
        const costBasis = h.shares * h.avgPrice;
        const gainLoss = value - costBasis;
        const gainLossPercent = costBasis > 0 ? (gainLoss / costBasis) * 100 : 0;

        return {
            'Symbol': h.symbol,
            'Name': h.name,
            'Shares': h.shares,
            'Avg Price': h.avgPrice,
            'Current Price': h.currentPrice,
            'Market Value': value,
            'Gain/Loss': gainLoss,
            'Gain/Loss %': gainLossPercent.toFixed(2),
        };
    });

    const ws = XLSX.utils.json_to_sheet(csvData);
    const csv = XLSX.utils.sheet_to_csv(ws);

    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `holdings_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
