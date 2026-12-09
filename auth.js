const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: 'Access denied. No token provided.'
            });
        }

        const token = authHeader.split(' ')[1];

        const decoded = jwt.verify(token, 'MY_SECRET_KEY');

        req.user = decoded;

        next();

    } catch (error) {
        res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
}
function verifyEditor(req, res, next) {
    if (req.user.role !== 'EDITOR') {
        return res.status(403).json({
            message: 'Access denied. Editors only.'
        });
    }

    next();
}

module.exports = { verifyToken, verifyEditor };
