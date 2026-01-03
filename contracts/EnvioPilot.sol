// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title EnvioPilot
 * @notice DCA Automation with ERC-7715 Advanced Permissions
 * @dev Enables users to create recurring buy orders (DCA) that can be executed by authorized parties
 */
contract EnvioPilot {
    // ============ Existing Events ============
    event PermissionGranted(address indexed user, string permission, uint256 amount, uint256 timestamp);
    event TradeExecuted(address indexed user, uint256 fromAmount, uint256 toAmount, uint256 timestamp);

    // ============ DCA Events ============
    event DCAOrderCreated(
        uint256 indexed orderId,
        address indexed user,
        string tokenPair,
        uint256 amountPerExecution,
        uint256 intervalSeconds,
        uint256 totalExecutions,
        uint256 timestamp
    );
    
    event DCAOrderExecuted(
        uint256 indexed orderId,
        address indexed user,
        uint256 executionNumber,
        uint256 amountIn,
        uint256 amountOut,
        uint256 timestamp
    );
    
    event DCAOrderCancelled(
        uint256 indexed orderId,
        address indexed user,
        uint256 timestamp
    );

    // ============ DCA Structs ============
    struct DCAOrder {
        address user;
        string tokenPair;           // e.g., "ETH/USDC"
        uint256 amountPerExecution; // Amount to swap each execution
        uint256 intervalSeconds;    // Time between executions (e.g., 86400 for daily)
        uint256 totalExecutions;    // Total number of executions planned
        uint256 executionsCompleted;
        uint256 lastExecutionTime;
        uint256 createdAt;
        bool active;
    }

    // ============ State Variables ============
    uint256 public nextOrderId = 1;
    mapping(uint256 => DCAOrder) public dcaOrders;
    mapping(address => uint256[]) public userOrders;

    // ============ Existing Functions ============
    function grantPermission(string memory perm, uint256 amount) public {
        emit PermissionGranted(msg.sender, perm, amount, block.timestamp);
    }

    function executeTrade(uint256 fromAmount, uint256 toAmount) public {
        emit TradeExecuted(msg.sender, fromAmount, toAmount, block.timestamp);
    }

    // ============ DCA Functions ============
    
    /**
     * @notice Create a new DCA order
     * @param tokenPair The token pair for the DCA (e.g., "ETH/USDC")
     * @param amountPerExecution Amount to swap in each execution
     * @param intervalSeconds Time between executions in seconds
     * @param totalExecutions Total number of executions
     * @return orderId The ID of the created order
     */
    function createDCAOrder(
        string memory tokenPair,
        uint256 amountPerExecution,
        uint256 intervalSeconds,
        uint256 totalExecutions
    ) external returns (uint256 orderId) {
        require(amountPerExecution > 0, "Amount must be > 0");
        require(intervalSeconds >= 60, "Interval must be >= 60 seconds");
        require(totalExecutions > 0, "Must have at least 1 execution");

        orderId = nextOrderId++;
        
        dcaOrders[orderId] = DCAOrder({
            user: msg.sender,
            tokenPair: tokenPair,
            amountPerExecution: amountPerExecution,
            intervalSeconds: intervalSeconds,
            totalExecutions: totalExecutions,
            executionsCompleted: 0,
            lastExecutionTime: 0,
            createdAt: block.timestamp,
            active: true
        });

        userOrders[msg.sender].push(orderId);

        emit DCAOrderCreated(
            orderId,
            msg.sender,
            tokenPair,
            amountPerExecution,
            intervalSeconds,
            totalExecutions,
            block.timestamp
        );

        return orderId;
    }

    /**
     * @notice Execute a DCA order (simulated swap)
     * @param orderId The ID of the order to execute
     * @dev In production, this would integrate with a DEX
     */
    function executeDCAOrder(uint256 orderId) external {
        DCAOrder storage order = dcaOrders[orderId];
        
        require(order.active, "Order is not active");
        require(order.executionsCompleted < order.totalExecutions, "Order fully executed");
        
        // Check if enough time has passed since last execution
        if (order.lastExecutionTime > 0) {
            require(
                block.timestamp >= order.lastExecutionTime + order.intervalSeconds,
                "Too early to execute"
            );
        }

        order.executionsCompleted++;
        order.lastExecutionTime = block.timestamp;

        // Simulated output amount (in production, this would come from DEX)
        uint256 simulatedOutput = (order.amountPerExecution * 95) / 100; // 5% slippage simulation

        // Auto-deactivate if all executions completed
        if (order.executionsCompleted >= order.totalExecutions) {
            order.active = false;
        }

        emit DCAOrderExecuted(
            orderId,
            order.user,
            order.executionsCompleted,
            order.amountPerExecution,
            simulatedOutput,
            block.timestamp
        );
    }

    /**
     * @notice Cancel a DCA order
     * @param orderId The ID of the order to cancel
     */
    function cancelDCAOrder(uint256 orderId) external {
        DCAOrder storage order = dcaOrders[orderId];
        
        require(order.user == msg.sender, "Not order owner");
        require(order.active, "Order already inactive");

        order.active = false;

        emit DCAOrderCancelled(orderId, msg.sender, block.timestamp);
    }

    // ============ View Functions ============

    /**
     * @notice Get the number of orders for a user
     */
    function getUserOrderCount(address user) external view returns (uint256) {
        return userOrders[user].length;
    }

    /**
     * @notice Get all order IDs for a user
     */
    function getUserOrders(address user) external view returns (uint256[] memory) {
        return userOrders[user];
    }

    /**
     * @notice Check if an order is ready to execute
     */
    function isOrderReady(uint256 orderId) external view returns (bool) {
        DCAOrder storage order = dcaOrders[orderId];
        
        if (!order.active) return false;
        if (order.executionsCompleted >= order.totalExecutions) return false;
        
        if (order.lastExecutionTime == 0) return true; // Never executed, ready
        
        return block.timestamp >= order.lastExecutionTime + order.intervalSeconds;
    }

    /**
     * @notice Get order details
     */
    function getOrder(uint256 orderId) external view returns (
        address user,
        string memory tokenPair,
        uint256 amountPerExecution,
        uint256 intervalSeconds,
        uint256 totalExecutions,
        uint256 executionsCompleted,
        uint256 lastExecutionTime,
        bool active
    ) {
        DCAOrder storage order = dcaOrders[orderId];
        return (
            order.user,
            order.tokenPair,
            order.amountPerExecution,
            order.intervalSeconds,
            order.totalExecutions,
            order.executionsCompleted,
            order.lastExecutionTime,
            order.active
        );
    }
}
