import React, { useState, useEffect } from 'react';
import { Video, Calendar, Users, Play, Clock, DollarSign } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface Webinar {
    id: string;
    title: string;
    description: string;
    scheduled_at: string;
    duration_minutes: number;
    is_premium: boolean;
    price: number;
    status: string;
    actual_attendees: number;
    max_attendees: number;
}

export default function WebinarsView() {
    const [webinars, setWebinars] = useState<Webinar[]>([]);
    const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadWebinars();
    }, [filter]);

    const loadWebinars = async () => {
        setLoading(true);
        try {
            const data = await dbAPI.webinars.listWebinars({
                upcoming_only: filter === 'upcoming'
            });
            setWebinars(data);
        } catch (error) {
            console.error('Failed to load webinars:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (webinarId: string) => {
        try {
            await dbAPI.webinars.register(webinarId);
            alert('Successfully registered!');
            loadWebinars();
        } catch (error) {
            console.error('Failed to register:', error);
            alert('Registration failed');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Live Webinars
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Learn from expert investors
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex space-x-4">
                <button
                    onClick={() => setFilter('upcoming')}
                    className={`px-4 py-2 rounded-lg ${filter === 'upcoming'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    Upcoming
                </button>
                <button
                    onClick={() => setFilter('past')}
                    className={`px-4 py-2 rounded-lg ${filter === 'past'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                >
                    Past Recordings
                </button>
            </div>

            {/* Webinars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {webinars.map((webinar) => (
                    <div
                        key={webinar.id}
                        className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                    >
                        <div className="h-48 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                            <Video className="w-16 h-16 text-white opacity-50" />
                        </div>

                        <div className="p-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className={`px-2 py-1 rounded text-xs ${webinar.status === 'scheduled'
                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                        : webinar.status === 'live'
                                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                    }`}>
                                    {webinar.status}
                                </span>
                                {webinar.is_premium && (
                                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded text-xs">
                                        ${webinar.price}
                                    </span>
                                )}
                            </div>

                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                                {webinar.title}
                            </h3>

                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                                {webinar.description}
                            </p>

                            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                                <div className="flex items-center">
                                    <Calendar className="w-4 h-4 mr-2" />
                                    {new Date(webinar.scheduled_at).toLocaleDateString()}
                                </div>
                                <div className="flex items-center">
                                    <Clock className="w-4 h-4 mr-2" />
                                    {webinar.duration_minutes} minutes
                                </div>
                                <div className="flex items-center">
                                    <Users className="w-4 h-4 mr-2" />
                                    {webinar.actual_attendees}/{webinar.max_attendees || '∞'} attendees
                                </div>
                            </div>

                            <button
                                onClick={() => handleRegister(webinar.id)}
                                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
                            >
                                <Play className="w-4 h-4" />
                                <span>{webinar.status === 'completed' ? 'Watch Recording' : 'Register'}</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
