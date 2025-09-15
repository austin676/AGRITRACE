import React, { useState, useEffect } from 'react';
import { Settings, BarChart3, Users, Package, TrendingUp, CheckCircle } from 'lucide-react';
import { Batch, User } from '../../types';
import { DataManager } from '../../utils/dataManager';
import { useI18n, LanguageSwitcher } from '../../i18n';

interface AdminDashboardProps {
  onBack: () => void;
}

export function AdminDashboard({ onBack }: AdminDashboardProps) {
  const { t } = useI18n();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activeView, setActiveView] = useState<'overview' | 'batches' | 'users' | 'analytics'>('overview');

  useEffect(() => {
    DataManager.initializeData();
    setBatches(DataManager.getAllBatches());
    setUsers(DataManager.getUsers());
  }, []);

  const getStatusStats = () => {
    const statusCounts = batches.reduce((acc, batch) => {
      acc[batch.status] = (acc[batch.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return statusCounts;
  };

  const statusStats = getStatusStats();
  const totalBatches = batches.length;
  const verifiedBatches = batches.filter(b => b.timeline.some(ti => ti.verified)).length;

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <Package className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">{t('admin.totalBatches')}</p>
              <p className="text-2xl font-bold text-gray-900">{totalBatches}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">{t('admin.verifiedBatches')}</p>
              <p className="text-2xl font-bold text-gray-900">{verifiedBatches}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <Users className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">{t('admin.activeUsers')}</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-orange-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">{t('admin.completionRate')}</p>
              <p className="text-2xl font-bold text-gray-900">{Math.round((verifiedBatches / totalBatches) * 100) || 0}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.statusDistribution')}</h3>
        <div className="space-y-3">
          {Object.entries(statusStats).map(([status, count]) => (
            <div key={status} className="flex items-center justify-between">
              <span className="text-sm text-gray-700 capitalize">{status.replace('_', ' ')}</span>
              <div className="flex items-center">
                <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(count / totalBatches) * 100}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-900 w-8">{count}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderBatches = () => (
    <div className="bg-white rounded-lg shadow-md">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">{t('admin.allBatches')}</h3>
      </div>
      <div className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.batchId')}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.product')}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">{t('admin.farmer')}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">{t('table.status')}</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">{t('admin.created')}</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => (
                <tr key={batch.id} className="border-b border-gray-100">
                  <td className="py-3 px-4 font-mono text-sm">{batch.id}</td>
                  <td className="py-3 px-4">{batch.product} - {batch.variety}</td>
                  <td className="py-3 px-4">{batch.farmerName}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                      {batch.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {new Date(batch.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Settings className="h-8 w-8 text-gray-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">{t('admin.title')}</h1>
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
        <div className="mb-6">
          <nav className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'batches', label: 'All Batches', icon: Package },
              { id: 'users', label: 'Users', icon: Users }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id as typeof activeView)}
                  className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeView === tab.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {activeView === 'overview' && renderOverview()}
        {activeView === 'batches' && renderBatches()}
        {activeView === 'users' && (
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">System Users</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {users.map((user) => (
                  <div key={user.id} className="border border-gray-200 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900">{user.name}</h4>
                    <p className="text-sm text-gray-600 capitalize">{user.role}</p>
                    <p className="text-sm text-gray-500">{user.location}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}