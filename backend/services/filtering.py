import numpy as np
import scipy as sp
import pandas as pd


def interpolate_nan(array):
    nan_indices = np.isnan(array)

    valid_indices = np.arange(len(array))[~nan_indices]
    valid_values = array[~nan_indices]

    # Not enough valid points for interpolation
    if len(valid_values) < 4:
        return array

    # Linear interpolation
    array[nan_indices] = np.interp(
        np.flatnonzero(nan_indices),
        valid_indices,
        valid_values,
    )

    return array


def filter_diameter(
    diameter_series: np.ndarray,
    cutoff_frame=None,
    apply_median_filter=False,
):
    diameter_array = np.asarray(
        diameter_series,
        dtype=float,
    ).copy()

    # Replace invalid numerical values with NaN
    diameter_array[~np.isfinite(diameter_array)] = np.nan

    # Interpolate missing values
    interpolated_diameter = interpolate_nan(
        diameter_array.copy()
    )

    # High-pass filter parameters
    high_pass_cutoff_frequency = 0.05
    filter_order = 2

    # Apply high-pass filter
    highpass_filter = sp.signal.butter(
        filter_order,
        high_pass_cutoff_frequency,
        "highpass",
        output="sos",
    )

    highpass_filtered = sp.signal.sosfilt(
        highpass_filter,
        interpolated_diameter,
    )

    # Calculate deviation and identify outliers
    deviation_threshold = (
        np.std(highpass_filtered) * 0.9
    )

    outlier_mask = (
        (highpass_filtered > deviation_threshold)
        |
        (highpass_filtered < -deviation_threshold)
    )

    # Exclude the first and last 30 samples
    # to prevent ringing from high-pass filtering
    outlier_mask[:30] = False
    outlier_mask[-30:] = False

    # Mark outliers and neighboring samples
    removal_mask = np.zeros_like(
        highpass_filtered,
        dtype=bool,
    )

    for index in range(len(outlier_mask)):
        if outlier_mask[index]:
            start = max(0, index - 1)
            end = min(
                len(outlier_mask),
                index + 2,
            )
            removal_mask[start:end] = True

    # Set outliers to NaN
    diameter_array[removal_mask] = np.nan

    # Calculate median and threshold
    median_diameter = np.nanmedian(
        diameter_array
    )

    filtering_threshold = (
        np.nanstd(diameter_array) * 2
    )

    extreme_outlier_mask = (
        (diameter_array >
         median_diameter + filtering_threshold)
        |
        (diameter_array <
         median_diameter - filtering_threshold)
    )

    # Set extreme outliers to NaN
    diameter_array[extreme_outlier_mask] = np.nan

    # Convert to DataFrame
    filtered_dataframe = pd.DataFrame({
        "diameter": diameter_array
    })

    # Apply cutoff frame if specified
    if cutoff_frame is not None:
        filtered_dataframe = filtered_dataframe.iloc[
            :cutoff_frame
        ]

    # Apply median filter if specified
    if apply_median_filter:
        filtered_dataframe = (
            filtered_dataframe
            .rolling(
                window=len(filtered_dataframe) // 50,
                min_periods=1,
            )
            .median()
        )

    return filtered_dataframe