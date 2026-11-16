# VascuSight-FMD

An ultrasound-based application for automated **Flow-Mediated Dilation (FMD) analysis**.

VascuSight-FMD processes ultrasound video recordings of the brachial artery to estimate vessel diameter changes and calculate Flow-Mediated Dilation (FMD %).

## Project Overview

Flow-Mediated Dilation is a non-invasive method used to assess endothelial function by measuring changes in blood vessel diameter following increased blood flow.

This project aims to simplify the analysis process by combining image processing, signal processing, and an interactive Region of Interest (ROI) selection interface.

## Key Features

- Ultrasound video upload
- Interactive ROI selection
- Vessel diameter extraction
- Diameter signal preprocessing and smoothing
- Baseline diameter detection
- Peak diameter detection
- FMD percentage calculation
- Visualization of analysis results

## Processing Workflow

1. **Video Input:** Upload an ultrasound video.
2. **ROI Selection:** Select the artery region and confirm the region of interest.
3. **Image Processing:** Apply image enhancement, filtering, edge detection, and segmentation.
4. **Diameter Extraction:** Estimate vessel diameter across video frames.
5. **Signal Processing:** Remove invalid values, interpolate missing data, and smooth the diameter signal.
6. **FMD Analysis:** Identify baseline and peak diameters and calculate FMD percentage.
7. **Results:** Display baseline diameter, peak diameter, FMD percentage, and analysis plots.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Image Processing | OpenCV, scikit-image |
| Numerical Computing | NumPy, SciPy |
| Data Handling | Pandas |
| Visualization | Matplotlib |

## Project Structure

```text
VascuSight-FMD/
├── backend/
│   ├── core/
│   │   └── analyzer.py
│   ├── legacy/
│   ├── services/
│   └── main.py
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── style.css
├── docs/
├── tests/
├── requirements.txt
├── .gitignore
├── LICENSE
└── README.md
```

## Installation

1. Clone the repository:

```bash
git clone https://github.com/anishaa215/VascuSight-FMD.git
cd VascuSight-FMD
```

2. Create a virtual environment:

```bash
python -m venv .venv
```

3. Activate it on Windows:

```bash
.venv\Scripts\activate
```

4. Install dependencies:

```bash
pip install -r requirements.txt
```

## Running the Application

Start the FastAPI backend using the project's configured entry point. 

```bash
python -m uvicorn backend.main:app --reload
```

The API documentation is available at:

```text
http://127.0.0.1:8000/docs
```

Open the frontend using the method configured for the application.


## Disclaimer

This project is developed for academic and research purposes. Its outputs are not intended to replace clinical evaluation or professional medical diagnosis.

The pixel-to-centimetre calibration is currently hardcoded.
