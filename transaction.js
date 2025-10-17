const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { validateTransaction, validateUpdateTransaction } = require('../middleware/validation');

router.post('/', validateTransaction, transactionController.createTransaction);
router.get('/', transactionController.getAllTransactions);
router.get('/summary', transactionController.getTransactionSummary);
router.get('/search', transactionController.searchTransactions);
router.get('/:id', transactionController.getTransactionById);
router.put('/:id', validateUpdateTransaction, transactionController.updateTransaction);
router.delete('/:id', transactionController.deleteTransaction);

module.exports = router;