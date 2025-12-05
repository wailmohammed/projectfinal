import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Brain, Target, AlertTriangle, BarChart3 } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';
import { Line } from 'recharts';

interface Prediction {
    symbol: string;
    prediction_type: string;
    prediction_value: number;
    confidence_score: number;
    target_date: string;
    model_version: string;
}

interface ModelAccuracy {
    model_version: string;
    model_type: string;
    accuracy: number;
    total_predictions: number;
}

export default function MLPredictionsView() {
    const [symbol, setSymbol] = useState('AAPL');
    const [predictions, setPredictions] = useState<{
        price?: Prediction[];
        dividend?: Prediction;
        earnings?: Prediction;
    }>({});
    const [modelAccuracy, setModelAccuracy] = useState<ModelAccuracy[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadModelAccuracy();
    }, []);

    const loadPredictions = async () => {
        setLoading(true);
        try {
            const [priceData, dividendData, earningsData] = await Promise.all([
                dbAPI.predictions.getPricePredictions(symbol).catch(() => null),
                dbAPI.predictions.getDividendPrediction(symbol).catch(() => null),
                dbAPI.predictions.getEarningsPrediction(symbol).catch(() => null),
            ]);

            setPredictions({
                price: priceData || [],
                dividend: dividendData || undefined,
                earnings: earningsData || undefined,
            });
        } catch (error) {
            console.error('Failed to load predictions:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadModelAccuracy = async () => {
        try {
            const data = await dbAPI.predictions.getModelAccuracy();
            setModelAccuracy(data);
        } catch (error) {
            console.error('Failed to load model accuracy:', error);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        loadPredictions();
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center space-x-3">
                        <Brain className="w-8 h-8 text-purple-600" />
                        <span>AI Predictions</span>
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Machine learning powered stock predictions
                    </p>
                </div>
                <div className="px-4 py-2 bg-purple-100 dark:bg-purple-900/20 text-purple-800 dark:text-purple-200 rounded-lg">
                    <span className="font-semibold">Pro Feature</span>
                </div>
            </div>

            {/* Search */}
            <form onSubmit={handleSearch} className="flex space-x-4">
                <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    placeholder="Enter symbol (e.g., AAPL)"
                    className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-lg"
                />
                <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                    {loading ? 'Loading...' : 'Get Predictions'}
                </button>
            </form>

            {/* Predictions Grid */}
            {(predictions.price || predictions.dividend || predictions.earnings) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Price Prediction */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Price Prediction
                            </h3>
                            <TrendingUp className="w-6 h-6 text-blue-600" />
                        </div>
                        {predictions.price && predictions.price.length > 0 ? (
                            <div>
                                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                    ${predictions.price[0].prediction_value.toFixed(2)}
                                </p>
                                <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                                    <Target className="w-4 h-4" />
                                    <span>
                                        {Math.round(predictions.price[0].confidence_score * 100)}% confidence
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-2">
                                    Target: {new Date(predictions.price[0].target_date).toLocaleDateString()}
                                </p>
                            </div>
                        ) : (
                            <p className="text-gray-600 dark:text-gray-400">No predictions available</p>
                        )}
                    </div>

                    {/* Dividend Cut Probability */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Dividend Safety
                            </h3>
                            <AlertTriangle className="w-6 h-6 text-yellow-600" />
                        </div>
                        {predictions.dividend ? (
                            <div>
                                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                    {(predictions.dividend.prediction_value * 100).toFixed(1)}%
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Cut probability
                                </p>
                                <div className="mt-4">
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                        <div
                                            className={`h-2 rounded-full ${predictions.dividend.prediction_value < 0.2
                                                    ? 'bg-green-600'
                                                    : predictions.dividend.prediction_value < 0.5
                                                        ? 'bg-yellow-600'
                                                        : 'bg-red-600'
                                                }`}
                                            style={{ width: `${predictions.dividend.prediction_value * 100}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-gray-600 dark:text-gray-400">No predictions available</p>
                        )}
                    </div>

                    {/* Earnings Prediction */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Earnings Forecast
                            </h3>
                            <BarChart3 className="w-6 h-6 text-green-600" />
                        </div>
                        {predictions.earnings ? (
                            <div>
                                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                    ${predictions.earnings.prediction_value.toFixed(2)}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Predicted EPS
                                </p>
                                <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 mt-2">
                                    <Target className="w-4 h-4" />
                                    <span>
                                        {Math.round(predictions.earnings.confidence_score * 100)}% confidence
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-gray-600 dark:text-gray-400">No predictions available</p>
                        )}
                    </div>
                </div>
            )}

            {/* Model Accuracy */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                    Model Performance
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                    Our AI models are continuously improving. Here's their current accuracy:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {modelAccuracy.map((model) => (
                        <div key={model.model_version} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="font-semibold text-gray-900 dark:text-white capitalize">
                                    {model.model_type.replace('_', ' ')}
                                </h3>
                                <span className="text-xs text-gray-500">{model.model_version}</span>
                            </div>
                            <div className="mb-3">
                                <div className="flex items-center justify-between text-sm mb-1">
                                    <span className="text-gray-600 dark:text-gray-400">Accuracy</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">
                                        {(model.accuracy * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                    <div
                                        className="bg-purple-600 h-2 rounded-full"
                                        style={{ width: `${model.accuracy * 100}%` }}
                                    />
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">
                                Based on {model.total_predictions.toLocaleString()} predictions
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                        <h4 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-1">
                            Important Disclaimer
                        </h4>
                        <p className="text-sm text-yellow-800 dark:text-yellow-300">
                            These predictions are generated by machine learning models and should not be considered as financial advice.
                            Past performance does not guarantee future results. Always do your own research and consult with a financial advisor.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
