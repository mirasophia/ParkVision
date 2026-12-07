
import os
from pathlib import Path

from dotenv import dotenv_values, load_dotenv
from sqlalchemy import URL, create_engine, make_url

# Load environment variables
load_dotenv()

# Optional local Neon configuration
neon_env = Path(__file__).resolve().parents[2] / ".env.local"

connection_string = (
    os.getenv("DATABASE_URL")
    or dotenv_values(neon_env).get("DATABASE_URL")
)

if connection_string:
    # Cloud PostgreSQL (Neon / Render)
    database_url = make_url(connection_string).set(
        drivername="postgresql+psycopg"
    )

else:
    # Local PostgreSQL
    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "parkvision_db"),
    )

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_recycle=300,
)