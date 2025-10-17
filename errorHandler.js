const errorHandler = (err, req, res, next) => {
    console.error('Error occurred:', err);

    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            message: 'Transaction ID already exists'
        });
    }

    if (err.code === 'ER_NO_REFERENCED_ROW' || err.code === 'ER_ROW_IS_REFERENCED') {
        return res.status(400).json({
            success: false,
            message: 'Referenced resource not found'
        });
    }

    if (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_PARSE_ERROR') {
        return res.status(500).json({
            success: false,
            message: 'Database error occurred'
        });
    }

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
};

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { errorHandler, asyncHandler };