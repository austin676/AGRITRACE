import { useState, useEffect } from 'react';
import { UserRole } from './types';
import { RoleSelection } from './components/RoleSelection';
import { FarmerDashboard } from './components/farmer/FarmerDashboard';
import { DistributorDashboard } from './components/distributor/DistributorDashboard';
import { RetailerDashboard } from './components/retailer/RetailerDashboard';
import { ConsumerScan } from './components/consumer/ConsumerScan';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { MarketplacePage } from './components/marketplace/MarketplacePage';
import { DataManager } from './utils/dataManager';
import { CropProvider } from './components/marketplace/CropContext';

function App() {
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);

  useEffect(() => {
    DataManager.initializeData();

    const urlParams = new URLSearchParams(window.location.search);
    const batchParam = urlParams.get('batch');
    if (batchParam) {
      setCurrentRole('consumer');
    }
  }, []);

  const handleRoleSelect = (role: UserRole) => {
    setCurrentRole(role);
  };

  const handleBack = () => {
    setCurrentRole(null);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const getInitialBatchId = () => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('batch') || undefined;
  };

  if (!currentRole) {
    return <RoleSelection onRoleSelect={handleRoleSelect} />;
  }

  return (
    <CropProvider>
      {(() => {
        switch (currentRole) {
          case 'farmer':
            return <FarmerDashboard onBack={handleBack} />;
          case 'marketplace':
            return <MarketplacePage onBack={handleBack} />;
          case 'distributor':
            return <DistributorDashboard onBack={handleBack} />;
          case 'retailer':
            return <RetailerDashboard onBack={handleBack} />;
          case 'consumer':
            return <ConsumerScan onBack={handleBack} initialBatchId={getInitialBatchId()} />;
          case 'admin':
            return <AdminDashboard onBack={handleBack} />;
          default:
            return <RoleSelection onRoleSelect={handleRoleSelect} />;
        }
      })()}
    </CropProvider>
  );
}

export default App;
