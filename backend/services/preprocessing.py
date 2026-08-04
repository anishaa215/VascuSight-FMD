import numpy as np
import cv2 as cv
from skimage import filters, morphology, measure, segmentation

def preprocess_frame(frame: np.ndarray) -> np.ndarray:
    """
    Convert a BGR frame to a preprocessed grayscale image.
    """
    src = cv.cvtColor(frame, cv.COLOR_BGR2GRAY)
    contrasted = cv.equalizeHist(src)
    blur = cv.bilateralFilter(contrasted, 9, 75, 75)
    return blur

def detect_vessel_boundaries(image: np.ndarray) -> np.ndarray:
    """
    Detect vessel boundaries using watershed segmentation.
    """
    edges = filters.sobel(image)

    thresh = filters.threshold_multiotsu(image)

    markers = np.zeros_like(image)
    markers[image > thresh[1]] = 1
    markers[image < thresh[0]] = 2

    ws = segmentation.watershed(edges, markers)

    ws = morphology.closing(ws)
    ws = morphology.opening(ws)

    labels = measure.label(ws == 2)

    if len(np.unique(labels)) < 4:

        thresh = filters.threshold_otsu(image)
        markers[image > thresh] = 1
        markers[image < thresh] = 2
        ws = segmentation.watershed(edges, markers)

    ws = morphology.closing(ws)
    ws = morphology.opening(ws)
    boundaries = segmentation.find_boundaries(ws, mode='inner')
    return boundaries
