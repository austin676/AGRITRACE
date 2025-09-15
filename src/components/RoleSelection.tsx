import React, { useState } from 'react';
import { Tractor, Package, Store, Users, Settings } from 'lucide-react';
import { UserRole } from '../types';

interface RoleSelectionProps {
  onRoleSelect: (role: UserRole) => void;
}

const roles = [
  { id: 'farmer', label: 'Farmer', icon: Tractor, color: 'bg-green-600 hover:bg-green-700', description: 'Create and manage batches' },
  { id: 'marketplace', label: 'Marketplace', icon: Store, color: 'bg-yellow-600 hover:bg-yellow-700', description: 'Browse and purchase from farmers' },
  { id: 'distributor', label: 'Distributor', icon: Package, color: 'bg-blue-600 hover:bg-blue-700', description: 'Approve and process batches' },
  { id: 'retailer', label: 'Retailer', icon: Store, color: 'bg-purple-600 hover:bg-purple-700', description: 'Receive and sell products' },
  { id: 'consumer', label: 'Consumer', icon: Users, color: 'bg-orange-600 hover:bg-orange-700', description: 'Scan and trace products' },
  { id: 'admin', label: 'Admin', icon: Settings, color: 'bg-gray-600 hover:bg-gray-700', description: 'System overview and analytics' }
];

export function RoleSelection({ onRoleSelect }: RoleSelectionProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const handleRoleClick = (roleId: UserRole) => {
    setSelectedRole(roleId);
  };

  const handleEnterApp = () => {
    if (selectedRole) {
      onRoleSelect(selectedRole);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Farm-to-Fork Traceability</h1>
          <p className="text-xl text-gray-600">Pick a role to explore the supply chain demo</p>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Select a role</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <button
                  key={role.id}
                  onClick={() => handleRoleClick(role.id as UserRole)}
                  className={`
                    p-6 rounded-xl border-2 transition-all duration-200 text-left
                    ${selectedRole === role.id 
                      ? 'border-green-500 bg-green-50 shadow-md transform scale-105' 
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center mb-3">
                    <div className={`p-3 rounded-lg ${role.color} text-white mr-3`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{role.label}</h3>
                  </div>
                  <p className="text-sm text-gray-600">{role.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {selectedRole && (
          <div className="text-center space-y-4">
            <p className="text-lg text-gray-700">
              Selected: <span className="font-semibold capitalize">{selectedRole}</span>
            </p>
            <button
              onClick={handleEnterApp}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg text-lg font-semibold transition-colors duration-200 shadow-md hover:shadow-lg"
            >
              Enter App
            </button>
          </div>
        )}
      </div>
    </div>
  );
}