const express = require('express');
const {
  getMySeries,
  setFavorite,
  setFinished,
  markEpisodeWatched,
  unmarkEpisodeWatched,
} = require('../controllers/seriesController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getMySeries);
router.put('/:seriesId/favorite', setFavorite);
router.put('/:seriesId/finished', setFinished);
router.put('/:seriesId/episodes/:episodeNumber', markEpisodeWatched);
router.delete('/:seriesId/episodes/:episodeNumber', unmarkEpisodeWatched);

module.exports = router;
