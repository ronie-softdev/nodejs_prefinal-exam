const Joi = require('joi');

const transactionSchema = Joi.object({
    transaction_id: Joi.string().alphanum().min(3).max(50).required(),
    amount: Joi.number().positive().precision(2).required(),
    currency: Joi.string().length(3).default('USD'),
    type: Joi.string().valid('income', 'expense', 'transfer').required(),
    category: Joi.string().max(100).required(),
    description: Joi.string().max(500).allow(''),
    status: Joi.string().valid('pending', 'completed', 'failed', 'cancelled').default('pending'),
    created_by: Joi.string().max(100).required()
});

const updateTransactionSchema = Joi.object({
    amount: Joi.number().positive().precision(2).optional(),
    currency: Joi.string().length(3).optional(),
    type: Joi.string().valid('income', 'expense', 'transfer').optional(),
    category: Joi.string().max(100).optional(),
    description: Joi.string().max(500).allow('').optional(),
    status: Joi.string().valid('pending', 'completed', 'failed', 'cancelled').optional()
});

const validateTransaction = (req, res, next) => {
    const { error } = transactionSchema.validate(req.body);
    if (error) {
        return res.status(400).json({
            success: false,
            message: 'Validation error',
            error: error.details[0].message
        });
    }
    next();
};

const validateUpdateTransaction = (req, res, next) => {
    const { error } = updateTransactionSchema.validate(req.body);
    if (error) {
        return res.status(400).json({
            success: false,
            message: 'Validation error',
            error: error.details[0].message
        });
    }
    next();
};

module.exports = {
    validateTransaction,
    validateUpdateTransaction
};