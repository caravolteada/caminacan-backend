-- CaminaCan schema

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('client','walker')),
  bio TEXT,
  avatar_url TEXT,
  rating_avg NUMERIC(3,2),
  total_walks INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dogs (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT,
  weight_kg NUMERIC(5,2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS walks (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  walker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dog_id INTEGER NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('requested','accepted','in_progress','completed','cancelled')) DEFAULT 'requested',
  scheduled_at TIMESTAMP NOT NULL,
  duration_min INTEGER NOT NULL,
  price_usd NUMERIC(8,2) NOT NULL,
  location_start TEXT,
  location_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parks (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  lat NUMERIC NOT NULL,
  lng NUMERIC NOT NULL
);

-- Seed demo
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE email='walker@demo.com') THEN
    INSERT INTO users (name,email,password_hash,role,bio,avatar_url,rating_avg,total_walks)
    VALUES (
      'Paseador Demo','walker@demo.com',
      '$2a$10$wqgDSvMLeR4m6tWq9zvLju1d3C6Ew1XyKQ56uQ0tW9Jw2b7oJmwZu', -- demo1234
      'walker','Amo los perros y caminar','https://i.pravatar.cc/150?img=12',4.8,123
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users WHERE email='client@demo.com') THEN
    INSERT INTO users (name,email,password_hash,role,avatar_url)
    VALUES (
      'Cliente Demo','client@demo.com',
      '$2a$10$wqgDSvMLeR4m6tWq9zvLju1d3C6Ew1XyKQ56uQ0tW9Jw2b7oJmwZu', -- demo1234
      'client','https://i.pravatar.cc/150?img=5'
    );
  END IF;
END$$;

INSERT INTO parks (name,lat,lng) VALUES
  ('Parque La Carolina', -0.1866, -78.4820),
  ('Parque Metropolitano Guangüiltagua', -0.1528, -78.4705),
  ('Parque Bicentenario', -0.1270, -78.4878)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS feet_posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  text TEXT,
  image_url TEXT,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feet_likes (
  user_id INTEGER REFERENCES users(id),
  post_id INTEGER REFERENCES feet_posts(id),
  PRIMARY KEY (user_id, post_id)
);

-- Comentarios en Feet
CREATE TABLE IF NOT EXISTS feet_comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER REFERENCES feet_posts(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
