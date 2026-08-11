import numpy as np
import scipy as sp
import pandas as pd

def spline_interpolate_nan(array):
    nan_indices = np.isnan(array)

    valid_indices = np.arange(len(array))[~nan_indices]
    valid_values = array[~nan_indices]

    # Not enough valid points for interpolation
    if len(valid_values) < 4:
        return array

    # Use linear interpolation instead of an unstable spline
    array[nan_indices] = np.interp(
        np.flatnonzero(nan_indices),
        valid_indices,
        valid_values,
    )

    return array

def filter_diameter(diameter_series: np.ndarray, cutoff_frame=None, apply_median_filter=False):

    # print(f"Percent nan before filtering: {diameter_series.isna().sum() / len(diameter_series) * 100}%")
    
    diameter_array = diameter_series.copy()
    
    # Interpolate nan values
    interpolated_diameter = spline_interpolate_nan(diameter_array.copy())
    
    # Low-pass and high-pass filter parameters
    low_pass_cutoff_frequency = 0.05
    filter_order = 2
    
    # Apply high-pass filter
    highpass_filter = sp.signal.butter(filter_order, low_pass_cutoff_frequency, 'highpass', output='sos')
    highpass_filtered = sp.signal.sosfilt(highpass_filter, interpolated_diameter)
    
    # Calculate deviation and identify outliers
    deviation_threshold = np.std(highpass_filtered) * 0.9
    outlier_mask = (highpass_filtered > deviation_threshold) | (highpass_filtered < -deviation_threshold)
    
    # Exclude the first and last 30 samples to prevent ringing from high pass filtering
    outlier_mask[:30] = False
    outlier_mask[-30:] = False
    
    # Mark indices to be removed, including 2 indices before and after
    removal_mask = np.zeros_like(highpass_filtered, dtype=bool)
    for index in range(len(outlier_mask)):
        if outlier_mask[index]:
            start = max(0, index - 1)
            end = min(len(outlier_mask), index + 2)
            removal_mask[start:end] = True
    
    # Set outliers to nan
    diameter_array[removal_mask] = np.nan
    highpass_filtered[removal_mask] = np.nan

    
    # Calculate median and threshold for further filtering
    median_diameter = np.nanmedian(diameter_array)
    filtering_threshold = np.nanstd(diameter_array) * 2
    extreme_outlier_mask = (diameter_array > median_diameter + filtering_threshold) | (diameter_array < median_diameter - filtering_threshold)
    
    # Set extreme outliers to nan
    diameter_array[extreme_outlier_mask] = np.nan
    
    # Convert to DataFrame
    filtered_dataframe = pd.DataFrame({"diameter": diameter_array})
    
    print(f"Percent nan after filtering: {filtered_dataframe.isna().sum() / len(filtered_dataframe) * 100}%")
    
    
    # Apply cutoff frame if specified
    if cutoff_frame is not None:
        filtered_dataframe = filtered_dataframe.iloc[:cutoff_frame]
    
    # Apply median filter if specified
    if apply_median_filter:
        filtered_dataframe = filtered_dataframe.rolling(window=len(filtered_dataframe) // 50, min_periods=1).median()
    
    return filtered_dataframe
