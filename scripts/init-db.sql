-- Initialize Deck Clothing Store Database
-- This script runs when PostgreSQL container starts

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set timezone
SET timezone = 'UTC';

-- The tables come from the migrations in apps/backend/prisma/migrations
