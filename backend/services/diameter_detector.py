import numpy as np
import cv2 as cv
import matplotlib.pyplot as plt
from skimage import measure

from backend.services.preprocessing import (
    preprocess_frame,
    detect_vessel_boundaries,
)

def get_pixel_diameter(image, plot=False):
    # Labels image into connected pixels using 2-Connectivity (grouped into any series of pixels touching edges or corners)
    labeled_image = measure.label(image, connectivity=2)
    # Get the height of the image
    height = image.shape[0]

    # Compute properties
    regions = measure.regionprops(labeled_image)
    filtered_labels = []
    filtered_image = labeled_image.copy()

    for i in range(len(regions)):
        if regions[i].axis_major_length > height//1.1:
            filtered_labels.append(regions[i].label)
        else:
            filtered_image[filtered_image == regions[i].label] = 0

    if len(filtered_labels) < 2:
        return np.nan
    elif len(filtered_labels) > 2:
        filtered_labels = np.array(filtered_labels)
        residuals = np.empty_like(filtered_labels)
        for i in range(len(filtered_labels)):
            label_mask = labeled_image == filtered_labels[i]
            y, x = np.where(label_mask)
            residuals[i] = np.polyfit(x, y, 1, full=True)[1].item()
        filtered_labels = filtered_labels[np.argsort(residuals)[:2]]

    y_mean = np.empty(2)
    x_mean = np.empty(2)
    xy_mean = np.empty(2)
    x_squared_mean = np.empty(2)
    for i in range(2):
        label_mask = labeled_image == filtered_labels[i]
        y, x = np.where(label_mask)
        y_mean[i] = y.mean()
        x_mean[i] = x.mean()
        xy_mean[i] = (x*y).mean()
        x_squared_mean[i] = (x**2).mean()

    slope = (xy_mean[0] + xy_mean[1] - x_mean[0]*y_mean[0] - x_mean[1]*y_mean[1]
             ) / (x_squared_mean[0]+x_squared_mean[1] - x_mean[0]**2 - x_mean[1]**2)
    intercept = y_mean - slope * x_mean
    if plot:
        for inter in intercept:
            plt.axline((0, inter), slope=slope, color="red")

        plt.imshow(filtered_image, cmap = 'viridis')
        plt.show()

    diameter = np.abs(intercept[0] - intercept[1]) / np.sqrt(1+slope**2)
    return diameter


def get_pixel_diameter_from_frame(frame, r, plot=False):
    cropped_frame = frame[int(r[1]):int(r[1]+r[3]), int(r[0]):int(r[0]+r[2])]

    image = preprocess_frame(cropped_frame)
    image = image.T
    
    if plot:
        plt.imshow(image, cmap = 'viridis')
        plt.show()

    image = detect_vessel_boundaries(image)

    diameter = get_pixel_diameter(image, plot)

    return diameter

def calculate_all_diameters(capture: cv.VideoCapture, r):
    frame_count = int(capture.get(cv.CAP_PROP_FRAME_COUNT)) - 1
    print(f"Frame Count: {frame_count}")

    capture.set(cv.CAP_PROP_POS_FRAMES, 0)

    diameters_pixel = np.full(frame_count + 1, np.nan, dtype=float)
    index = 0

    ret, frame = capture.read()

    while ret and index <= frame_count:
        diameters_pixel[index] = get_pixel_diameter_from_frame(
            frame,
            r
        )
        print(
            f"Frame {index}/{frame_count}: "
            f"{diameters_pixel[index]}"
        )
        index += 1
        ret, frame = capture.read()

    return diameters_pixel