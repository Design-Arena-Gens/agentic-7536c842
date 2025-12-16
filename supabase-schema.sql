-- Create articles table
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url TEXT NOT NULL UNIQUE,
  headline TEXT NOT NULL,
  full_text TEXT NOT NULL,
  source_name TEXT NOT NULL,
  published_date TIMESTAMP WITH TIME ZONE NOT NULL,
  fact_check_status TEXT NOT NULL DEFAULT 'pending' CHECK (fact_check_status IN ('pending', 'verified', 'flagged', 'rejected')),
  fact_check_notes TEXT,
  processed_story TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on source_url for fast duplicate checking
CREATE INDEX IF NOT EXISTS idx_articles_source_url ON articles(source_url);

-- Create index on fact_check_status for filtering
CREATE INDEX IF NOT EXISTS idx_articles_fact_check_status ON articles(fact_check_status);

-- Create index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at DESC);

-- Create index on headline for similarity searches
CREATE INDEX IF NOT EXISTS idx_articles_headline ON articles(headline);

-- Enable Row Level Security (optional, recommended for production)
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows all operations (adjust for production)
CREATE POLICY "Allow all operations on articles"
  ON articles
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically update updated_at
CREATE TRIGGER update_articles_updated_at
  BEFORE UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
