
const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: 'Access denied. No token provided.'
            });
        }

        const tokenParts = authHeader.split(' ');

        if (
            tokenParts.length !== 2 ||
            tokenParts[0] !== 'Bearer' ||
            !tokenParts[1]
        ) {
            return res.status(401).json({
                message: 'Invalid authorization format'
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: 'Authentication configuration error'
            });
        }

        const decoded = jwt.verify(
            tokenParts[1],
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
}

function verifyEditor(req, res, next) {
    if (!req.user || req.user.role !== 'EDITOR') {
        return res.status(403).json({
            message: 'Access denied. Editors only.'
        });
    }

    next();
}

module.exports = { verifyToken, verifyEditor };
