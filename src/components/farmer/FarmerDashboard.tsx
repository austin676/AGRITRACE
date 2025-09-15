import  { useState, useEffect, useRef } from 'react';
import { Tractor, Plus, QrCode, Download, Printer, Mic, Upload , Wallet, CheckCircle, XCircle, Clock } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { BlockchainService } from '../../utils/blockchainService';
import { productTypes } from '../../data/mockData';
import { useI18n, LanguageSwitcher } from '../../i18n';

interface FarmerDashboardProps {
  onBack: () => void;
}

export function FarmerDashboard({ onBack }: FarmerDashboardProps) {
  const { t, locale } = useI18n();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [blockchainConnected, setBlockchainConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [blockchainTxHash, setBlockchainTxHash] = useState<string>('');
  const recognitionRef = useRef<any>(null);
  const [activeVoiceField, setActiveVoiceField] = useState<
    '' | 'product' | 'variety' | 'quantity' | 'harvestDate' | 'farmLocation' | 'price'
  >('');
  const [fieldTranscript, setFieldTranscript] = useState('');
  const [interimSuffix, setInterimSuffix] = useState('');
  const [formData, setFormData] = useState({
    product: '',
    variety: '',
    quantity: '',
    harvestDate: '',
    farmLocation: '',
    price: '',
    photos: [] as string[]
  });
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrBatchId, setQrBatchId] = useState<string | null>(null);
  const [qrValue, setQrValue] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [notification, setNotification] = useState<{ show: boolean; message: string; type: 'success' | 'error' | 'info' }>({
    show: false,
    message: '',
    type: 'info'
  });

  useEffect(() => {
    DataManager.initializeData();
    setBatches(DataManager.getBatchesByFarmer('farmer_1'));
    checkBlockchainConnection();
  }, []);

  // Check blockchain connection status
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

  // Connect to blockchain wallet
  const connectWallet = async () => {
    try {
      if (!BlockchainService.isMetaMaskAvailable()) {
        showNotification('MetaMask not detected. Please install MetaMask to use blockchain features.', 'error');
        return;
      }

      showNotification('Connecting to wallet...', 'info');
      await BlockchainService.connectWallet();
      await checkBlockchainConnection();
      showNotification('Wallet connected successfully!', 'success');
    } catch (error) {
      console.error('Error connecting wallet:', error);
      showNotification('Failed to connect wallet. Please try again.', 'error');
    }
  };

  // Function to show notification
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'info' });
    }, 5000);
  };

  const getRecognition = () => {
    if (recognitionRef.current) return recognitionRef.current;
    const SpeechRecognitionImpl = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionImpl) return null;
    const r: any = new SpeechRecognitionImpl();
    const langMap: Record<string, string> = { 'en': 'en-US', 'hi': 'hi-IN', 'mr': 'mr-IN', 'or': 'or-IN' };
    r.lang = langMap[locale] || 'en-US';
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      setTranscript(prev => (finalText ? (prev ? prev + ' ' : '') + finalText.trim() : prev));
      if (interim) {
        setInterimSuffix(interim);
      } else {
        setInterimSuffix('');
      }

      if (activeVoiceField) {
        const newFieldFinal = (fieldTranscript ? fieldTranscript + ' ' : '') + finalText.trim();
        const combinedLive = (newFieldFinal + (interim ? ' ' + interim : '')).trim();
        setFieldTranscript(newFieldFinal.trim());
        setFormData(prev => {
          const next = { ...prev } as any;
          if (activeVoiceField === 'quantity') {
            const numeric = combinedLive.match(/\d+(?:\.\d+)?/);
            if (numeric) next.quantity = numeric[0];
          } else if (activeVoiceField === 'product') {
            const val = resolveProductValue(combinedLive);
            if (val) next.product = val;
          } else if (activeVoiceField === 'harvestDate') {
            const val = toDateInputValue(combinedLive);
            if (val) next.harvestDate = val;
          } else if (activeVoiceField === 'price') {
            const numeric = combinedLive.match(/\d+(?:\.\d+)?/);
            if (numeric) next.price = numeric[0];
          } else if (activeVoiceField === 'variety') {
            if (combinedLive) next.variety = combinedLive;
          } else if (activeVoiceField === 'farmLocation') {
            if (combinedLive) next.farmLocation = combinedLive;
          }
          return next;
        });
        return;
      }

      if (finalText) {
        const text = (finalText || '').trim();
        const maybeProduct = resolveProductValue(text);
        const maybeDate = toDateInputValue(text);
        const maybeNumber = text.match(/\d+(?:\.\d+)?/);
        const looksLikeLocation = /\b(village|district|city|road|street|near|block)\b/i.test(text) || text.includes(',');
        setFormData(prev => {
          const next = { ...prev } as any;
          if (maybeProduct && !prev.product) {
            next.product = maybeProduct;
          } else if (maybeNumber && !prev.quantity) {
            next.quantity = maybeNumber[0];
          } else if (maybeDate && !prev.harvestDate) {
            next.harvestDate = maybeDate;
          } else if (looksLikeLocation && !prev.farmLocation) {
            next.farmLocation = text;
          } else if (!prev.variety) {
            next.variety = text;
          }
          return next;
        });
      }
    };
    r.onerror = () => {
      setIsListening(false);
    };
    r.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = r;
    return r;
  };

  const resolveProductValue = (spoken: string) => {
    const text = spoken.trim().toLowerCase();
    if (!text) return '';
    const cleaned = text.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const exact = productTypes.find(p => p.toLowerCase() === cleaned);
    if (exact) return exact;
    const contains = productTypes.find(p => cleaned.includes(p.toLowerCase()));
    if (contains) return contains;
    const words = cleaned.split(' ');
    for (const p of productTypes) {
      const pl = p.toLowerCase();
      if (words.some(w => w && pl.includes(w))) return p;
    }
    return '';
  };

  const toDateInputValue = (spoken: string): string => {
    if (!spoken) return '';
    
    const text = spoken.trim().toLowerCase();
    const today = new Date();
    
    // Handle simple voice commands
    if (text.includes('today')) {
      return today.toISOString().split('T')[0];
    }
    
    if (text.includes('yesterday')) {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      return yesterday.toISOString().split('T')[0];
    }
    
    if (text.includes('tomorrow')) {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }
    
    // For anything else, return empty and let user use the date picker
    return '';
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Create batch locally first
      const newBatch = DataManager.createBatch({
        product: formData.product,
        variety: formData.variety,
        quantity: parseFloat(formData.quantity),
        price: parseFloat(formData.price),
        unit: 'kg',
        harvestDate: formData.harvestDate,
        farmLocation: formData.farmLocation,
        farmerId: 'farmer_1',
        farmerName: 'Rajesh Kumar',
        photos: formData.photos,
        voiceNotes: transcript.trim() || (voiceRecorded ? 'Voice note recorded' : '')
      });

      // Try to record on blockchain if connected
      let txHashString = '';
      if (blockchainConnected) {
        try {
          showNotification('Recording batch on blockchain...', 'info');
          const blockchainResult = await BlockchainService.recordBatchOnChain(newBatch);
          
          // Handle both string and object return types from blockchain service
          if (typeof blockchainResult === 'string') {
            txHashString = blockchainResult;
          } else if (blockchainResult && typeof blockchainResult === 'object' && 'txHash' in blockchainResult) {
            txHashString = blockchainResult.txHash;
          }
          
          newBatch.blockchainTxHash = txHashString; // Add blockchain hash to the batch
          setBlockchainTxHash(txHashString);
          showNotification('Batch successfully recorded on blockchain!', 'success');
        } catch (blockchainError) {
          console.error('Blockchain recording failed:', blockchainError);
          showNotification('Batch created locally, but blockchain recording failed. You can try again later.', 'error');
        }
      } else {
        showNotification('Batch created locally. Connect wallet to record on blockchain.', 'info');
      }

      // Update local state
      setBatches(prevBatches => [...prevBatches, newBatch]);
      setShowCreateForm(false);
      resetForm();

      // Show success notification
      showNotification(`✅ Batch ${newBatch.id} added to marketplace${txHashString ? ` (Blockchain Tx: ${txHashString.substring(0, 10)}...)` : ''}`, 'success');

    } catch (error) {
      console.error('Error creating batch:', error);
      showNotification('Failed to create batch. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({ 
      product: '',
      variety: '',
      quantity: '',
      harvestDate: '',
      farmLocation: '',
      price: '',
      photos: []
    });
    setVoiceRecorded(false);
    setTranscript('');
    setInterimSuffix('');
    setBlockchainTxHash('');
  };

  const handleVoiceInput = () => {
    const recognition = getRecognition();
    if (!recognition) {
      showNotification('Speech recognition is not supported in this browser.', 'error');
      return;
    }
    if (isListening) {
      recognition.stop();
      setIsListening(false);
      setVoiceRecorded(true);
      setActiveVoiceField('');
      return;
    }
    try {
      setTranscript('');
      setInterimSuffix('');
      setFieldTranscript('');
      recognition.start();
      setIsListening(true);
    } catch (err) {
      showNotification('Error starting voice recognition.', 'error');
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending_approval: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      with_distributor: 'bg-purple-100 text-purple-800',
      in_transit_to_retailer: 'bg-orange-100 text-orange-800',
      with_retailer: 'bg-green-100 text-green-800',
      sold_to_consumer: 'bg-gray-100 text-gray-800',
      listed: 'bg-gray-100 text-gray-800',
      sold: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const openQRModal = (batchId: string) => {
    const url = DataManager.generateQRUrl(batchId);
    setQrBatchId(batchId);
    setQrValue(url);
    setShowQRModal(true);
  };

  const closeQRModal = () => {
    setShowQRModal(false);
    setQrBatchId(null);
    setQrValue('');
  };

  const downloadQR = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${qrBatchId}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Notification Toast */}
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-md shadow-lg max-w-sm ${
          notification.type === 'success' ? 'bg-green-500 text-white' : 
          notification.type === 'error' ? 'bg-red-500 text-white' : 
          'bg-blue-500 text-white'
        }`}>
          <div className="flex items-center">
            {notification.type === 'success' && <CheckCircle className="h-4 w-4 mr-2" />}
            {notification.type === 'error' && <XCircle className="h-4 w-4 mr-2" />}
            {notification.type === 'info' && <Clock className="h-4 w-4 mr-2" />}
            <span className="text-sm">{notification.message}</span>
          </div>
        </div>
      )}

      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Tractor className="h-8 w-8 text-green-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('farmer.title')}</h1>
            </div>
            <div className="flex items-center gap-3">
              {/* Blockchain Status */}
              <div className="flex items-center gap-2">
                {blockchainConnected ? (
                  <div className="flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    <span>Blockchain Connected</span>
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
              <LanguageSwitcher />
              <button
                onClick={onBack}
                className="text-gray-500 hover:text-gray-700 font-medium"
              >
                {t('common.changeRole')}
              </button>
            </div>
          </div>
          {/* Wallet Address Display */}
          {blockchainConnected && walletAddress && (
            <div className="pb-3">
              <p className="text-xs text-gray-500">
                Connected Wallet: <span className="font-mono">{walletAddress.substring(0, 8)}...{walletAddress.substring(walletAddress.length - 6)}</span>
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">{t('farmer.createNewBatch')}</h2>
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('farmer.newBatch')}
                </button>
              </div>
            </div>

            {showCreateForm && (
              <div className="p-6">
                <form onSubmit={handleCreateBatch} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.productType')}</label>
                    <select
                      value={formData.product}
                      onFocus={() => setActiveVoiceField('product')}
                      onChange={(e) => setFormData(prev => ({ ...prev, product: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Product</option>
                      {productTypes.map(product => (
                        <option key={product} value={product}>{t(`products.${product}`)}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.variety')}</label>
                    <input
                      type="text"
                      value={formData.variety}
                      onFocus={() => setActiveVoiceField('variety')}
                      onChange={(e) => setFormData(prev => ({ ...prev, variety: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Roma, Basmati"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.quantity')}</label>
                    <input
                      type="number"
                      value={formData.quantity}
                      onFocus={() => setActiveVoiceField('quantity')}
                      onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('farmer.quantityPlaceholder')}
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.price')}</label>
                    <input
                      type="number"
                      value={formData.price}
                      onFocus={() => setActiveVoiceField('price')}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('farmer.pricePlaceholder')}
                      min="0"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.harvestDate')}</label>
                    <input
                      type="date"
                      value={formData.harvestDate}
                      onFocus={() => setActiveVoiceField('harvestDate')}
                      onChange={(e) => setFormData(prev => ({ ...prev, harvestDate: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.farmLocation')}</label>
                    <input
                      type="text"
                      value={formData.farmLocation}
                      onFocus={() => setActiveVoiceField('farmLocation')}
                      onChange={(e) => setFormData(prev => ({ ...prev, farmLocation: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder={t('farmer.farmLocationPlaceholder')}
                      required
                    />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isListening
                          ? 'bg-red-100 text-red-800'
                          : (transcript || voiceRecorded)
                            ? 'bg-green-100 text-green-800'
                            : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                      }`}
                    >
                      <Mic className="h-4 w-4 mr-2" />
                      {isListening ? t('farmer.listening') : (transcript || voiceRecorded) ? t('farmer.voiceRecorded') : t('farmer.voiceInput')}
                    </button>
                    <p className="text-xs text-gray-500 mt-1">Voice input helps low-literacy users.</p>
                    {isListening && (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        {(['product','variety','quantity', 'price', 'harvestDate','farmLocation'] as const).map(f => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setActiveVoiceField(f)}
                            className={`px-2 py-1 rounded border ${activeVoiceField === f ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-700 border-gray-300'}`}
                          >
                            {activeVoiceField === f ? `🎤 ${f}` : f}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setActiveVoiceField('')}
                          className={`px-2 py-1 rounded border ${activeVoiceField === '' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-700 border-gray-300'}`}
                        >
                          none
                        </button>
                      </div>
                    )}
                    {(isListening || transcript) && (
                      <div className="mt-3 p-3 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-700">
                        <span className="font-medium mr-1">Transcript:</span>
                        <span>{transcript}</span>
                        {isListening && interimSuffix && (
                          <span className="opacity-60"> {interimSuffix}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('farmer.photosEvidence')}</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Upload batch photos</p>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        id="photo-upload"
                        onChange={(e) => {
                          const files = e.target.files;
                          if (files && files.length > 0) {
                            const newPhotos = Array.from(files).map(file => URL.createObjectURL(file));
                            setFormData(prev => ({
                              ...prev,
                              photos: [...prev.photos, ...newPhotos]
                            }));
                            showNotification(`Added ${files.length} photo(s)`, 'success');
                          }
                        }}
                      />
                      <label
                        htmlFor="photo-upload"
                        className="mt-2 inline-block bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg cursor-pointer text-sm font-medium transition-colors"
                      >
                        {t('farmer.chooseFiles')}
                      </label>
                      {formData.photos.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm text-gray-600 mb-2">Uploaded photos ({formData.photos.length}):</p>
                          <div className="flex flex-wrap gap-2">
                            {formData.photos.map((photo, index) => (
                              <img
                                key={index}
                                src={photo}
                                alt={`Batch photo ${index + 1}`}
                                className="w-16 h-16 object-cover rounded-lg border border-gray-300"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Blockchain Status Info */}
                  {!blockchainConnected && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 text-yellow-600 mr-2" />
                        <p className="text-sm text-yellow-800">
                          Connect your wallet to record batches on blockchain for enhanced traceability and trust.
                        </p>
                      </div>
                    </div>
                  )}

                  {blockchainTxHash && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center">
                        <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                        <div className="text-sm text-green-800">
                          <p className="font-medium">Blockchain Transaction Successful!</p>
                          <p className="font-mono text-xs mt-1">Tx: {blockchainTxHash.substring(0, 20)}...</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors shadow-md hover:shadow-lg ${
                      isSubmitting 
                        ? 'bg-gray-400 text-gray-700 cursor-not-allowed' 
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {isSubmitting ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Creating Batch...
                      </div>
                    ) : (
                      t('farmer.createBatchAndQR')
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('farmer.myBatches')}</h2>
            </div>
            <div className="p-6">
              {batches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No batches created yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.batchId')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.product')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.quantity')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.status')}</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Blockchain</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batches.map((batch) => (
                        <tr key={batch.id} className="border-b border-gray-100">
                          <td className="py-3 px-4 font-mono text-sm">{batch.id}</td>
                          <td className="py-3 px-4">{t(`products.${batch.product}`)}</td>
                          <td className="py-3 px-4">{batch.quantity}{batch.unit}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                              {t(`status.${batch.status}`)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {batch.blockchainTxHash ? (
                              <div className="flex items-center text-green-600">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                <span className="text-xs">On Chain</span>
                              </div>
                            ) : (
                              <div className="flex items-center text-gray-400">
                                <XCircle className="h-3 w-3 mr-1" />
                                <span className="text-xs">Local</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => openQRModal(batch.id)}
                                className="flex items-center bg-gray-800 hover:bg-gray-900 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <QrCode className="h-3 w-3 mr-1" />
                                {t('farmer.viewQR')}
                              </button>
                              <button
                                onClick={() => showNotification(`Download QR for ${batch.id}`, 'info')}
                                className="flex items-center bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <Download className="h-3 w-3 mr-1" />
                                Download
                              </button>
                              <button
                                onClick={() => showNotification(`Print QR for ${batch.id}`, 'info')}
                                className="flex items-center bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                              >
                                <Printer className="h-3 w-3 mr-1" />
                                Print
                              </button>
                              {!batch.blockchainTxHash && blockchainConnected && (
                                <button
                                  onClick={async () => {
                                    try {
                                      showNotification('Recording on blockchain...', 'info');
                                      const blockchainResult = await BlockchainService.recordBatchOnChain(batch);
                                      
                                      // Handle both string and object return types from blockchain service
                                      let txHashString = '';
                                      if (typeof blockchainResult === 'string') {
                                        txHashString = blockchainResult;
                                      } else if (blockchainResult && typeof blockchainResult === 'object' && 'txHash' in blockchainResult) {
                                        txHashString = blockchainResult.txHash;
                                      }
                                      
                                      showNotification(`Blockchain recorded! Tx: ${txHashString.substring(0, 10)}...`, 'success');
                                      // Update batch with blockchain hash
                                      setBatches(prev => 
                                        prev.map(b => 
                                          b.id === batch.id 
                                            ? { ...b, blockchainTxHash: txHashString }
                                            : b
                                        )
                                      );
                                    } catch (error) {
                                      showNotification('Failed to record on blockchain', 'error');
                                    }
                                  }}
                                  className="flex items-center bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                                >
                                  <Wallet className="h-3 w-3 mr-1" />
                                  Record
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* QR Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch QR Code</h3>
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-lg border">
                <QRCodeCanvas
                  value={qrValue}
                  size={220}
                  includeMargin={true}
                  level="M"
                  ref={qrCanvasRef}
                />
              </div>
              <p className="text-xs text-gray-500 mt-3 break-all">{qrValue}</p>
              <div className="flex items-center space-x-3 mt-5">
                <button
                  onClick={downloadQR}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Download QR
                </button>
                <button
                  onClick={closeQRModal}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}