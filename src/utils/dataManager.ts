import { Batch, User, TimelineEvent, BatchStatus } from '../types';
import { mockBatches, mockUsers } from '../data/mockData';
// To fix 'uuid' import errors, run 'npm install uuid @types/uuid'
import { v4 as uuidv4 } from 'uuid';
import { BlockchainService } from './blockchainService';

const STORAGE_KEYS = {
  BATCHES: 'agri_batches',
  USERS: 'agri_users',
  BATCH_COUNTER: 'agri_batch_counter'
};

export class DataManager {
// Add this method to your DataManager class
static async buyProductOnBlockchain(productId: number, quantity: number, totalPrice: string): Promise<boolean> {
  try {
    const success = await BlockchainService.buyProduct(
      productId, // Use the actual blockchain product ID
      quantity,
      totalPrice
    );
    return success;
  } catch (error) {
    console.error('Blockchain purchase failed:', error);
    throw error;
  }
}
  static initializeData(): void {
    if (!localStorage.getItem(STORAGE_KEYS.BATCHES)) {
      const initialBatches: Batch[] = [
        ...mockBatches,
        // Add mock data that is listed in the marketplace
        {
          id: 'b-1007',
          product: 'Rice',
          variety: 'Sona Masuri',
          quantity: 200,
          price: 50,
          unit: 'kg',
          harvestDate: '2023-11-05',
          farmLocation: 'Andhra Pradesh',
          farmerId: 'farmer_1',
          farmerName: 'Rajesh Kumar',
          status: 'listed',
          photos: [],
          voiceNotes: '',
          createdAt: new Date().toISOString(),
          timeline: []
        },
        {
          id: 'b-1008',
          product: 'Potatoes',
          variety: 'Kufri Chipsona',
          quantity: 150,
          price: 20,
          unit: 'kg',
          harvestDate: '2023-11-08',
          farmLocation: 'Uttar Pradesh',
          farmerId: 'farmer_2',
          farmerName: 'Amit Singh',
          status: 'listed',
          photos: [],
          voiceNotes: '',
          createdAt: new Date().toISOString(),
          timeline: []
        }
      ];
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(initialBatches));
    }
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(mockUsers));
    }
    if (!localStorage.getItem(STORAGE_KEYS.BATCH_COUNTER)) {
      localStorage.setItem(STORAGE_KEYS.BATCH_COUNTER, '1008');
    }
  }

  static getAllBatches(): Batch[] {
    const batches = localStorage.getItem(STORAGE_KEYS.BATCHES);
    return batches ? JSON.parse(batches) : [];
  }

  static getBatchById(id: string): Batch | null {
    const batches = this.getAllBatches();
    return batches.find(batch => batch.id === id) || null;
  }

  static createBatch(batchData: Omit<Batch, 'id' | 'createdAt' | 'timeline' | 'status'>): Batch {
    const counter = parseInt(localStorage.getItem(STORAGE_KEYS.BATCH_COUNTER) || '1004');
    const newCounter = counter + 1;
    localStorage.setItem(STORAGE_KEYS.BATCH_COUNTER, newCounter.toString());

    const newBatch: Batch = {
      ...batchData,
      id: `b-${newCounter}`,
      status: 'listed',
      createdAt: new Date().toISOString(),
      timeline: [
        {
          id: `timeline_${Date.now()}`,
          batchId: `b-${newCounter}`,
          stakeholder: 'farmer',
          stakeholderName: batchData.farmerName,
          action: 'created',
          location: batchData.farmLocation,
          timestamp: new Date().toISOString(),
          verified: true,
          status: 'listed'
        }
      ]
    };

    const batches = this.getAllBatches();
    batches.push(newBatch);
    localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));

    return newBatch;
  }

  static updateBatchStatus(batchId: string, newStatus: BatchStatus, stakeholderName: string, location: string, action: string): void {
    const batches = this.getAllBatches();
    const batchIndex = batches.findIndex(batch => batch.id === batchId);

    if (batchIndex !== -1) {
      batches[batchIndex].status = newStatus;
      
      const timelineEvent: TimelineEvent = {
        id: `timeline_${Date.now()}`,
        batchId,
        stakeholder: (newStatus === 'in_transit_to_retailer' || newStatus === 'pending_approval' || newStatus === 'approved') ? 'distributor' : 'retailer',
        stakeholderName,
        action,
        location,
        timestamp: new Date().toISOString(),
        verified: true,
        status: newStatus
      };

      batches[batchIndex].timeline.push(timelineEvent);
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
    }
  }

  static approveBatch(batchId: string, qualityRating: number, comments: string): void {
    const batches = this.getAllBatches();
    const batchIndex = batches.findIndex(batch => batch.id === batchId);

    if (batchIndex !== -1) {
      batches[batchIndex].status = 'approved';
      batches[batchIndex].qualityRating = qualityRating;
      batches[batchIndex].comments = comments;
      batches[batchIndex].distributorId = 'distributor_1';

      const timelineEvent: TimelineEvent = {
        id: `timeline_${Date.now()}`,
        batchId,
        stakeholder: 'distributor',
        stakeholderName: 'Logistics X',
        action: 'approved',
        location: 'Depot D-3',
        timestamp: new Date().toISOString(),
        verified: true,
        status: 'approved'
      };

      batches[batchIndex].timeline.push(timelineEvent);
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
    }
  }

  static getBatchesByStatus(status: BatchStatus): Batch[] {
    return this.getAllBatches().filter(batch => batch.status === status);
  }

  static getBatchesByStatusAndUser(status: BatchStatus, userId: string): Batch[] {
    const batches = this.getAllBatches();
    return batches.filter(batch => batch.status === status && batch.distributorId === userId);
  }

  static getBatchesByFarmer(farmerId: string): Batch[] {
    return this.getAllBatches().filter(batch => batch.farmerId === farmerId);
  }

  static getMarketplaceBatches(): Batch[] {
    return this.getAllBatches().filter(batch => batch.status === 'listed');
  }

  static getUsers(): User[] {
    const users = localStorage.getItem(STORAGE_KEYS.USERS);
    return users ? JSON.parse(users) : [];
  }

  static generateQRUrl(batchId: string): string {
    return `${window.location.origin}/consumer?batch=${batchId}`;
  }

  static buyCrop(batchId: string, quantity: number, distributorId: string): boolean {
    const batches = this.getAllBatches();
    const originalBatchIndex = batches.findIndex(b => b.id === batchId);
    
    if (originalBatchIndex !== -1) {
      const originalBatch = batches[originalBatchIndex];
      if (originalBatch.quantity >= quantity) {
        // Decrease stock of the original batch
        originalBatch.quantity -= quantity;

        // Add timeline event to original batch
        originalBatch.timeline.push({
          id: `timeline_${Date.now()}`,
          batchId: batchId,
          stakeholder: 'distributor',
          stakeholderName: 'Logistics X',
          action: `purchased ${quantity}kg`,
          location: 'Marketplace',
          timestamp: new Date().toISOString(),
          verified: true,
          status: originalBatch.quantity > 0 ? 'listed' : 'sold'
        });

        // If the original batch is completely bought, update its status
        if (originalBatch.quantity <= 0) {
          originalBatch.status = 'sold';
        }

        // Create a new batch for the distributor's inventory
        const distributorBatch: Batch = {
          ...originalBatch,
          id:`b-${uuidv4()}`,
          originalBatchId: batchId,
          quantity: quantity,
          distributorId: distributorId,
          status: 'pending_approval',
          timeline: [
            {
              id: `timeline_${Date.now()}_new`,
              batchId: batchId,
              stakeholder: 'distributor',
              stakeholderName: 'Logistics X',
              action: `purchased ${quantity}kg from marketplace`,
              location: 'Marketplace',
              timestamp: new Date().toISOString(),
              verified: true,
              status: 'pending_approval'
            }
          ]
        };

        batches.push(distributorBatch);
        localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(batches));
        
        return true; // Success
      }
    }
    return false; // Failed
  }
}