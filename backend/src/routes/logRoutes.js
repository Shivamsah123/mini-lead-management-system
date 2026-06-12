const express = require('express');
const router = express.Router();
const logController = require('../controllers/logController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Log viewing requires authentication and Admin/Manager roles
router.get('/', authMiddleware, roleMiddleware(['Admin', 'Manager']), logController.listLogs);

module.exports = router;
