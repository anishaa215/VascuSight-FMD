from fastapi import FastAPI, UploadFile, File
import shutil
import os

from backend.core.analyzer import FMDAnalyzer

app = FastAPI(
    title="VascuSight FMD API",
    description="Backend API for Flow-Mediated Dilation analysis",
    version="1.0.0",
)


@app.get("/")
def root():
    return {
        "message": "VascuSight FMD API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }

@app.post("/analyze")
async def analyze_video(file: UploadFile = File(...)):
    upload_dir = "temp_uploads"
    os.makedirs(upload_dir, exist_ok=True)

    video_path = os.path.join(upload_dir, file.filename)

    with open(video_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # These will eventually come from the application's
    # ROI/calibration workflow.
    roi = (400, 210, 114, 56)
    px_to_cm = 0.011049723756906077

    analyzer = FMDAnalyzer()

    result = analyzer.process_video(
        video_path=video_path,
        roi=roi,
        px_to_cm=px_to_cm,
    )

    return result