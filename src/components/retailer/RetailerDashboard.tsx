import React, { useState, useEffect } from 'react';
import { Store, Check, AlertTriangle, Calendar, Star } from 'lucide-react';
import { Batch } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { useI18n, LanguageSwitcher } from '../../i18n';
import { QRCodeCanvas } from 'qrcode.react';

interface RetailerDashboardProps {
  onBack: () => void;
}

export function RetailerDashboard({ onBack }: RetailerDashboardProps) {
  const { t } = useI18n();
  const [incomingStock, setIncomingStock] = useState<Batch[]>([]);
  const [currentInventory, setCurrentInventory] = useState<Batch[]>([]);
  const [visibleQrBatches, setVisibleQrBatches] = useState<Set<string>>(new Set());

  useEffect(() => {
    DataManager.initializeData();
    setIncomingStock(DataManager.getBatchesByStatus('in_transit_to_retailer'));
    setCurrentInventory(DataManager.getBatchesByStatus('with_retailer'));
  }, []);

  const receiveGoods = (batchId: string) => {
    DataManager.updateBatchStatus(batchId, 'with_retailer', 'Fresh Mart', 'Store S-1', 'received');
    setIncomingStock(DataManager.getBatchesByStatus('in_transit_to_retailer'));
    setCurrentInventory(DataManager.getBatchesByStatus('with_retailer'));
    alert(`Batch ${batchId} received and added to inventory`);
  };

  const sellToConsumer = (batchId: string) => {
    DataManager.updateBatchStatus(batchId, 'sold_to_consumer', 'Fresh Mart', 'Store S-1', 'sold to consumer');
    setCurrentInventory(DataManager.getBatchesByStatus('with_retailer'));
    alert(`Batch ${batchId} sold to consumer`);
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

  const getStatusColor = (status: string) => {
    const colors = {
      pending_approval: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      with_distributor: 'bg-purple-100 text-purple-800',
      in_transit_to_retailer: 'bg-orange-100 text-orange-800',
      with_retailer: 'bg-green-100 text-green-800',
      sold_to_consumer: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getDaysUntilExpiry = (harvestDate: string) => {
    const harvest = new Date(harvestDate);
    const today = new Date();
    const expiryDate = new Date(harvest);
    expiryDate.setDate(harvest.getDate() + 14); // Assume 14 days shelf life
    const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
    return daysLeft;
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
          />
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
              <Store className="h-8 w-8 text-purple-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('retailer.title')}</h1>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Incoming Stock */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('retailer.incomingStock')}</h2>
              <p className="text-sm text-gray-600">{t('retailer.fromDistributors')} ({incomingStock.length})</p>
            </div>
            <div className="p-6">
              {incomingStock.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No incoming shipments</p>
              ) : (
                <div className="space-y-4">
                  {incomingStock.map((batch) => (
                    <div key={batch.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{t(`products.${batch.product}`)} - {batch.variety}</h3>
                          <p className="text-sm text-gray-600">From: Logistics X</p>
                          <p className="text-sm text-gray-600">{t('table.quantity')}: {batch.quantity}{batch.unit}</p>
                          <p className="text-sm text-gray-600">Harvest: {new Date(batch.harvestDate).toLocaleDateString()}</p>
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
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                          {t('retailer.inTransit')}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleQrForBatch(batch.id)}
                            className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-300"
                          >
                            {visibleQrBatches.has(batch.id) ? 'Hide QR' : 'Show QR'}
                          </button>
                          <button
                            onClick={() => receiveGoods(batch.id)}
                            className="flex items-center bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                          >
                            <Check className="h-4 w-4 mr-2" />
                            {t('retailer.receiveGoods')}
                          </button>
                        </div>
                      </div>

                      {visibleQrBatches.has(batch.id) && (
                        <div className="mt-4 p-3 border rounded-lg bg-gray-50">
                          <div className="flex items-center gap-4">
                            <QRCodeCanvas id={`qr-${batch.id}`} value={batch.id} size={128} includeMargin />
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

          {/* Current Inventory */}
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">{t('retailer.currentInventory')}</h2>
              <p className="text-sm text-gray-600">{t('retailer.inStore')} ({currentInventory.length})</p>
            </div>
            <div className="p-6">
              {currentInventory.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No inventory items</p>
              ) : (
                <div className="space-y-4">
                  {currentInventory.map((batch) => {
                    const daysLeft = getDaysUntilExpiry(batch.harvestDate);
                    const isExpiringSoon = daysLeft <= 3;

                    return (
                      <div key={batch.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-gray-900">{t(`products.${batch.product}`)} - {batch.variety}</h3>
                            <p className="text-sm text-gray-600">{t('table.quantity')}: {batch.quantity}{batch.unit}</p>
                            <p className="text-sm text-gray-600">Harvest: {new Date(batch.harvestDate).toLocaleDateString()}</p>
                            <div className="flex items-center mt-1">
                              <Calendar className="h-4 w-4 text-gray-400 mr-1" />
                              <span className={`text-sm ${isExpiringSoon ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                                {daysLeft > 0 ? `${daysLeft} days left` : 'Expired'}
                              </span>
                              {isExpiringSoon && <AlertTriangle className="h-4 w-4 text-red-500 ml-1" />}
                            </div>
                          </div>
                          <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">{batch.id}</span>
                        </div>

                        <div className="flex justify-between items-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>{t('retailer.inStore')}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => toggleQrForBatch(batch.id)}
                              className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-300"
                            >
                              {visibleQrBatches.has(batch.id) ? 'Hide QR' : 'Show QR'}
                            </button>
                            <button
                              onClick={() => sellToConsumer(batch.id)}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              {t('retailer.sellToConsumer')}
                            </button>
                          </div>
                        </div>

                        {visibleQrBatches.has(batch.id) && (
                          <div className="mt-4 p-3 border rounded-lg bg-gray-50">
                            <div className="flex items-center gap-4">
                              <QRCodeCanvas id={`qr-${batch.id}`} value={batch.id} size={128} includeMargin />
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}