import cv2 as cv
import numpy as np

from backend.services.diameter_detector import calculate_all_diameters
from backend.services.filtering import filter_diameter
from backend.services.signal_processing import (
    prepare_signal,
    smooth_signal,
)
from backend.services.analysis import (
    find_baseline,
    find_peak,
    calculate_fmd,
)

def clean_signal_for_json(signal):
    return [
        float(value) if np.isfinite(value) else None
        for value in signal
    ]

class FMDAnalyzer:

    """
    Main analysis engine for Flow-Mediated Dilation.
    """

    def process_video(
        self,
        video_path: str,
        roi: tuple,
        px_to_cm: float,
    ):
        """
        Complete FMD analysis pipeline.
        """

        # Step 1
        # Open the uploaded video
        capture = cv.VideoCapture(video_path)

        if not capture.isOpened():
            raise FileNotFoundError(f"Cannot open video: {video_path}")
        # Step 2
        # Extract diameter measurements using diameter_detector.py
        diameters = calculate_all_diameters(
            capture,
            roi
        )
        # Step 3
        # Convert diameters from pixels to centimeters and Remove invalid measurements
        diameters_cm = prepare_signal(
            diameters,
            px_to_cm
        )
        # Step 4
        # Filter the diameter signal
        filtered = filter_diameter(
            diameters_cm
        )
        filtered_signal = filtered["diameter"].to_numpy()
        print("\n========== FILTER CHECK ==========")
        print("Minimum:", np.nanmin(filtered_signal))
        print("Maximum:", np.nanmax(filtered_signal))
        print("NaN count:", np.isnan(filtered_signal).sum())
        print("Inf count:", np.isinf(filtered_signal).sum())

        extreme_indices = np.where(
            np.abs(filtered_signal) > 10
        )[0]

        print("Extreme-value count:", len(extreme_indices))

        if len(extreme_indices) > 0:
            print("First extreme indices:", extreme_indices[:20])
            print("Extreme values:", filtered_signal[extreme_indices[:20]])

        print("==================================")
        
        # Step 5
        # smooth the filtered signal
        smoothed = smooth_signal(filtered_signal)
        # Step 6
        # Detect baseline
        baseline, baseline_start, baseline_end = find_baseline(smoothed)

        # Step 7
        # Detect peak
        peak_value, peak_frame = find_peak(
            smoothed,
            baseline_end,
        )
        # Step 8
        # Calculate FMD percentage
        fmd_percentage = calculate_fmd(
            baseline,
            peak_value,
        )
        # Step 9
        # Return analysis results
        return {
            "baseline": float(baseline),
            "baseline_start": int(baseline_start),
            "baseline_end": int(baseline_end),
            "peak": float(peak_value),
            "peak_frame": int(peak_frame),
            "fmd_percentage": float(fmd_percentage),
            "smoothed_signal": clean_signal_for_json(smoothed),
            "filtered_signal": clean_signal_for_json(filtered_signal),
        }