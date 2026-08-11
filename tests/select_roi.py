import cv2 as cv

video_path = "test_data/Demo_FMD.mov"

capture = cv.VideoCapture(video_path)

if not capture.isOpened():
    raise FileNotFoundError(f"Cannot open video: {video_path}")

ret, frame = capture.read()

if not ret:
    raise RuntimeError("Could not read the first frame.")

print(f"Frame shape: {frame.shape}")

roi = cv.selectROI(
    "Select Vessel ROI",
    frame,
    fromCenter=False,
    showCrosshair=True,
)

cv.destroyAllWindows()
capture.release()

print("\nSelected ROI:")
print(f"x      = {int(roi[0])}")
print(f"y      = {int(roi[1])}")
print(f"width  = {int(roi[2])}")
print(f"height = {int(roi[3])}")

print(f"\nROI tuple = {tuple(map(int, roi))}")