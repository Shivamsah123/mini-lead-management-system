const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// All leads endpoints require user authentication
router.use(authMiddleware);

// CRUD
router.post('/', roleMiddleware(['Admin', 'Manager']), leadController.createLead);
router.get('/', leadController.listLeads);
router.get('/:id', leadController.getLeadById);
router.put('/:id', leadController.updateLead);
router.delete('/:id', roleMiddleware(['Admin', 'Manager']), leadController.deleteLead);

module.exports = router;
