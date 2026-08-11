import cv2 as cv

video_path = "test_data/Demo_FMD.mov"

capture = cv.VideoCapture(video_path)

if not capture.isOpened():
    raise FileNotFoundError(f"Cannot open video: {video_path}")

ret, frame = capture.read()

if not ret:
    raise RuntimeError("Could not read the first frame.")

print("Select ROI around the reference scale.")

roi = cv.selectROI(
    "Select Reference Scale",
    frame,
    fromCenter=False,
    showCrosshair=True,
)

cv.destroyAllWindows()
capture.release()

roi_height = int(roi[3])

print("\nReference ROI:")
print(f"x      = {int(roi[0])}")
print(f"y      = {int(roi[1])}")
print(f"width  = {int(roi[2])}")
print(f"height = {roi_height}")

if roi_height == 0:
    raise ValueError("Reference ROI height cannot be zero.")

reference_length_cm = float(
    input("\nEnter the physical length of the reference scale in cm: ")
)

px_to_cm = reference_length_cm / roi_height

print(f"\npx_to_cm = {px_to_cm}")