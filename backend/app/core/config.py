from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/predictivebug"
    SECRET_KEY: str = "predictivebug-super-secret-key-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    GITHUB_TOKEN: Optional[str] = None
    
    # Parsed DB components
    DB_HOST: str = "localhost"
    DB_USER: str = "root"
    DB_PASSWORD: str = "password"
    DB_PORT: int = 3306
    DB_NAME: str = "predictivebug"
    
    class Config:
        env_file = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
        extra = "ignore"
    
    def model_post_init(self, __context):
        # Parse DB components from DATABASE_URL if needed
        url = self.DATABASE_URL
        if "mysql+pymysql://" in url:
            rest = url.replace("mysql+pymysql://", "")
            if "@" in rest:
                credentials, hostdb = rest.split("@", 1)
                if ":" in credentials:
                    user, password = credentials.split(":", 1)
                    object.__setattr__(self, 'DB_USER', user)
                    object.__setattr__(self, 'DB_PASSWORD', password)
                if "/" in hostdb:
                    hostport, dbname = hostdb.rsplit("/", 1)
                    if ":" in hostport:
                        host, port = hostport.split(":", 1)
                        object.__setattr__(self, 'DB_HOST', host)
                        object.__setattr__(self, 'DB_PORT', int(port))
                    else:
                        object.__setattr__(self, 'DB_HOST', hostport)
                    object.__setattr__(self, 'DB_NAME', dbname.split("?")[0])

settings = Settings()
