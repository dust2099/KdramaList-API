const pool = require('../config/db');

const seriesColumns = `
  id,
  title,
  synopsis,
  release_year AS "releaseYear",
  total_episodes AS "totalEpisodes",
  poster_url AS "posterUrl",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

const validId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

const validateSeriesFields = (body, isCreate) => {
  const fields = {};
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { fields, errors: ['Request body must be an object'] };
  }

  if (isCreate || Object.prototype.hasOwnProperty.call(body, 'title')) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('Title is required');
    } else {
      fields.title = body.title.trim();
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'synopsis')) {
    if (body.synopsis !== null && typeof body.synopsis !== 'string') {
      errors.push('Synopsis must be a string or null');
    } else {
      fields.synopsis = body.synopsis;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'releaseYear')) {
    const year = body.releaseYear;
    if (year !== null && (!Number.isInteger(year) || year < 1800 || year > 3000)) {
      errors.push('Release year must be an integer between 1800 and 3000, or null');
    } else {
      fields.release_year = year;
    }
  } else if (isCreate) {
    fields.release_year = null;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'totalEpisodes')) {
    const count = body.totalEpisodes;
    if (count !== null && (!Number.isInteger(count) || count < 1)) {
      errors.push('Total episodes must be a positive integer or null');
    } else {
      fields.total_episodes = count;
    }
  } else if (isCreate) {
    fields.total_episodes = null;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'posterUrl')) {
    if (body.posterUrl !== null && typeof body.posterUrl !== 'string') {
      errors.push('Poster URL must be a string or null');
    } else {
      fields.poster_url = body.posterUrl;
    }
  } else if (isCreate) {
    fields.poster_url = null;
  }

  return { fields, errors };
};

const getAllSeries = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${seriesColumns} FROM series ORDER BY release_year DESC NULLS LAST, title ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getSeriesById = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }

  try {
    const result = await pool.query(
      `SELECT ${seriesColumns} FROM series WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Series not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const createSeries = async (req, res) => {
  const { fields, errors } = validateSeriesFields(req.body, true);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(', ') });
  }

  try {
    const result = await pool.query(
      `INSERT INTO series (title, synopsis, release_year, total_episodes, poster_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${seriesColumns}`,
      [
        fields.title,
        fields.synopsis ?? null,
        fields.release_year,
        fields.total_episodes,
        fields.poster_url,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const updateSeries = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }

  const { fields, errors } = validateSeriesFields(req.body, false);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(', ') });
  }

  const entries = Object.entries(fields);
  if (entries.length === 0) {
    return res.status(400).json({ error: 'At least one series field is required' });
  }

  const setClause = entries.map(([column], index) => `${column} = $${index + 1}`).join(', ');
  const values = entries.map(([, value]) => value);

  try {
    const result = await pool.query(
      `UPDATE series
       SET ${setClause}, updated_at = NOW()
       WHERE id = $${values.length + 1}
       RETURNING ${seriesColumns}`,
      [...values, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Series not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteSeries = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }

  try {
    const result = await pool.query(
      'DELETE FROM series WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Series not found' });
    }
    res.json({ message: 'Series deleted successfully', id: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getMySeries = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         s.id,
         s.title,
         s.synopsis,
         s.release_year AS "releaseYear",
         s.total_episodes AS "totalEpisodes",
         s.poster_url AS "posterUrl",
         us.is_favorite AS "isFavorite",
         ARRAY(
           SELECT episode_number
           FROM user_series_episodes
           WHERE user_id = us.user_id AND series_id = us.series_id
           ORDER BY episode_number
         ) AS "watchedEpisodes"
       FROM user_series us
       JOIN series s ON s.id = us.series_id
       WHERE us.user_id = $1
         AND (
           us.is_favorite = TRUE
           OR EXISTS (
             SELECT 1 FROM user_series_episodes ue
             WHERE ue.user_id = us.user_id AND ue.series_id = us.series_id
           )
         )
       ORDER BY s.title ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const setFavorite = async (req, res) => {
  if (!validId(req.params.seriesId)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }
  if (typeof req.body.isFavorite !== 'boolean') {
    return res.status(400).json({ error: 'isFavorite must be a boolean' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO user_series (user_id, series_id, is_favorite)
       SELECT $1, id, $3 FROM series WHERE id = $2
       ON CONFLICT (user_id, series_id)
       DO UPDATE SET is_favorite = EXCLUDED.is_favorite
       RETURNING series_id AS "seriesId", is_favorite AS "isFavorite"`,
      [req.user.id, req.params.seriesId, req.body.isFavorite]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Series not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const markEpisodeWatched = async (req, res) => {
  if (!validId(req.params.seriesId)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }
  const episodeNumber = Number(req.params.episodeNumber);
  if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
    return res.status(400).json({ error: 'Episode number must be a positive integer' });
  }

  try {
    const seriesResult = await pool.query(
      'SELECT total_episodes FROM series WHERE id = $1',
      [req.params.seriesId]
    );
    if (seriesResult.rows.length === 0) {
      return res.status(404).json({ error: 'Series not found' });
    }
    const totalEpisodes = seriesResult.rows[0].total_episodes;
    if (totalEpisodes !== null && episodeNumber > totalEpisodes) {
      return res.status(400).json({ error: 'Episode number exceeds the series episode count' });
    }

    await pool.query(
      `INSERT INTO user_series (user_id, series_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, series_id) DO NOTHING`,
      [req.user.id, req.params.seriesId]
    );
    await pool.query(
      `INSERT INTO user_series_episodes (user_id, series_id, episode_number)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, series_id, episode_number) DO NOTHING`,
      [req.user.id, req.params.seriesId, episodeNumber]
    );
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const unmarkEpisodeWatched = async (req, res) => {
  if (!validId(req.params.seriesId)) {
    return res.status(400).json({ error: 'Invalid series id' });
  }
  const episodeNumber = Number(req.params.episodeNumber);
  if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
    return res.status(400).json({ error: 'Episode number must be a positive integer' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM user_series_episodes
       WHERE user_id = $1 AND series_id = $2 AND episode_number = $3
       RETURNING episode_number`,
      [req.user.id, req.params.seriesId, episodeNumber]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Watched episode not found' });
    }
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  getAllSeries,
  getSeriesById,
  createSeries,
  updateSeries,
  deleteSeries,
  getMySeries,
  setFavorite,
  markEpisodeWatched,
  unmarkEpisodeWatched,
};
