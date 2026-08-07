import numpy as np
from scipy.interpolate import interp1d
from scipy.signal import savgol_filter

def prepare_signal(diameters: np.ndarray, px_to_cm: float) -> np.ndarray:
    diameters_cm = diameters * px_to_cm
    
    # Remove invalid values
    diameters_cm[diameters_cm <= 0] = np.nan
    return diameters_cm

def smooth_signal(signal: np.ndarray, window_length: int = 401, polyorder: int = 3,) -> np.ndarray:   
    # Interpolate missing values
    x = np.arange(len(signal))
    valid = ~np.isnan(signal)

    # Keep only valid measurements
    valid_indices = np.where(valid)[0]

    first_valid = valid_indices[0]
    last_valid = valid_indices[-1]

    # Crop signal to valid region
    x = x[first_valid:last_valid + 1]
    cropped_signal = signal[first_valid:last_valid + 1]

    # Interpolate only inside the valid region
    valid = ~np.isnan(cropped_signal)
    interp = interp1d(
        np.where(valid)[0],
        cropped_signal[valid],
        kind="linear"
    )
    interpolated_signal = interp(np.arange(len(cropped_signal)))

    # Smooth
    smoothed = savgol_filter(
        interpolated_signal,
        window_length=window_length,
        polyorder=polyorder
    )
    return smoothed