import numpy as np
import matplotlib.pyplot as plt
from scipy.interpolate import interp1d
from scipy.signal import savgol_filter
from fmd_analysis import find_baseline, find_peak, calculate_fmd

# -----------------------------
# Load Data
# -----------------------------

data = np.load(
    "bloodflow_data/Demo_FM/Demo_FMD.npy",
    allow_pickle=True
)

diameters = data["diameters"].astype(float)
px_to_cm = float(data["px_to_cm"])

diameters_cm = diameters * px_to_cm


# -----------------------------
# Remove invalid values
# -----------------------------

diameters_cm[diameters_cm <= 0] = np.nan


# -----------------------------
# Interpolate missing values
# -----------------------------

x = np.arange(len(diameters_cm))

valid = ~np.isnan(diameters_cm)

# Keep only valid measurements
valid_indices = np.where(valid)[0]

first_valid = valid_indices[0]
last_valid = valid_indices[-1]

# Crop signal to valid region
x = x[first_valid:last_valid + 1]
diameters_cm = diameters_cm[first_valid:last_valid + 1]

# Interpolate only inside the valid region
valid = ~np.isnan(diameters_cm)

interp = interp1d(
    np.where(valid)[0],
    diameters_cm[valid],
    kind="linear"
)

diameters_interp = interp(np.arange(len(diameters_cm)))


# -----------------------------
# Smooth
# -----------------------------

smoothed = savgol_filter(
    diameters_interp,
    window_length=401,
    polyorder=3
)

# min_frame, min_value = find_minimum(smoothed)

# print(f"Minimum Frame : {min_frame}")
# print(f"Minimum Value : {min_value:.4f} cm")

baseline, baseline_start, baseline_end = find_baseline(smoothed)

print(f"Baseline = {baseline:.4f} cm")
print(f"Frames = {baseline_start} - {baseline_end}")

peak_value, peak_frame = find_peak(
    smoothed,
    baseline_end
)

print(f"Peak Diameter : {peak_value:.4f} cm")
print(f"Peak Frame    : {peak_frame}")

fmd = calculate_fmd(baseline, peak_value)

print(f"FMD (%)       : {fmd:.2f}%")
# -----------------------------
# Plot
# -----------------------------

plt.figure(figsize=(14,6))

plt.plot(
    diameters_cm,
    alpha=0.4,
    label="Raw Diameter"
)

plt.plot(
    smoothed,
    linewidth=2,
    label="Smoothed"
)

plt.xlabel("Frame")
plt.ylabel("Diameter (cm)")
plt.title("Cleaned Diameter Signal")

plt.legend()

plt.grid(True)

# plt.scatter(
#     min_frame,
#     min_value,
#     color="red",
#     s=80,
#     label="Minimum Diameter",
#     zorder=5
# )

plt.axhline(
    baseline,
    color="green",
    linestyle="--",
    label=f"Baseline = {baseline:.4f} cm"
)

plt.axvspan(
    baseline_start,
    baseline_end,
    color="green",
    alpha=0.2,
    label="Baseline Window"
)

plt.scatter(
    peak_frame,
    peak_value,
    color="red",
    marker="*",
    s=180,
    label="Peak Diameter",
    zorder=10
)

plt.axvline(
    peak_frame,
    color="red",
    linestyle="--",
    alpha=0.7
)


plt.show()