// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract nAgriTrace {
    struct Product {
        uint256 productId;
        string productType;
        string variety;
        uint256 quantity;
        uint256 harvestDate;
        string farmLocation;
        uint256 pricePerUnit;
        string ipfsHash;
        address currentOwner;
        bool exists;
    }

    uint256 public productCount;
    mapping(uint256 => Product) public products;

    event ProductCreated(uint256 productId, string productType, string variety, uint256 quantity, uint256 pricePerUnit, address owner);
    event ProductTransferred(uint256 productId, uint256 quantity, address from, address to, uint256 totalPrice);
    event ProductUpdated(uint256 productId, uint256 newQuantity);

    constructor() {
        productCount = 0;
    }

    function createProduct(
        string memory _productType,
        string memory _variety,
        uint256 _quantity,
        uint256 _harvestDate,
        string memory _farmLocation,
        uint256 _pricePerUnit,
        string memory _ipfsHash
    ) public {
        require(bytes(_productType).length > 0, "Product type cannot be empty");
        require(_quantity > 0, "Quantity must be greater than zero");
        require(_pricePerUnit > 0, "Price per unit must be greater than zero");
        
        productCount++;
        uint256 newProductId = productCount;
        
        products[newProductId] = Product({
            productId: newProductId,
            productType: _productType,
            variety: _variety,
            quantity: _quantity,
            harvestDate: _harvestDate,
            farmLocation: _farmLocation,
            pricePerUnit: _pricePerUnit,
            ipfsHash: _ipfsHash,
            currentOwner: msg.sender,
            exists: true
        });

        emit ProductCreated(newProductId, _productType, _variety, _quantity, _pricePerUnit, msg.sender);
    }

    function buyProduct(uint256 _productId, uint256 _quantity) public payable {
        require(_productId > 0 && _productId <= productCount, "Product does not exist");
        require(products[_productId].exists, "Product does not exist");
        
        Product storage product = products[_productId];
        require(product.currentOwner != msg.sender, "Cannot buy your own product");
        require(_quantity > 0 && _quantity <= product.quantity, "Invalid quantity");

        uint256 totalPrice = product.pricePerUnit * _quantity;
        require(msg.value >= totalPrice, "Insufficient payment");

        address seller = product.currentOwner;
        
        // Update state first (Checks-Effects-Interactions pattern)
        if (_quantity == product.quantity) {
            // Transfer entire product to buyer
            product.currentOwner = msg.sender;
            emit ProductTransferred(_productId, _quantity, seller, msg.sender, totalPrice);
        } else {
            // Partial purchase
            product.quantity -= _quantity;
            emit ProductUpdated(_productId, product.quantity);
            
            // Create new product entry for buyer
            productCount++;
            uint256 newProductId = productCount;
            
            products[newProductId] = Product({
                productId: newProductId,
                productType: product.productType,
                variety: product.variety,
                quantity: _quantity,
                harvestDate: product.harvestDate,
                farmLocation: product.farmLocation,
                pricePerUnit: product.pricePerUnit,
                ipfsHash: product.ipfsHash,
                currentOwner: msg.sender,
                exists: true
            });

            emit ProductTransferred(_productId, _quantity, seller, msg.sender, totalPrice);
        }

        // Calculate refund for overpayment
        uint256 refund = msg.value - totalPrice;

        // Transfer payment to seller
        (bool successSeller, ) = payable(seller).call{value: totalPrice}("");
        require(successSeller, "Payment to seller failed");

        // Refund excess payment to buyer if any
        if (refund > 0) {
            (bool successRefund, ) = payable(msg.sender).call{value: refund}("");
            require(successRefund, "Refund to buyer failed");
        }
    }
    
    // Helper function to check if product exists
    function productExists(uint256 _productId) public view returns (bool) {
        return _productId > 0 && _productId <= productCount && products[_productId].exists;
    }
}