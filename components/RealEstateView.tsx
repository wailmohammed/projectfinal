import React, { useState, useEffect } from 'react';
import { Home, DollarSign, TrendingUp, Calculator, Plus, RefreshCw } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface Property {
    id: string;
    address: string;
    city: string;
    state: string;
    property_type: string;
    purchase_price: number;
    current_value: number;
    mortgage_balance: number;
    monthly_rent: number;
    monthly_expenses: number;
}

interface PropertyAnalytics {
    total_equity: number;
    cap_rate: number;
    cash_flow: number;
    roi: number;
}

export default function RealEstateView() {
    const [properties, setProperties] = useState<Property[]>([]);
    const [selectedProperty, setSelectedProperty] = useState<string | null>(null);
    const [analytics, setAnalytics] = useState<PropertyAnalytics | null>(null);
    const [portfolioAnalytics, setPortfolioAnalytics] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showCalculator, setShowCalculator] = useState(false);

    useEffect(() => {
        loadProperties();
        loadPortfolioAnalytics();
    }, []);

    useEffect(() => {
        if (selectedProperty) {
            loadPropertyAnalytics(selectedProperty);
        }
    }, [selectedProperty]);

    const loadProperties = async () => {
        try {
            const data = await dbAPI.realEstate.listProperties();
            setProperties(data);
            if (data.length > 0 && !selectedProperty) {
                setSelectedProperty(data[0].id);
            }
        } catch (error) {
            console.error('Failed to load properties:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadPropertyAnalytics = async (propertyId: string) => {
        try {
            const data = await dbAPI.realEstate.getPropertyAnalytics(propertyId);
            setAnalytics(data);
        } catch (error) {
            console.error('Failed to load analytics:', error);
        }
    };

    const loadPortfolioAnalytics = async () => {
        try {
            const data = await dbAPI.realEstate.getPortfolioAnalytics();
            setPortfolioAnalytics(data);
        } catch (error) {
            console.error('Failed to load portfolio analytics:', error);
        }
    };

    const currentProperty = properties.find(p => p.id === selectedProperty);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Real Estate Portfolio
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Track your property investments
                    </p>
                </div>
                <div className="flex space-x-3">
                    <button
                        onClick={() => setShowCalculator(true)}
                        className="flex items-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                        <Calculator className="w-5 h-5" />
                        <span>Calculator</span>
                    </button>
                    <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        <Plus className="w-5 h-5" />
                        <span>Add Property</span>
                    </button>
                </div>
            </div>

            {/* Portfolio Summary */}
            {portfolioAnalytics && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Total Value</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    ${portfolioAnalytics.total_value.toLocaleString()}
                                </p>
                            </div>
                            <Home className="w-10 h-10 text-blue-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Total Equity</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    ${portfolioAnalytics.total_equity.toLocaleString()}
                                </p>
                            </div>
                            <DollarSign className="w-10 h-10 text-green-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Monthly Cash Flow</p>
                                <p className="text-2xl font-bold text-green-600 mt-1">
                                    +${portfolioAnalytics.total_cash_flow.toLocaleString()}
                                </p>
                            </div>
                            <TrendingUp className="w-10 h-10 text-green-600" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Properties</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                    {portfolioAnalytics.total_properties}
                                </p>
                            </div>
                            <Home className="w-10 h-10 text-purple-600" />
                        </div>
                    </div>
                </div>
            )}

            {/* Properties Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {properties.map((property) => (
                    <div
                        key={property.id}
                        onClick={() => setSelectedProperty(property.id)}
                        className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 cursor-pointer transition-all ${selectedProperty === property.id
                                ? 'ring-2 ring-blue-600'
                                : 'hover:shadow-lg'
                            }`}
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                                    {property.address}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    {property.city}, {property.state}
                                </p>
                            </div>
                            <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-xs">
                                {property.property_type}
                            </span>
                        </div>

                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-600 dark:text-gray-400">Current Value</span>
                                <span className="font-semibold text-gray-900 dark:text-white">
                                    ${property.current_value.toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600 dark:text-gray-400">Monthly Rent</span>
                                <span className="font-semibold text-green-600">
                                    ${property.monthly_rent.toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600 dark:text-gray-400">Equity</span>
                                <span className="font-semibold text-gray-900 dark:text-white">
                                    ${(property.current_value - property.mortgage_balance).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Property Analytics */}
            {currentProperty && analytics && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                        Property Analytics - {currentProperty.address}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="text-center">
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Cap Rate</p>
                            <p className="text-3xl font-bold text-blue-600">
                                {analytics.cap_rate.toFixed(2)}%
                            </p>
                        </div>
                        <div className="text-center">
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Monthly Cash Flow</p>
                            <p className="text-3xl font-bold text-green-600">
                                ${analytics.cash_flow.toLocaleString()}
                            </p>
                        </div>
                        <div className="text-center">
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">ROI</p>
                            <p className="text-3xl font-bold text-purple-600">
                                {analytics.roi.toFixed(2)}%
                            </p>
                        </div>
                        <div className="text-center">
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Equity</p>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">
                                ${analytics.total_equity.toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
