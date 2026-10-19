from fastapi import FastAPI

app = FastAPI(title="ParkVision API")


@app.get("/api/health")
def system_check():
    return {
        "status": "ok",
        "service": "ParkVision API"
    }