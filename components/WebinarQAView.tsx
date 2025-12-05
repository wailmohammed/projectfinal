import React, { useState, useEffect } from 'react';
import { MessageSquare, ThumbsUp, Send, User } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface Question {
    id: string;
    user_name: string;
    text: string;
    upvotes: number;
    is_answered: boolean;
    created_at: string;
    has_upvoted: boolean;
}

interface WebinarQAViewProps {
    webinarId: string;
}

export default function WebinarQAView({ webinarId }: WebinarQAViewProps) {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [newQuestion, setNewQuestion] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadQuestions();
        // Poll for new questions every 10 seconds
        const interval = setInterval(loadQuestions, 10000);
        return () => clearInterval(interval);
    }, [webinarId]);

    const loadQuestions = async () => {
        try {
            const data = await dbAPI.webinars.getQuestions(webinarId);
            setQuestions(data.sort((a: Question, b: Question) => b.upvotes - a.upvotes));
        } catch (error) {
            console.error('Failed to load questions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newQuestion.trim()) return;

        try {
            await dbAPI.webinars.askQuestion(webinarId, newQuestion);
            setNewQuestion('');
            loadQuestions();
        } catch (error) {
            console.error('Failed to submit question:', error);
        }
    };

    const handleUpvote = async (questionId: string) => {
        try {
            await dbAPI.webinars.upvoteQuestion(webinarId, questionId);
            // Optimistic update
            setQuestions(questions.map(q =>
                q.id === questionId
                    ? { ...q, upvotes: q.upvotes + 1, has_upvoted: true }
                    : q
            ));
        } catch (error) {
            console.error('Failed to upvote:', error);
            loadQuestions(); // Revert on error
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md h-[600px] flex flex-col">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center">
                    <MessageSquare className="w-5 h-5 mr-2 text-blue-600" />
                    Q&A
                </h3>
                <span className="text-sm text-gray-500">
                    {questions.length} questions
                </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loading && questions.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">Loading questions...</div>
                ) : questions.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">
                        No questions yet. Be the first to ask!
                    </div>
                ) : (
                    questions.map((question) => (
                        <div
                            key={question.id}
                            className={`p-4 rounded-lg border ${question.is_answered
                                    ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
                                    : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700'
                                }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center text-xs text-gray-500 mb-1">
                                        <User className="w-3 h-3 mr-1" />
                                        {question.user_name}
                                        <span className="mx-2">•</span>
                                        {new Date(question.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <p className="text-gray-900 dark:text-white text-sm">
                                        {question.text}
                                    </p>
                                </div>
                                <button
                                    onClick={() => !question.has_upvoted && handleUpvote(question.id)}
                                    disabled={question.has_upvoted}
                                    className={`flex flex-col items-center ml-4 min-w-[40px] ${question.has_upvoted
                                            ? 'text-blue-600'
                                            : 'text-gray-400 hover:text-blue-600'
                                        }`}
                                >
                                    <ThumbsUp className={`w-5 h-5 ${question.has_upvoted ? 'fill-current' : ''}`} />
                                    <span className="text-xs font-medium mt-1">{question.upvotes}</span>
                                </button>
                            </div>
                            {question.is_answered && (
                                <div className="mt-2 text-xs font-medium text-green-600 flex items-center">
                                    <span className="w-2 h-2 bg-green-600 rounded-full mr-2" />
                                    Answered Live
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                <form onSubmit={handleSubmit} className="relative">
                    <input
                        type="text"
                        value={newQuestion}
                        onChange={(e) => setNewQuestion(e.target.value)}
                        placeholder="Ask a question..."
                        className="w-full pl-4 pr-12 py-3 bg-gray-100 dark:bg-gray-700 border-none rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                    />
                    <button
                        type="submit"
                        disabled={!newQuestion.trim()}
                        className="absolute right-2 top-2 p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </form>
            </div>
        </div>
    );
}
