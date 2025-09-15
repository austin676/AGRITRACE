import React, { useRef, useState } from 'react';
import { Users, Search, QrCode, Check, Clock, AlertCircle } from 'lucide-react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { Html5Qrcode } from 'html5-qrcode';
import { useI18n } from '../../i18n';

interface ConsumerScanProps {
  onBack: () => void;
  initialBatchId?: string;
}

export function ConsumerScan({ onBack, initialBatchId }: ConsumerScanProps) {
  const [batchId, setBatchId] = useState(initialBatchId || '');
  const [batch, setBatch] = useState<Batch | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { t } = useI18n();
  const [scannerOpen, setScannerOpen] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerRegionId = 'qr-reader-region';

  React.useEffect(() => {
    if (initialBatchId) {
      handleSearch();
    }
  }, [initialBatchId]);

  const openScanner = async () => {
    setError('');
    setScannerOpen(true);
    // Initialize on next tick to ensure region is mounted
    setTimeout(async () => {
      try {
        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode(scannerRegionId);
        }
        await scannerRef.current.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            // Accept full URLs or plain IDs
            try {
              let idCandidate = decodedText;
              if (/^https?:\/\//i.test(decodedText)) {
                const u = new URL(decodedText);
                const p = new URLSearchParams(u.search);
                const q = p.get('batch');
                if (q) idCandidate = q;
              }
              if (idCandidate) {
                setBatchId(idCandidate);
                handleSearchWith(idCandidate);
                closeScanner();
              }
            } catch (_) {
              // If new URL() fails, treat as raw ID
              if (decodedText) {
                setBatchId(decodedText);
                handleSearchWith(decodedText);
                closeScanner();
              }
            }
          },
          () => {}
        );
      } catch (e) {
        setError('Unable to access camera. Please grant permission or try another device.');
        setScannerOpen(false);
      }
    }, 0);
  };

  const closeScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      if (scannerRef.current) {
        await scannerRef.current.clear();
      }
    } catch (_) {}
    setScannerOpen(false);
  };

  const handleSearch = () => {
    if (!batchId.trim()) {
      setError('Please enter a batch ID');
      return;
    }

    setIsLoading(true);
    setError('');

    // Simulate API delay
    setTimeout(() => {
      DataManager.initializeData();
      const foundBatch = DataManager.getBatchById(batchId);
      
      if (foundBatch) {
        setBatch(foundBatch);
      } else {
        setError('Batch not found');
      }
      setIsLoading(false);
    }, 1000);
  };

  const handleSearchWith = (id: string) => {
    if (!id.trim()) return;
    setIsLoading(true);
    setError('');
    setTimeout(() => {
      DataManager.initializeData();
      const foundBatch = DataManager.getBatchById(id);
      if (foundBatch) {
        setBatch(foundBatch);
      } else {
        setError('Batch not found');
      }
      setIsLoading(false);
    }, 300);
  };

  const getStakeholderIcon = (stakeholder: string) => {
    const icons = {
      farmer: '🚜',
      distributor: '📦',
      retailer: '🏪'
    };
    return icons[stakeholder as keyof typeof icons] || '📋';
  };

  const getVerificationBadge = (verified: boolean) => {
    return verified ? (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <Check className="h-3 w-3 mr-1" />
        verified
      </span>
    ) : (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
        <AlertCircle className="h-3 w-3 mr-1" />
        unverified
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-orange-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('consumer.title')}</h1>
            </div>
            <button
              onClick={onBack}
              className="text-gray-500 hover:text-gray-700 font-medium"
            >
              {t('common.changeRole')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* QR Scanner Section */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">{t('consumer.scannerTitle')}</h2>
          </div>
          <div className="p-6">
            <div className="text-center mb-6">
              <button
                onClick={openScanner}
                className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-colors shadow-md hover:shadow-lg flex items-center mx-auto"
              >
                <QrCode className="h-6 w-6 mr-3" />
                {t('consumer.scanQrCode')}
              </button>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <p className="text-center text-gray-500 mb-4">{t('consumer.orEnter')}</p>
              <div className="flex space-x-3 max-w-md mx-auto">
                <input
                  type="text"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  placeholder={t('consumer.inputPlaceholder')}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <button
                  onClick={handleSearch}
                  disabled={isLoading}
                  className="flex items-center bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  {isLoading ? (
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  {t('consumer.search')}
                </button>
              </div>
              {error && (
                <p className="text-red-600 text-center mt-2 text-sm">{error}</p>
              )}
            </div>
          </div>
        </div>

        {/* Batch Journey Display */}
        {batch && (
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('consumer.journeyTimeline')}</h2>
            </div>
            <div className="p-6">
              {/* Batch Details */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('consumer.batchDetails')}</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">{t('consumer.product')}:</span> {t(`products.${batch.product}`)} - {batch.variety}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{t('consumer.batchId')}:</span> {batch.id}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{t('consumer.quantity')}:</span> {batch.quantity}{batch.unit}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">{t('consumer.harvestDate')}:</span> {new Date(batch.harvestDate).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="space-y-4">
                {batch.timeline.map((event) => (
                  <div key={event.id} className="flex items-start">
                    <div className="flex-shrink-0 mr-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                        event.verified ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        {getStakeholderIcon(event.stakeholder)}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center space-x-3">
                          <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                            {event.stakeholder}
                          </h4>
                          <span className="text-sm text-gray-600">•</span>
                          <span className="text-sm font-medium text-gray-900">{event.stakeholderName}</span>
                        </div>
                        {getVerificationBadge(event.verified)}
                      </div>
                      <p className="text-sm text-gray-600">
                        {event.action} • {event.location} • {new Date(event.timestamp).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500 capitalize">Status: {event.status.replace('_', ' ')}</p>
                    </div>
                  </div>
                ))}

                {/* Current Status */}
                <div className="border-t border-gray-200 pt-4 mt-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">{t('consumer.currentStatus')}</h4>
                    <p className="text-blue-800 capitalize">{batch.status.replace('_', ' ')}</p>
                    {batch.status === 'sold_to_consumer' && (
                      <p className="text-sm text-blue-700 mt-1">✅ {t('consumer.completed')}</p>
                    )}
                  </div>
                </div>
              </div>

              {batch.photos.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-medium text-gray-700 mb-3">Product Photos</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {batch.photos.map((photo, index) => (
                      <img
                        key={index}
                        src={photo}
                        alt={`${batch.product} batch ${batch.id}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Scanner Modal */}
      {scannerOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-4 w-full max-w-md">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-900">{t('consumer.scanModalTitle')}</h3>
              <button onClick={closeScanner} className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1 rounded-md">{t('consumer.close')}</button>
            </div>
            <div id={scannerRegionId} className="w-full h-[320px] rounded-md overflow-hidden border" />
            <p className="text-xs text-gray-500 mt-2">{t('consumer.pointCamera')}</p>
          </div>
        </div>
      )}
    </div>
  );
}