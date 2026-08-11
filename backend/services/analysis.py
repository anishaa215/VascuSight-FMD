import numpy as np
from scipy.signal import find_peaks

def find_baseline(signal, window_size=300):
    """
    Finds the most stable window in the signal.

    Parameters
    ----------
    signal : ndarray
        Smoothed diameter signal (cm)

    window_size : int
        Number of frames in the baseline window

    Returns
    -------
    baseline : float
        Mean diameter of the baseline window

    baseline_start : int
        Start frame of baseline window

    baseline_end : int
        End frame of baseline window
    """

    lowest_std = np.inf
    baseline_start = 0

    # Search only in the first 40% of the recording
    search_limit = int(len(signal) * 0.4)

    for i in range(search_limit - window_size):

        window = signal[i:i + window_size]

        std = np.std(window)

        if std < lowest_std:
            lowest_std = std
            baseline_start = i

    baseline_end = baseline_start + window_size

    baseline = np.mean(signal[baseline_start:baseline_end])

    return baseline, baseline_start, baseline_end

def find_peak(signal, baseline_end):
    """
    Detect the physiological peak after the baseline.

    Parameters
    ----------
    signal : ndarray
        Smoothed diameter signal.

    baseline_end : int
        End frame of detected baseline.

    Returns
    -------
    peak_value : float
        Peak diameter (cm).

    peak_frame : int
        Frame number of peak.
    """

    # Search only after baseline
    search_signal = signal[baseline_end:]

    # Detect peaks
    peaks, properties = find_peaks(
        search_signal,
        prominence=0.001
    )

    if len(peaks) == 0:
        raise ValueError("No peak detected.")

    # Choose the highest peak
    highest_peak = peaks[np.argmax(search_signal[peaks])]

    peak_frame = highest_peak + baseline_end
    peak_value = signal[peak_frame]

    return peak_value, peak_frame

def find_minimum(signal, search_start=1000):
    """
    Find the minimum artery diameter after the beginning
    of the recording.

    Parameters
    ----------
    signal : ndarray
        Smoothed diameter signal

    search_start : int
        Ignore the very beginning of the recording

    Returns
    -------
    min_frame : int
    min_value : float
    """

    search = signal[search_start:]

    idx = np.argmin(search)

    min_frame = idx + search_start
    min_value = signal[min_frame]

    return min_frame, min_value

def calculate_fmd(baseline, peak):
    return float((peak - baseline) / baseline) * 100