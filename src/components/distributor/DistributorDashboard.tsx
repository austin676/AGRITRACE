import React, { useState, useEffect } from 'react';
import { Package, Check, X, Star, MessageSquare, Send } from 'lucide-react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { useI18n, LanguageSwitcher } from '../../i18n';
import { QRCodeCanvas } from 'qrcode.react';

interface DistributorDashboardProps {
  onBack: () => void;
}

export function DistributorDashboard({ onBack }: DistributorDashboardProps) {
  const { t } = useI18n();
  const distributorId = 'distributor_1';
  const [pendingBatches, setPendingBatches] = useState<Batch[]>([]);
  const [approvedBatches, setApprovedBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
  const [qualityRating, setQualityRating] = useState(5);
  const [comments, setComments] = useState('');
  const [visibleQrBatches, setVisibleQrBatches] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' | null }>({ text: '', type: null });

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = () => {
    DataManager.initializeData();
    setPendingBatches(DataManager.getBatchesByStatusAndUser('pending_approval', distributorId));
    setApprovedBatches(DataManager.getBatchesByStatusAndUser('approved', distributorId));
  };

  const handleApprove = (batchId: string) => {
    if (!comments.trim()) {
      setMessage({ text: 'Please add comments before approving', type: 'error' });
      return;
    }

    DataManager.approveBatch(batchId, qualityRating, comments);
    fetchBatches();
    setSelectedBatch(null);
    setComments('');
    setQualityRating(5);
    setMessage({ text: `Batch ${batchId} approved successfully!`, type: 'success' });
  };

  const handleReject = (batchId: string) => {
    if (!comments.trim()) {
      setMessage({ text: 'Please add a rejection reason', type: 'error' });
      return;
    }
    DataManager.updateBatchStatus(batchId, 'rejected', 'Logistics X', 'Depot D-3', 'rejected with comments');
    fetchBatches();
    setSelectedBatch(null);
    setComments('');
    setMessage({ text: `Batch ${batchId} rejected successfully.`, type: 'success' });
  };

  const sendToRetailer = (batchId: string) => {
    DataManager.updateBatchStatus(batchId, 'in_transit_to_retailer', 'Logistics X', 'Depot D-3', 'shipped to retailer');
    fetchBatches();
    setMessage({ text: `Batch ${batchId} sent to retailer.`, type: 'success' });
  };


  const toggleQrForBatch = (batchId: string) => {
    setVisibleQrBatches((prev) => {
      const next = new Set(prev);
      if (next.has(batchId)) {
        next.delete(batchId);
      } else {
        next.add(batchId);
      }
      return next;
    });
  };

  const downloadQr = (batchId: string) => {
    const canvas = document.getElementById(`qr-${batchId}`) as HTMLCanvasElement | null;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${batchId}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStars = (rating: number, onRatingChange?: (rating: number) => void) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange?.(star)}
            className={`${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            } hover:text-yellow-400 transition-colors`}
          >
            <Star className="h-5 w-5 fill-current" />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Package className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('distributor.title')}</h1>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <button
                onClick={onBack}
                className="text-gray-500 hover:text-gray-700 font-medium"
              >
                {t('common.changeRole')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message.text && (
          <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {message.text}
          </div>
        )}
        
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('distributor.incomingBatches')}</h2>
              <p className="text-sm text-gray-600">{t('distributor.awaitingApproval')} ({pendingBatches.length})</p>
            </div>
            <div className="p-6">
              {pendingBatches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No pending batches</p>
              ) : (
                <div className="space-y-4">
                  {pendingBatches.map((batch) => (
                    <div key={batch.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{t(`products.${batch.product}`)} - {batch.variety}</h3>
                          <p className="text-sm text-gray-600">Farmer: {batch.farmerName}</p>
                          <p className="text-sm text-gray-600">{t('table.quantity')}: {batch.quantity}{batch.unit}</p>
                          <p className="text-sm text-gray-600">Location: {batch.farmLocation}</p>
                        </div>
                        <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{batch.id}</span>
                      </div>
                      {batch.photos.length > 0 && (
                        <div className="mb-3">
                          <img
                            src={batch.photos[0]}
                            alt={batch.product}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                        </div>
                      )}
                      {selectedBatch === batch.id ? (
                        <div className="space-y-3 pt-3 border-t border-gray-200">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Quality Rating</label>
                            {renderStars(qualityRating, setQualityRating)}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Comments</label>
                            <textarea
                              value={comments}
                              onChange={(e) => setComments(e.target.value)}
                              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              rows={3}
                              placeholder="Add quality assessment comments..."
                            />
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleApprove(batch.id)}
                              className="flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              <Check className="h-4 w-4 mr-2" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(batch.id)}
                              className="flex items-center bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              <X className="h-4 w-4 mr-2" />
                              Reject
                            </button>
                            <button
                              onClick={() => setSelectedBatch(null)}
                              className="text-gray-600 hover:text-gray-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              setSelectedBatch(batch.id);
                              setComments('');
                              setQualityRating(5);
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                          >
                            {t('distributor.reviewBatch')}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('distributor.approvedInventory')}</h2>
              <p className="text-sm text-gray-600">{t('distributor.readyForShipment')} ({approvedBatches.length})</p>
            </div>
            <div className="p-6">
              {approvedBatches.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No approved batches</p>
              ) : (
                <div className="space-y-4">
                  {approvedBatches.map((batch) => (
                    <div key={batch.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{t(`products.${batch.product}`)} - {batch.variety}</h3>
                          <p className="text-sm text-gray-600">Farmer: {batch.farmerName}</p>
                          <p className="text-sm text-gray-600">{t('table.quantity')}: {batch.quantity}{batch.unit}</p>
                          {batch.qualityRating && (
                            <div className="flex items-center mt-1">
                              {renderStars(batch.qualityRating)}
                              <span className="text-sm text-gray-600 ml-2">({batch.qualityRating}/5)</span>
                            </div>
                          )}
                        </div>
                        <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{batch.id}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="text-sm">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                            Ready to Ship
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleQrForBatch(batch.id)}
                            className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-300"
                          >
                            {visibleQrBatches.has(batch.id) ? 'Hide QR' : 'Show QR'}
                          </button>
                          <button
                            onClick={() => sendToRetailer(batch.id)}
                            className="flex items-center bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                          >
                            <Send className="h-4 w-4 mr-2" />
                            {t('distributor.sendToRetailer')}
                          </button>
                        </div>
                      </div>
                      {visibleQrBatches.has(batch.id) && (
                        <div className="mt-4 p-3 border rounded-lg bg-gray-50">
                          <div className="flex items-center gap-4">
                            <QRCodeCanvas id={`qr-${batch.id}`} value={DataManager.generateQRUrl(batch.id)} size={128} includeMargin />
                            <div>
                              <p className="text-sm text-gray-700 mb-2">Batch ID: <span className="font-mono">{batch.id}</span></p>
                              <button
                                onClick={() => downloadQr(batch.id)}
                                className="bg-gray-800 hover:bg-black text-white px-3 py-2 rounded-md text-sm"
                              >
                                Download QR
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
