import { Batch, User } from '../types';

export const mockUsers: User[] = [
  { id: 'farmer_1', name: 'Rajesh Kumar', role: 'farmer', location: 'Village K-1, Cuttack' },
  { id: 'farmer_2', name: 'Meera Patel', role: 'farmer', location: 'Village P-2, Puri' },
  { id: 'farmer_3', name: 'Amit Singh', role: 'farmer', location: 'Village A-3, Bhubaneswar' },
  { id: 'distributor_1', name: 'Logistics X', role: 'distributor', location: 'Depot D-3' },
  { id: 'retailer_1', name: 'Fresh Mart', role: 'retailer', location: 'Store S-1' },
];

export const mockBatches: Batch[] = [
  {
    id: 'b-1001',
    product: 'Tomatoes',
    variety: 'Roma',
    quantity: 100,
    price: 30,
    unit: 'kg',
    harvestDate: '2025-01-10',
    farmLocation: 'Village K-1, Cuttack',
    farmerId: 'farmer_1',
    farmerName: 'Rajesh Kumar',
    status: 'pending_approval',
    createdAt: '2025-01-10T08:30:00Z',
    photos: ['https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg'],
    voiceNotes: 'Fresh harvest, perfect ripeness',
    timeline: [
      {
        id: 'timeline_1',
        batchId: 'b-1001',
        stakeholder: 'farmer',
        stakeholderName: 'Rajesh Kumar',
        action: 'created',
        location: 'Village K-1, Cuttack',
        timestamp: '2025-01-10T08:30:00Z',
        verified: true,
        status: 'pending_approval'
      }
    ]
  },
  {
    id: 'b-1002',
    product: 'Rice',
    variety: 'Basmati',
    quantity: 500,
    price: 60,
    unit: 'kg',
    harvestDate: '2025-01-08',
    farmLocation: 'Village P-2, Puri',
    farmerId: 'farmer_2',
    farmerName: 'Meera Patel',
    status: 'with_distributor',
    createdAt: '2025-01-08T10:15:00Z',
    photos: ['https://images.pexels.com/photos/1109197/pexels-photo-1109197.jpeg'],
    voiceNotes: 'High quality harvest, stored properly',
    timeline: [
      {
        id: 'timeline_2',
        batchId: 'b-1002',
        stakeholder: 'farmer',
        stakeholderName: 'Meera Patel',
        action: 'created',
        location: 'Village P-2, Puri',
        timestamp: '2025-01-08T10:15:00Z',
        verified: true,
        status: 'pending_approval'
      },
      {
        id: 'timeline_3',
        batchId: 'b-1002',
        stakeholder: 'distributor',
        stakeholderName: 'Logistics X',
        action: 'received',
        location: 'Depot D-3',
        timestamp: '2025-01-09T14:20:00Z',
        verified: true,
        status: 'with_distributor'
      }
    ],
    qualityRating: 5,
    comments: 'Excellent quality rice, well packaged',
    distributorId: 'distributor_1'
  },
  {
    id: 'b-1003',
    product: 'Potatoes',
    variety: 'Russet',
    quantity: 200,
    price: 15,
    unit: 'kg',
    harvestDate: '2025-01-05',
    farmLocation: 'Village A-3, Bhubaneswar',
    farmerId: 'farmer_3',
    farmerName: 'Amit Singh',
    status: 'with_retailer',
    createdAt: '2025-01-05T09:45:00Z',
    photos: ['https://images.pexels.com/photos/144248/potatoes-vegetables-erdfrucht-bio-144248.jpeg'],
    voiceNotes: 'Premium potatoes, perfect for retail',
    timeline: [
      {
        id: 'timeline_4',
        batchId: 'b-1003',
        stakeholder: 'farmer',
        stakeholderName: 'Amit Singh',
        action: 'created',
        location: 'Village A-3, Bhubaneswar',
        timestamp: '2025-01-05T09:45:00Z',
        verified: true,
        status: 'pending_approval'
      },
      {
        id: 'timeline_5',
        batchId: 'b-1003',
        stakeholder: 'distributor',
        stakeholderName: 'Logistics X',
        action: 'received',
        location: 'Depot D-3',
        timestamp: '2025-01-06T11:30:00Z',
        verified: true,
        status: 'with_distributor'
      },
      {
        id: 'timeline_6',
        batchId: 'b-1003',
        stakeholder: 'retailer',
        stakeholderName: 'Fresh Mart',
        action: 'received',
        location: 'Store S-1',
        timestamp: '2025-01-07T16:45:00Z',
        verified: false,
        status: 'with_retailer'
      }
    ],
    qualityRating: 4,
    comments: 'Good quality, minor sorting needed',
    distributorId: 'distributor_1',
    retailerId: 'retailer_1'
  },
  {
    id: 'b-1004',
    product: 'Spinach',
    variety: 'Baby Spinach',
    quantity: 50,
    price: 80,
    unit: 'kg',
    harvestDate: '2025-01-03',
    farmLocation: 'Village K-1, Cuttack',
    farmerId: 'farmer_1',
    farmerName: 'Rajesh Kumar',
    status: 'sold_to_consumer',
    createdAt: '2025-01-03T07:20:00Z',
    photos: ['https://images.pexels.com/photos/2255898/pexels-photo-2255898.jpeg'],
    voiceNotes: 'Organic spinach, harvested this morning',
    timeline: [
      {
        id: 'timeline_7',
        batchId: 'b-1004',
        stakeholder: 'farmer',
        stakeholderName: 'Rajesh Kumar',
        action: 'created',
        location: 'Village K-1, Cuttack',
        timestamp: '2025-01-03T07:20:00Z',
        verified: true,
        status: 'pending_approval'
      },
      {
        id: 'timeline_8',
        batchId: 'b-1004',
        stakeholder: 'distributor',
        stakeholderName: 'Logistics X',
        action: 'received',
        location: 'Depot D-3',
        timestamp: '2025-01-04T09:15:00Z',
        verified: true,
        status: 'with_distributor'
      },
      {
        id: 'timeline_9',
        batchId: 'b-1004',
        stakeholder: 'retailer',
        stakeholderName: 'Fresh Mart',
        action: 'received',
        location: 'Store S-1',
        timestamp: '2025-01-05T12:30:00Z',
        verified: true,
        status: 'sold_to_consumer'
      }
    ],
    qualityRating: 5,
    comments: 'Premium quality, sold quickly',
    distributorId: 'distributor_1',
    retailerId: 'retailer_1'
  }
];

export const productTypes = [
  'Tomatoes',
  'Rice',
  'Potatoes',
  'Spinach',
  'Carrots',
  'Onions',
  'Wheat',
  'Corn',
  'Lettuce',
  'Peppers'
];