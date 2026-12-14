const express = require('express');
const {
  getAllSeries,
  getSeriesById,
  createSeries,
  updateSeries,
  deleteSeries,
} = require('../controllers/seriesController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getAllSeries);
router.get('/:id', getSeriesById);
router.post('/', protect, requireAdmin, createSeries);
router.patch('/:id', protect, requireAdmin, updateSeries);
router.delete('/:id', protect, requireAdmin, deleteSeries);

module.exports = router;
