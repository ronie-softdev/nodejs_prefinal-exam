const Transaction = require('../models/Transaction');
const { asyncHandler } = require('../middleware/errorHandler');

const generateTransactionId = () => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `TXN-${timestamp}-${random}`.toUpperCase();
};

const transactionController = {
    createTransaction: asyncHandler(async (req, res) => {
        const transactionData = {
            ...req.body,
            transaction_id: req.body.transaction_id || generateTransactionId()
        };

        const transactionId = await Transaction.create(transactionData);
        const newTransaction = await Transaction.findById(transactionId);

        res.status(201).json({
            success: true,
            message: 'Transaction created successfully',
            data: newTransaction
        });
    }),

    getAllTransactions: asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, type, category, status, startDate, endDate } = req.query;
        
        const filters = {};
        if (type) filters.type = type;
        if (category) filters.category = category;
        if (status) filters.status = status;
        if (startDate) filters.startDate = startDate;
        if (endDate) filters.endDate = endDate;

        const result = await Transaction.findAll(filters, page, limit);

        res.json({
            success: true,
            data: result.transactions,
            pagination: result.pagination
        });
    }),

    getTransactionById: asyncHandler(async (req, res) => {
        const transaction = await Transaction.findById(req.params.id);
        
        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        res.json({
            success: true,
            data: transaction
        });
    }),

    updateTransaction: asyncHandler(async (req, res) => {
        const transactionId = req.params.id;
        const updateData = req.body;

        const existingTransaction = await Transaction.findById(transactionId);
        if (!existingTransaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        const updated = await Transaction.update(transactionId, updateData);
        
        if (updated) {
            const updatedTransaction = await Transaction.findById(transactionId);
            res.json({
                success: true,
                message: 'Transaction updated successfully',
                data: updatedTransaction
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to update transaction'
            });
        }
    }),

    deleteTransaction: asyncHandler(async (req, res) => {
        const transactionId = req.params.id;

        const existingTransaction = await Transaction.findById(transactionId);
        if (!existingTransaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        const deleted = await Transaction.delete(transactionId);
        
        if (deleted) {
            res.json({
                success: true,
                message: 'Transaction deleted successfully'
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to delete transaction'
            });
        }
    }),

    getTransactionSummary: asyncHandler(async (req, res) => {
        const summary = await Transaction.getSummary();
        
        res.json({
            success: true,
            data: summary
        });
    }),

    searchTransactions: asyncHandler(async (req, res) => {
        const { q, field = 'description' } = req.query;
        
        if (!q) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const allowedFields = ['description', 'category', 'transaction_id'];
        if (!allowedFields.includes(field)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid search field'
            });
        }

        const query = `SELECT * FROM transactions WHERE ${field} LIKE ? ORDER BY created_at DESC`;
        const [rows] = await require('../config/database').pool.execute(query, [`%${q}%`]);

        res.json({
            success: true,
            data: rows
        });
    })
};

module.exports = transactionController;