from fastapi import FastAPI

app = FastAPI(title="Farm Water Log API")


@app.get("/health")
def health():
    return {"status": "ok"}