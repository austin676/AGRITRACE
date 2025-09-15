import { useState, useEffect } from "react";
import { DataManager } from "../../utils/dataManager";
import { BlockchainService } from "../../utils/blockchainService";
import { Batch } from "../../types";
import { MessageSquare, ShoppingBag,IndianRupee, Wallet } from 'lucide-react';
import { useI18n } from "../../i18n";
 import { Star } from 'lucide-react';  
 
interface ChatModalProps {
  crop: Batch;
  onClose: () => void;
}

function ChatModal({ crop, onClose }: ChatModalProps) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<{text: string, sender: 'user' | 'farmer'}[]>([
    { text: `Hello! I'm interested in your ${crop.product} - ${crop.variety}.`, sender: 'user' },
    { text: `Hi there! I have ${crop.quantity}kg available for purchase.`, sender: 'farmer' }
  ]);

  const handleSendMessage = () => {
    if (message.trim()) {
      setMessages([...messages, { text: message, sender: 'user' }]);
      setMessage('');
      
      // Simulate farmer response after a delay
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          text: "Thank you for your interest. Please feel free to ask any questions about the product.", 
          sender: 'farmer' 
        }]);
      }, 1000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">Chat with Farmer</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>
        <div className="p-4 h-96 overflow-y-auto bg-gray-50">
          <div className="mb-4">
            <div className="flex items-center mb-2">
              <img 
                src={crop.photos[0] || 'https://via.placeholder.com/40'} 
                alt={crop.product} 
                className="w-10 h-10 rounded-full mr-2" 
              />
              <div>
                <p className="font-medium">{crop.farmerName}</p>
                <p className="text-xs text-gray-500">{crop.product} - {crop.variety}</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4 mb-4">
            {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`max-w-xs p-3 rounded-lg ${
                  msg.sender === 'user' 
                    ? 'bg-blue-500 text-white ml-auto' 
                    : 'bg-gray-200 text-gray-800 mr-auto'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>
          
          <div className="flex mt-auto">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 p-2 border rounded-l-lg"
              placeholder="Type a message..."
            />
            <button
              onClick={handleSendMessage}
              className="bg-blue-600 text-white px-4 py-2 rounded-r-lg hover:bg-blue-700"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Marketplace() {
  const { t } = useI18n();
  const [marketplaceBatches, setMarketplaceBatches] = useState<Batch[]>([]);
  const [buyQuantity, setBuyQuantity] = useState<{ [key: string]: number }>({});
  const [chatBatch, setChatBatch] = useState<Batch | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' | null }>({ text: '', type: null });
  const [blockchainConnected, setBlockchainConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [isPurchasing, setIsPurchasing] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchMarketplaceBatches();
    checkBlockchainConnection();
  }, []);

  const checkBlockchainConnection = async () => {
    try {
      const connected = await BlockchainService.isConnected();
      setBlockchainConnected(connected);
      if (connected) {
        const address = await BlockchainService.getCurrentAddress();
        setWalletAddress(address);
      }
    } catch (error) {
      console.error('Error checking blockchain connection:', error);
    }
  };

  const connectWallet = async () => {
    try {
      if (!BlockchainService.isMetaMaskAvailable()) {
        setMessage({ text: "MetaMask not detected. Please install MetaMask.", type: 'error' });
        return;
      }

      setMessage({ text: "Connecting to wallet...", type: 'info' });
      await BlockchainService.connectWallet();
      await checkBlockchainConnection();
      setMessage({ text: "Wallet connected successfully!", type: 'success' });
    } catch (error: any) {
      setMessage({ text: error.message || "Failed to connect wallet", type: 'error' });
    }
  };

  const fetchMarketplaceBatches = () => {
    DataManager.initializeData();
    setMarketplaceBatches(DataManager.getMarketplaceBatches());
  };

  const handleBuyPartial = async (batchId: string) => {
  const quantity = buyQuantity[batchId];
  if (!quantity || quantity <= 0) {
    setMessage({ text: "Please enter a valid quantity.", type: 'error' });
    return;
  }
  
  const originalBatch = marketplaceBatches.find(b => b.id === batchId);
  if (!originalBatch || quantity > originalBatch.quantity) {
    setMessage({ text: "Entered quantity exceeds available stock.", type: 'error' });
    return;
  }

  // Calculate total price
  const totalPrice = quantity * parseFloat(originalBatch.price.toString());

  // Check blockchain connection first
  if (!blockchainConnected) {
    setMessage({ text: "Please connect your wallet to make purchases", type: 'error' });
    return;
  }

  setIsPurchasing(prev => ({ ...prev, [batchId]: true }));

  try {
    setMessage({ text: "Please approve the transaction in MetaMask...", type: 'info' });

    // 🔥 THIS SHOULD TRIGGER METAMASK
    const blockchainSuccess = await DataManager.buyProductOnBlockchain(
      batchId,
      quantity,
      totalPrice
    );

    if (blockchainSuccess) {
      // Update local storage after successful blockchain transaction
      const localSuccess = DataManager.buyCrop(batchId, quantity, 'distributor_1');
      
      if (localSuccess) {
        fetchMarketplaceBatches();
        setBuyQuantity(prev => ({ ...prev, [batchId]: 0 }));
        
        setMessage({ 
          text: `Successfully bought ${quantity}kg for ₹${totalPrice}! Payment sent to farmer via blockchain.`, 
          type: 'success' 
        });
      }
    }

  } catch (error: any) {
    console.error('Purchase failed:', error);
    
    // Show specific error messages
    let errorMessage = "Failed to complete purchase";
    if (error.message.includes("cancelled")) {
      errorMessage = "Transaction cancelled in MetaMask";
    } else if (error.message.includes("insufficient funds")) {
      errorMessage = "Insufficient MATIC for gas fees";
    } else if (error.message) {
      errorMessage = error.message;
    }
    setMessage({ 
      text: errorMessage, 
      type: 'error' 
    });
  } finally {
    setIsPurchasing(prev => ({ ...prev, [batchId]: false }));
  }
};
  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-xs text-gray-500 ml-1">({rating}/5)</span>
      </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center">
          <ShoppingBag className="h-5 w-5 mr-2" /> Marketplace
        </h2>
        
        {/* Blockchain Wallet Connection */}
        <div className="flex items-center gap-3">
          {blockchainConnected ? (
            <div className="flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
              <Wallet className="h-4 w-4 mr-1" />
              <span className="font-mono text-xs">
                {walletAddress.substring(0, 6)}...{walletAddress.substring(walletAddress.length - 4)}
              </span>
            </div>
          ) : (
            <button
              onClick={connectWallet}
              className="flex items-center bg-orange-100 hover:bg-orange-200 text-orange-800 px-3 py-1 rounded-full text-sm font-medium transition-colors"
            >
              <Wallet className="h-4 w-4 mr-1" />
              Connect Wallet
            </button>
          )}
        </div>
      </div>

      {message.text && (
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${
          message.type === 'success' ? 'bg-green-100 text-green-800' : 
          message.type === 'error' ? 'bg-red-100 text-red-800' : 
          'bg-blue-100 text-blue-800'
        }`}>
          {message.text}
        </div>
      )}

      {/* Blockchain Info Banner */}
      {!blockchainConnected && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <div className="flex items-center">
            <Wallet className="h-5 w-5 text-yellow-600 mr-2" />
            <p className="text-sm text-yellow-800">
              Connect your wallet to buy products directly from farmers using blockchain payments.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {marketplaceBatches.length > 0 ? (
          marketplaceBatches.map(batch => (
            <div key={batch.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-md font-medium">{t(`products.${batch.product}`)} - {batch.variety}</h3>
                <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{batch.id}</span>
              </div>
              
              {batch.photos.length > 0 && (
                <div className="mb-3">
                  <img
                    src={batch.photos[0]}
                    alt={batch.product}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                </div>
              )}
              
              <div className="space-y-2 mb-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Price:</span>
                  <span className="font-medium flex items-center">
                    <IndianRupee className="h-4 w-4 mr-1" />
                    {batch.price} / {batch.unit}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Available:</span>
                  <span className="font-medium">{batch.quantity} {batch.unit}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Harvest Date:</span>
                  <span className="font-medium">{new Date(batch.harvestDate).toLocaleDateString()}</span>
                </div>
                
                <div className="flex items-start">
                  <span className="text-sm text-gray-600">{batch.farmLocation}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Farmer:</span>
                  <span className="font-medium">{batch.farmerName}</span>
                </div>
              </div>
              
              <div className="flex items-center mt-3 space-x-2">
                <input
                  type="number"
                  placeholder="Qty to buy"
                  value={buyQuantity[batch.id] || ''}
                  onChange={(e) => setBuyQuantity(prev => ({ ...prev, [batch.id]: Number(e.target.value) }))}
                  className="flex-1 p-2 border rounded-md text-sm"
                  min="1"
                  max={batch.quantity}
                  disabled={!blockchainConnected || isPurchasing[batch.id]}
                />
                <button
                  onClick={() => handleBuyPartial(batch.id)}
                  disabled={!blockchainConnected || isPurchasing[batch.id]}
                  className={`px-3 py-2 rounded-md text-sm transition-colors flex items-center ${
                    !blockchainConnected 
                      ? 'bg-gray-400 text-gray-700 cursor-not-allowed' 
                      : isPurchasing[batch.id]
                      ? 'bg-blue-400 text-white cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  {isPurchasing[batch.id] ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                      Buying...
                    </>
                  ) : (
                    'Buy'
                  )}
                </button>
                <button
                  onClick={() => setChatBatch(batch)}
                  className="bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 transition-colors"
                  title="Chat with farmer"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>

              {buyQuantity[batch.id] > 0 && (
                <div className="mt-3 p-2 bg-blue-50 rounded-md text-sm">
                  <div className="flex justify-between items-center">
                    <span>Total Price:</span>
                    <span className="font-medium flex items-center">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {buyQuantity[batch.id] * batch.price}
                    </span>
                  </div>
                  {blockchainConnected && (
                    <p className="text-xs text-green-600 mt-1">✓ Payment will be sent via blockchain</p>
                  )}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-8">
            <ShoppingBag className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500">No crops available in the marketplace yet.</p>
          </div>
        )}
      </div>
      {chatBatch && (
        <ChatModal
          crop={chatBatch}
          onClose={() => setChatBatch(null)}
        />
      )}
    </div>
  );
}
