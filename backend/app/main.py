from fastapi import FastAPI

from . import models  # noqa: F401  (importing registers the tables on Base)
from .database import Base, engine

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Farm Water Log API")


@app.get("/health")
def health():
    return {"status": "ok"}