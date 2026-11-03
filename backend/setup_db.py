import sys
sys.path.insert(0, '.')
from app.database import create_database, engine, Base
from app import models  # Import all models

def setup():
    print("Creating database...")
    create_database()
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    print("Database setup complete!")

if __name__ == "__main__":
    setup()
