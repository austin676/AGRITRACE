import { ethers } from 'ethers';
import { ThirdwebSDK } from '@thirdweb-dev/sdk';
import { Batch } from '../types';

// Add this to fix the window.ethereum type error
declare global {
  interface Window {
    ethereum?: any;
  }
}

// Contract address
const CONTRACT_ADDRESS = "0x6176e5a4213e235fc3a0652bd4438f474bd89453";

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

export class BlockchainService {
  private static sdk: ThirdwebSDK | null = null;
  private static contract: any = null;
  private static signer: ethers.Signer | null = null;

  static async initialize(): Promise<boolean> {
    try {
      // Check if we're in a browser and MetaMask is available
      if (!isBrowser) {
        console.error("Not in a browser environment");
        return false;
      }

      if (typeof window.ethereum !== 'undefined') {
        // Create provider from window.ethereum
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const signer = provider.getSigner();
        
        // Initialize Thirdweb SDK with signer and proper chain configuration
        this.sdk = await ThirdwebSDK.fromSigner(
          signer,
          "polygon-amoy",
          {
            clientId: "b0c526213ef0c5e56bd92f31180ee97d",
          }
        );

        // Get the contract
        this.contract = await this.sdk.getContract(CONTRACT_ADDRESS);
        
        // Store the signer
        this.signer = signer;
        
        return true;
      } else {
        console.error("MetaMask not installed");
        if (isBrowser) {
          window.open('https://metamask.io/download.html', '_blank');
        }
        return false;
      }
    } catch (error) {
      console.error("Failed to initialize blockchain service:", error);
      return false;
    }
  }

  static async isConnected(): Promise<boolean> {
    return this.signer !== null;
  }

  static async getCurrentAddress(): Promise<string> {
    if (!this.signer) throw new Error("Not connected to blockchain");
    return await this.signer.getAddress();
  }

 static async recordBatchOnChain(batch: Batch): Promise<{ txHash: string; productId: number }> {
  if (!this.contract || !this.sdk) {
    throw new Error("Contract or SDK not initialized");
  }

  try {
    // Convert harvestDate to Unix timestamp
    const harvestTimestamp = Math.floor(new Date(batch.harvestDate).getTime() / 1000);

    const tx = await this.contract.call("createProduct", [
      batch.product,
      batch.variety,
      batch.quantity,
      harvestTimestamp,
      batch.farmLocation,
      ethers.utils.parseUnits(batch.price.toString(), 18),
      "ipfs-placeholder"
    ]);

    const receipt = await tx.wait();
    
    if (receipt && receipt.transactionHash) {
      // Get the new product ID from the contract
      const productCount = await this.contract.call("productCount");
      const productId = parseInt(productCount.toString(), 10);
      
      return { txHash: receipt.transactionHash, productId };
    }
    
    throw new Error("No transaction hash received");

  } catch (error) {
    console.error("Failed to create product on blockchain:", error);
    throw error;
  }
}

  static async getProductFromChain(productId: number): Promise<any> {
    if (!this.contract || !this.sdk) {
      throw new Error("Contract or SDK not initialized");
    }

    try {
      // Call your contract's view function
      const productData = await this.contract.call("products", [productId]);
      return productData;
    } catch (error) {
      console.error("Failed to get product from blockchain:", error);
      throw error;
    }
  }

  static async connectWallet(): Promise<void> {
    if (!isBrowser) {
      throw new Error("Not in a browser environment");
    }

    if (typeof window.ethereum !== 'undefined') {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      await this.initialize();
    } else {
      throw new Error("MetaMask not installed");
    }
  }

  // Helper method to check if MetaMask is available
  static isMetaMaskAvailable(): boolean {
    return isBrowser && typeof window.ethereum !== 'undefined';
  }

  // SINGLE buyProduct function (removed the duplicate)
  static async buyProduct(productId: number, quantity: number, totalPrice: string): Promise<boolean> {
    if (!this.contract) {
      await this.initialize();
    }

    try {
      console.log("Buying product on blockchain:", {
        productId,
        quantity,
        totalPrice
      });

      // Convert price to wei (MATIC has 18 decimals)
      const priceInWei = ethers.utils.parseUnits(totalPrice, 18);

      const tx = await this.contract.call(
        "buyProduct", 
        [productId, quantity],
        {
          value: priceInWei // Send payment with the transaction
        }
      );

      const receipt = await tx.wait();
      console.log("Purchase transaction confirmed:", receipt.transactionHash);
      
      return true;

    } catch (error: any) {
      console.error("Failed to buy product on blockchain:", error);
      
      if (error.code === 4001) {
        throw new Error("Transaction cancelled by user");
      } else if (error.reason?.includes("insufficient funds")) {
        throw new Error("Insufficient MATIC for purchase");
      } else if (error.reason?.includes("Product does not exist")) {
        throw new Error("Product no longer available");
      }
      
      throw error;
    }
  }

  static async productExists(productId: number): Promise<boolean> {
    if (!this.contract) {
      await this.initialize();
    }

    try {
      return await this.contract.call("productExists", [productId]);
    } catch (error) {
      console.error("Failed to check product existence:", error);
      return false;
    }
  }

  static async getNetwork(): Promise<ethers.providers.Network | null> {
    if (!this.signer) return null;
    const provider = this.signer.provider as ethers.providers.Provider;
    return await provider.getNetwork();
  }

  static async switchToAmoyNetwork(): Promise<void> {
    if (!isBrowser || !window.ethereum) {
      throw new Error("MetaMask not available");
    }

    const chainId = '0x' + (80002).toString(16); // Convert to hex

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId }],
      });
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId,
                chainName: 'Polygon Amoy Testnet',
                nativeCurrency: {
                  name: 'MATIC',
                  symbol: 'MATIC',
                  decimals: 18,
                },
                rpcUrls: ['https://rpc-amoy.polygon.technology/'],
                blockExplorerUrls: ['https://www.oklink.com/amoy'],
              },
            ],
          });
        } catch (addError) {
          throw new Error('Failed to add Polygon Amoy network to MetaMask');
        }
      } else {
        throw switchError;
      }
    }
  }

  static async getBalance(): Promise<string> {
    if (!this.signer) throw new Error("Not connected to blockchain");
    const balance = await this.signer.getBalance();
    return ethers.utils.formatEther(balance);
  }

  static disconnect(): void {
    this.sdk = null;
    this.contract = null;
    this.signer = null;
  }
}