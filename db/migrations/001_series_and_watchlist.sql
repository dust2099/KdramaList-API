ALTER TABLE users
ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_role_check'
      AND conrelid = 'users'::regclass
  ) THEN
    ALTER TABLE users
    ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS series (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  synopsis TEXT,
  release_year INTEGER CHECK (release_year IS NULL OR release_year BETWEEN 1800 AND 3000),
  total_episodes INTEGER CHECK (total_episodes IS NULL OR total_episodes > 0),
  poster_url TEXT,
  poster_position_x SMALLINT NOT NULL DEFAULT 50 CHECK (poster_position_x BETWEEN 0 AND 100),
  poster_position_y SMALLINT NOT NULL DEFAULT 50 CHECK (poster_position_y BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS series_title_idx ON series (title);

ALTER TABLE series
ADD COLUMN IF NOT EXISTS poster_position_x SMALLINT NOT NULL DEFAULT 50
CHECK (poster_position_x BETWEEN 0 AND 100);

ALTER TABLE series
ADD COLUMN IF NOT EXISTS poster_position_y SMALLINT NOT NULL DEFAULT 50
CHECK (poster_position_y BETWEEN 0 AND 100);

CREATE TABLE IF NOT EXISTS user_series (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, series_id)
);

ALTER TABLE user_series
ADD COLUMN IF NOT EXISTS is_finished BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS user_series_episodes (
  user_id INTEGER NOT NULL,
  series_id INTEGER NOT NULL,
  episode_number INTEGER NOT NULL CHECK (episode_number > 0),
  marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, series_id, episode_number),
  FOREIGN KEY (user_id, series_id)
    REFERENCES user_series(user_id, series_id)
    ON DELETE CASCADE
);
