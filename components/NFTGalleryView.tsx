import React, { useState, useEffect } from 'react';
import { Image, ExternalLink, Tag } from 'lucide-react';
import { dbAPI } from '../services/dbAPI';

interface NFT {
    id: string;
    name: string;
    collection_name: string;
    image_url: string;
    token_id: string;
    floor_price: number;
    last_sale_price: number;
    chain: string;
}

export default function NFTGalleryView() {
    const [nfts, setNfts] = useState<NFT[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadNFTs();
    }, []);

    const loadNFTs = async () => {
        try {
            const data = await dbAPI.crypto.getNFTs();
            setNfts(data);
        } catch (error) {
            console.error('Failed to load NFTs:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="p-6 text-center">Loading NFT Gallery...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        NFT Gallery
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Your digital collectibles collection
                    </p>
                </div>
                <div className="bg-purple-100 dark:bg-purple-900/20 text-purple-800 dark:text-purple-200 px-4 py-2 rounded-lg font-semibold">
                    Total Value: ${nfts.reduce((acc, nft) => acc + (nft.floor_price || 0), 0).toLocaleString()}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {nfts.map((nft) => (
                    <div key={nft.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow group">
                        <div className="aspect-square bg-gray-200 dark:bg-gray-700 relative overflow-hidden">
                            {nft.image_url ? (
                                <img
                                    src={nft.image_url}
                                    alt={nft.name}
                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                />
                            ) : (
                                <div className="flex items-center justify-center h-full">
                                    <Image className="w-12 h-12 text-gray-400" />
                                </div>
                            )}
                            <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm text-white text-xs px-2 py-1 rounded">
                                {nft.chain}
                            </div>
                        </div>

                        <div className="p-4">
                            <div className="mb-2">
                                <p className="text-xs text-gray-500 uppercase tracking-wide truncate">
                                    {nft.collection_name}
                                </p>
                                <h3 className="font-bold text-gray-900 dark:text-white truncate">
                                    {nft.name || `#${nft.token_id}`}
                                </h3>
                            </div>

                            <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-100 dark:border-gray-700">
                                <div>
                                    <p className="text-gray-500 text-xs">Floor Price</p>
                                    <div className="flex items-center font-medium text-gray-900 dark:text-white">
                                        <Tag className="w-3 h-3 mr-1" />
                                        {nft.floor_price} ETH
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-gray-500 text-xs">Last Sale</p>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                        {nft.last_sale_price || '-'} ETH
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {nfts.length === 0 && (
                <div className="text-center py-16">
                    <Image className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">No NFTs Found</h3>
                    <p className="text-gray-500 mt-1">Add a wallet containing NFTs to see them here.</p>
                </div>
            )}
        </div>
    );
}
