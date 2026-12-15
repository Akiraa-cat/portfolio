CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT,
  image_1 TEXT NOT NULL,
  image_2 TEXT,
  image_3 TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS films (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT,
  landscape_image TEXT NOT NULL,
  portrait_image TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS galleries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  height INTEGER NOT NULL DEFAULT 300 CHECK (height BETWEEN 180 AND 600),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'galleries' AND column_name = 'category'
  ) THEN
    ALTER TABLE galleries ADD COLUMN IF NOT EXISTS category_id UUID;

    INSERT INTO gallery_categories (name, slug, sort_order)
    SELECT INITCAP(category), category, ROW_NUMBER() OVER (ORDER BY category)
    FROM (SELECT DISTINCT category FROM galleries) categories
    ON CONFLICT (slug) DO NOTHING;

    UPDATE galleries g
    SET category_id = c.id
    FROM gallery_categories c
    WHERE g.category_id IS NULL AND c.slug = g.category;

    ALTER TABLE galleries DROP COLUMN category;
  END IF;
END $$;

ALTER TABLE galleries
  ALTER COLUMN category_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'galleries_category_id_fkey'
  ) THEN
    ALTER TABLE galleries
      ADD CONSTRAINT galleries_category_id_fkey
      FOREIGN KEY (category_id)
      REFERENCES gallery_categories(id)
      ON DELETE RESTRICT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS projects_sort_idx ON projects (sort_order, created_at);
CREATE INDEX IF NOT EXISTS films_sort_idx ON films (sort_order, created_at);
CREATE INDEX IF NOT EXISTS certificates_sort_idx ON certificates (sort_order, created_at);
CREATE INDEX IF NOT EXISTS gallery_categories_sort_idx ON gallery_categories (sort_order, created_at);
CREATE INDEX IF NOT EXISTS galleries_category_sort_idx ON galleries (category_id, sort_order, created_at);
