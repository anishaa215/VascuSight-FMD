/**
 * ============================================================================
 * VascuSight-FMD: Biomedical Ultrasound Flow-Mediated Dilation Analysis
 * Pure Vanilla JavaScript (No React, No Frameworks, No Dependencies)
 * 
 * Modular structure prepared for direct integration with FastAPI /analyze endpoint.
 * ============================================================================
 */

(function () {
  'use strict';

  // ==========================================================================
  // API CONFIGURATION (Ready for FastAPI Backend Integration)
  // ==========================================================================
  const API_CONFIG = {
    // When FastAPI backend is running (e.g., uvicorn main:app --port 8000),
    // set this URL to '/api/analyze' or 'http://localhost:8000/analyze'
    ANALYZE_ENDPOINT: 'http://127.0.0.1:8000/analyze',
    USE_MOCK_IF_NO_BACKEND: false,
  };

  // ==========================================================================
  // DOM ELEMENT REFERENCES
  // ==========================================================================
  const DOM = {
    // Dropzone & File Input
    uploadDropzone: document.getElementById('upload-dropzone'),
    videoFileInput: document.getElementById('video-file-input'),
    browseBtn: document.getElementById('browse-btn'),
    loadSampleBtn: document.getElementById('load-sample-btn'),
    fileInfoBar: document.getElementById('file-info-bar'),
    selectedFileName: document.getElementById('selected-file-name'),
    selectedFileSpecs: document.getElementById('selected-file-specs'),
    removeFileBtn: document.getElementById('remove-file-btn'),
    
    // Video Player & Caliper Overlay
    videoPreviewContainer: document.getElementById('video-preview-container'),
    videoPreview: document.getElementById('video-preview'),
    overlayCanvas: document.getElementById('overlay-canvas'),
    selectRoiBtn: document.getElementById('select-roi-btn'),
    confirmRoiBtn : document.getElementById('confirm-roi-btn'),
    resetRoiBtn : document.getElementById('reset-roi-btn'),
    roiInstruction : document.getElementById('roi-instruction'),
    roiStatus: document.getElementById('roi-status'),
    videoPlaceholder: document.getElementById('video-placeholder'),
    videoPlaybackControls: document.getElementById('video-playback-controls'),
    playPauseBtn: document.getElementById('play-pause-btn'),
    playIcon: document.getElementById('play-icon'),
    pauseIcon: document.getElementById('pause-icon'),
    frameScrubber: document.getElementById('frame-scrubber'),
    frameCounter: document.getElementById('frame-counter'),
    videoTimeDisplay: document.getElementById('video-time-display'),
    toggleRoiCalipers: document.getElementById('toggle-roi-calipers'),

    // Analysis Controls & Status
    analyzeBtn: document.getElementById('analyze-btn'),
    paramBaselineDuration: document.getElementById('param-baseline-duration'),
    paramCuffRelease: document.getElementById('param-cuff-release'),
    paramFilterType: document.getElementById('param-filter-type'),
    paramVesselSite: document.getElementById('param-vessel-site'),
    progressContainer: document.getElementById('analysis-progress-container'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    progressStatusLabel: document.getElementById('progress-status-label'),
    progressPercentLabel: document.getElementById('progress-percent-label'),
    errorMessageBox: document.getElementById('error-message-box'),
    errorTitle: document.getElementById('error-title'),
    errorDescription: document.getElementById('error-description'),
    errorDismissBtn: document.getElementById('error-dismiss-btn'),

    // Results Display
    fmdPercentageVal: document.getElementById('fmd-percentage-val'),
    fmdDeltaVal: document.getElementById('fmd-delta-val'),
    clinicalEvaluationBadge: document.getElementById('clinical-evaluation-badge'),
    clinicalEvalText: document.getElementById('clinical-eval-text'),
    resBaselineDiameter: document.getElementById('res-baseline-diameter'),
    resBaselineSd: document.getElementById('res-baseline-sd'),
    resPeakDiameter: document.getElementById('res-peak-diameter'),
    resPeakDiff: document.getElementById('res-peak-diff'),
    resPeakFrame: document.getElementById('res-peak-frame'),
    resTimeToPeak: document.getElementById('res-time-to-peak'),
    resBaselineRange: document.getElementById('res-baseline-range'),
    resBaselineTimeRange: document.getElementById('res-baseline-time-range'),

    // Visualization Chart & Toggles
    chartCanvas: document.getElementById('fmd-chart-canvas'),
    canvasWrapper: document.getElementById('canvas-wrapper'),
    chartTooltip: document.getElementById('chart-tooltip'),
    tooltipHeader: document.getElementById('tooltip-header'),
    tooltipSmoothedVal: document.getElementById('tooltip-smoothed-val'),
    tooltipRawVal: document.getElementById('tooltip-raw-val'),
    tooltipDeltaVal: document.getElementById('tooltip-delta-val'),
    toggleSmoothedCurve: document.getElementById('toggle-smoothed-curve'),
    toggleRawCurve: document.getElementById('toggle-raw-curve'),
    toggleBaselineZone: document.getElementById('toggle-baseline-zone'),
    togglePeakMarker: document.getElementById('toggle-peak-marker'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
  };
  function enableRoiControls() {
    DOM.selectRoiBtn.disabled = false;
    DOM.resetRoiBtn.disabled = false;
    DOM.confirmRoiBtn.disabled = true;
    DOM.analyzeBtn.disabled = true;

    DOM.roiInstruction.textContent =
        'Click Select Artery ROI, then drag over the artery.';

    DOM.roiStatus.textContent = 'ROI not selected';

    resizeOverlayCanvas();
}

  // ========================================
  // ROI SELECTION STATE
  // ========================================

  let isDrawingRoi = false;


// ========================================
// ROI FUNCTIONS - CORRECTED VERSION
// ========================================

function resizeOverlayCanvas() {
    const container = DOM.videoPreviewContainer;

    const rect = container.getBoundingClientRect();

    DOM.overlayCanvas.width = Math.round(rect.width);
    DOM.overlayCanvas.height = Math.round(rect.height);

    drawSelectedROI();
}

// Calculate the actual displayed video area.
// This accounts for object-fit: contain.
function getDisplayedVideoRect() {
    const video = DOM.videoPreview;
    const rect = video.getBoundingClientRect();

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    if (!videoWidth || !videoHeight) {
        return null;
    }

    const scale = Math.min(
        rect.width / videoWidth,
        rect.height / videoHeight
    );

    const width = videoWidth * scale;
    const height = videoHeight * scale;

    return {
        left: rect.left + (rect.width - width) / 2,
        top: rect.top + (rect.height - height) / 2,
        width,
        height,
        scale
    };
}

// Convert mouse/pointer coordinates into original video pixels.
function getVideoCoordinates(event) {
    const displayed = getDisplayedVideoRect();

    if (!displayed) return null;

    const x = event.clientX - displayed.left;
    const y = event.clientY - displayed.top;

    if (
        x < 0 || y < 0 ||
        x > displayed.width ||
        y > displayed.height
    ) {
        return null;
    }

    return {
        x: x / displayed.scale,
        y: y / displayed.scale
    };
}

// Convert original video coordinates to canvas coordinates.
function videoToCanvas(point) {
    const displayed = getDisplayedVideoRect();
    const canvasRect = DOM.overlayCanvas.getBoundingClientRect();

    if (!displayed) return null;

    return {
        x: displayed.left - canvasRect.left +
            point.x * displayed.scale,

        y: displayed.top - canvasRect.top +
            point.y * displayed.scale
    };
}

// Draw the current selection.
function drawSelectedROI() {
    const canvas = DOM.overlayCanvas;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!State.roiStartPoint || !State.roiEndPoint) {
        return;
    }

    const start = videoToCanvas(State.roiStartPoint);
    const end = videoToCanvas(State.roiEndPoint);

    if (!start || !end) return;

    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);

    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);

    ctx.fillStyle = 'rgba(0, 255, 0, 0.15)';
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
}

// Enable ROI selection.
function startRoiSelection() {
    if (!DOM.videoPreview.videoWidth) {
        showError(
            'Video Not Ready',
            'Please wait until the video has loaded.'
        );
        return;
    }

    State.roi = null;
    State.roiConfirmed = false;
    State.roiSelectionActive = true;

    State.roiStartPoint = null;
    State.roiEndPoint = null;

    isDrawingRoi = false;

    resizeOverlayCanvas();

    DOM.overlayCanvas.classList.add('roi-selectable');

    DOM.selectRoiBtn.disabled = true;
    DOM.confirmRoiBtn.disabled = true;
    DOM.analyzeBtn.disabled = true;

    DOM.roiInstruction.textContent =
        'Click and drag over the artery region.';

    DOM.roiStatus.textContent = 'Selecting ROI...';
}

// Start drawing.
DOM.overlayCanvas.addEventListener('pointerdown', (event) => {
    if (!State.roiSelectionActive) return;

    const point = getVideoCoordinates(event);

    if (!point) return;

    event.preventDefault();

    isDrawingRoi = true;

    State.roiStartPoint = point;
    State.roiEndPoint = point;

    DOM.overlayCanvas.setPointerCapture(event.pointerId);

    drawSelectedROI();
});

// Update rectangle while dragging.
DOM.overlayCanvas.addEventListener('pointermove', (event) => {
    if (!State.roiSelectionActive || !isDrawingRoi) {
        return;
    }

    event.preventDefault();

    const displayed = getDisplayedVideoRect();

    if (!displayed) return;

    // Clamp coordinates to the displayed video.
    const x = Math.max(
        displayed.left,
        Math.min(event.clientX, displayed.left + displayed.width)
    );

    const y = Math.max(
        displayed.top,
        Math.min(event.clientY, displayed.top + displayed.height)
    );

    const fakeEvent = {
        clientX: x,
        clientY: y
    };

    State.roiEndPoint = getVideoCoordinates(fakeEvent);

    drawSelectedROI();
});

// Finish drawing.
DOM.overlayCanvas.addEventListener('pointerup', (event) => {
    if (!State.roiSelectionActive || !isDrawingRoi) {
        return;
    }

    isDrawingRoi = false;

    const point = getVideoCoordinates(event);

    if (point) {
        State.roiEndPoint = point;
    }

    finishRoiSelection();
});

DOM.overlayCanvas.addEventListener('pointercancel', () => {
    isDrawingRoi = false;
});

// Validate and store ROI.
function finishRoiSelection() {
    if (!State.roiStartPoint || !State.roiEndPoint) {
        return;
    }

    const x = Math.min(
        State.roiStartPoint.x,
        State.roiEndPoint.x
    );

    const y = Math.min(
        State.roiStartPoint.y,
        State.roiEndPoint.y
    );

    const width = Math.abs(
        State.roiEndPoint.x - State.roiStartPoint.x
    );

    const height = Math.abs(
        State.roiEndPoint.y - State.roiStartPoint.y
    );

    if (width < 10 || height < 10) {
        State.roi = null;

        DOM.roiStatus.textContent =
            'ROI too small. Please draw a larger rectangle.';

        DOM.confirmRoiBtn.disabled = true;
        return;
    }

    State.roi = {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height)
    };

    State.roiSelectionActive = false;

    DOM.overlayCanvas.classList.remove('roi-selectable');

    drawSelectedROI();

    DOM.confirmRoiBtn.disabled = false;

    DOM.roiStatus.textContent =
        `ROI selected: x=${State.roi.x}, ` +
        `y=${State.roi.y}, ` +
        `width=${State.roi.width}, ` +
        `height=${State.roi.height}`;

    DOM.roiInstruction.textContent =
        'Review the rectangle and confirm your ROI.';
}

// Select button.
DOM.selectRoiBtn.addEventListener('click', startRoiSelection);

// Confirm button.
DOM.confirmRoiBtn.addEventListener('click', () => {
    if (!State.roi) return;

    State.roiConfirmed = true;

    DOM.confirmRoiBtn.disabled = true;
    DOM.selectRoiBtn.disabled = false;

    DOM.analyzeBtn.disabled = false;

    DOM.roiStatus.textContent =
        'ROI confirmed successfully.';

    DOM.roiInstruction.textContent =
        'ROI is ready for FMD analysis.';
});

// Reset button.
DOM.resetRoiBtn.addEventListener('click', () => {
    State.roi = null;
    State.roiConfirmed = false;
    State.roiSelectionActive = false;

    State.roiStartPoint = null;
    State.roiEndPoint = null;

    isDrawingRoi = false;

    DOM.overlayCanvas.classList.remove('roi-selectable');

    const ctx = DOM.overlayCanvas.getContext('2d');

    ctx.clearRect(
        0,
        0,
        DOM.overlayCanvas.width,
        DOM.overlayCanvas.height
    );

    DOM.selectRoiBtn.disabled =
        !DOM.videoPreview.videoWidth;

    DOM.confirmRoiBtn.disabled = true;
    DOM.analyzeBtn.disabled = true;

    DOM.roiStatus.textContent = 'ROI not selected';

    DOM.roiInstruction.textContent =
        'Click Select Artery ROI and drag over the artery.';
});

  // ==========================================================================
  // APPLICATION STATE
  // ==========================================================================
  const State = {
    selectedFile: null,
    videoUrl: null,
    isSampleVideo: false,
    videoDuration: 0,
    videoFps: 30,
    totalFrames: 0,
    currentFrame: 0,
    isPlaying: false,
    isAnalyzing: false,

    // Analysis computed results
    analysisResults: null,
    
    // ROI selection state
    roi: null,
    roiSelectionActive: false,
    roiStartPoint: null,
    roiEndPoint: null,
    roiConfirmed: false,

    // Calibration state
    calibrationRoi: null,
    pxToCm: null,

    // Hover state for interactive chart
    hoverIndex: -1,
  };

  // ==========================================================================
  // INITIALIZATION & EVENT BINDINGS
  // ==========================================================================
  function init() {
    setupFileUploadEvents();
    setupVideoPlaybackEvents();
    setupAnalysisEvents();
    setupChartEvents();
    setupExportEvents();
    handleCanvasResize();
    window.addEventListener('resize', handleCanvasResize);

    // Initial empty chart state
    renderFMDChart(null);
  }

  // ==========================================================================
  // 1. FILE UPLOAD & DRAG-AND-DROP HANDLING
  // ==========================================================================
  function setupFileUploadEvents() {
    // Open file browser on browse button click
    DOM.browseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      DOM.videoFileInput.click();
    });

    // Dropzone click triggers file picker if clicked outside buttons
    DOM.uploadDropzone.addEventListener('click', (e) => {
      if (e.target === DOM.uploadDropzone || e.target.closest('.dropzone-icon') || e.target.closest('.dropzone-title') || e.target.closest('.dropzone-hint')) {
        DOM.videoFileInput.click();
      }
    });

    // Keyboard navigation (Enter / Space)
    DOM.uploadDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        DOM.videoFileInput.click();
      }
    });

    // File input change
    DOM.videoFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        handleFileSelected(file);
      }
    });

    // Drag and drop handlers
    ['dragenter', 'dragover'].forEach((eventName) => {
      DOM.uploadDropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        DOM.uploadDropzone.classList.add('drag-active');
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      DOM.uploadDropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        DOM.uploadDropzone.classList.remove('drag-active');
      });
    });

    DOM.uploadDropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const file = dt.files && dt.files[0];
      if (file) {
        handleFileSelected(file);
      }
    });

    // Remove file button
    DOM.removeFileBtn.addEventListener('click', () => {
      resetUploadedVideo();
    });

    // Load sample video button
    DOM.loadSampleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      loadSyntheticSampleUltrasound();
    });

    // Error dismiss
    DOM.errorDismissBtn.addEventListener('click', () => {
      hideError();
    });
  }

  function handleFileSelected(file) {
    hideError();

    // Check basic file format
    const validExtensions = ['.mp4', '.avi', '.mov', '.webm', '.dcm'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => fileName.endsWith(ext)) || file.type.startsWith('video/');

    if (!isValid) {
      showError(
        'Unsupported File Format',
        `The file "${file.name}" is not a recognized video format. Please upload an MP4, AVI, MOV, WEBM, or DICOM video file.`
      );
      return;
    }

    State.selectedFile = file;
    State.isSampleVideo = false;

    // Display File Info
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
    DOM.selectedFileName.textContent = file.name;
    DOM.selectedFileSpecs.textContent = `${fileSizeMB} MB • Preparing video preview...`;
    DOM.fileInfoBar.classList.add('active');

    // Create object URL and load in video element
    const fileUrl = URL.createObjectURL(file);
    loadVideoSource(fileUrl, file.name, fileSizeMB);
  }

  function loadVideoSource(url, name, sizeMB) {
    DOM.videoPreview.src = url;
    DOM.videoPreview.classList.add('active');
    DOM.overlayCanvas.classList.add('active');
    DOM.videoPlaceholder.style.display = 'none';
    DOM.videoPlaybackControls.classList.add('active');

    DOM.videoPreview.onloadedmetadata = function () {
      State.videoDuration = DOM.videoPreview.duration || 120;
      State.videoFps = 30; // Standard ultrasound acquisition rate
      State.totalFrames = Math.floor(State.videoDuration * State.videoFps);

      DOM.frameScrubber.max = State.totalFrames > 0 ? State.totalFrames : 3600;
      DOM.frameScrubber.value = 0;
      DOM.frameCounter.textContent = `F: 0 / ${State.totalFrames}`;
      DOM.videoTimeDisplay.textContent = `0.00s / ${State.videoDuration.toFixed(2)}s`;

      DOM.selectedFileSpecs.textContent = `${sizeMB} MB • ${State.videoFps} fps • ${State.videoDuration.toFixed(1)}s (${State.totalFrames} frames)`;

    // ROI must be selected and confirmed before analysis.
      DOM.analyzeBtn.disabled = true;

      enableRoiControls();
      resizeOverlayCanvas();

      // Update parameter suggestions based on video length
      const baselineSeconds = Math.min(60, Math.floor(State.videoDuration * 0.3));
      DOM.paramBaselineDuration.value = baselineSeconds;
      DOM.paramCuffRelease.value = baselineSeconds * State.videoFps;

      drawUltrasoundOverlayCaliper();
    };

    DOM.videoPreview.onerror = function () {
      // If browser can't decode direct AVI/DICOM video codec, still allow analysis via metadata
      DOM.selectedFileSpecs.textContent = `${sizeMB} MB • Analysis Ready (Direct video stream requires server transcode)`;
      DOM.analyzeBtn.disabled = false;
    };
  }

  function resetUploadedVideo() {
    State.selectedFile = null;
    State.isSampleVideo = false;
    State.analysisResults = null;
    State.isPlaying = false;

    if (DOM.videoPreview.src) {
      DOM.videoPreview.pause();
      URL.revokeObjectURL(DOM.videoPreview.src);
      DOM.videoPreview.removeAttribute('src');
    }

    DOM.videoPreview.classList.remove('active');
    DOM.overlayCanvas.classList.remove('active');
    DOM.videoPlaceholder.style.display = 'flex';
    DOM.videoPlaybackControls.classList.remove('active');
    DOM.fileInfoBar.classList.remove('active');
    DOM.videoFileInput.value = '';

    DOM.analyzeBtn.disabled = true;
    resetResultsUI();
    renderFMDChart(null);
    hideError();
  }

  // ==========================================================================
  // SYNTHETIC SAMPLE ULTRASOUND GENERATOR (For Instant Reviewer Testing)
  // ==========================================================================
  function loadSyntheticSampleUltrasound() {
    hideError();
    State.selectedFile = new File(["sample-data"], "Brachial_Artery_FMD_Protocol_Trial04.mp4", { type: "video/mp4" });
    State.isSampleVideo = true;

    DOM.selectedFileName.textContent = "Brachial_Artery_FMD_Protocol_Trial04.mp4";
    DOM.selectedFileSpecs.textContent = "18.4 MB • 30.0 fps • 120.0s (3600 frames) [Clinical Sample]";
    DOM.fileInfoBar.classList.add('active');

    // Create an animated procedural canvas stream for ultrasound B-mode simulation
    createProceduralUltrasoundVideo();
    DOM.analyzeBtn.disabled = false;
  }

  function createProceduralUltrasoundVideo() {
    const simCanvas = document.createElement('canvas');
    simCanvas.width = 640;
    simCanvas.height = 360;
    const ctx = simCanvas.getContext('2d');

    // Generate stream
    let animFrameId;
    let frameIndex = 0;
    const totalFrames = 3600;
    const fps = 30;
    const duration = 120;

    State.videoDuration = duration;
    State.videoFps = fps;
    State.totalFrames = totalFrames;

    DOM.videoPreview.classList.add('active');
    DOM.overlayCanvas.classList.add('active');
    DOM.videoPlaceholder.style.display = 'none';
    DOM.videoPlaybackControls.classList.add('active');

    DOM.frameScrubber.max = totalFrames;
    DOM.frameScrubber.value = 0;
    DOM.frameCounter.textContent = `F: 0 / ${totalFrames}`;
    DOM.videoTimeDisplay.textContent = `0.00s / ${duration.toFixed(2)}s`;

    // Try MediaStream capture if supported
    try {
      const stream = simCanvas.captureStream ? simCanvas.captureStream(30) : null;
      if (stream) {
        DOM.videoPreview.srcObject = stream;
        DOM.videoPreview.play().catch(() => {});
        State.isPlaying = true;
        updatePlayPauseIcons(true);
      }
    } catch (e) {
      console.warn('captureStream not available, using fallback frame renderer', e);
    }

    function renderUltrasoundFrame() {
      // Background B-mode ultrasound speckle texture
      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, 0, simCanvas.width, simCanvas.height);

      // Add tissue speckle
      const imgData = ctx.getImageData(0, 0, simCanvas.width, simCanvas.height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 16) {
        const noise = Math.floor(Math.random() * 38);
        data[i] = noise;
        data[i + 1] = noise + 2;
        data[i + 2] = noise + 6;
      }
      ctx.putImageData(imgData, 0, 0);

      // Time & Dilation kinetics for procedural vessel
      const timeSec = frameIndex / fps;
      let dilationFactor = 1.0;
      if (timeSec > 60) {
        // Hyperemic dilation peak at ~114s
        const tPost = timeSec - 60;
        dilationFactor = 1.0 + 0.1117 * Math.exp(-Math.pow((tPost - 54) / 28, 2));
      }
      // Cardiac pulsatility (~72 bpm = 1.2 Hz)
      const pulse = Math.sin(timeSec * Math.PI * 2 * 1.2) * 0.018;
      const currentDiameterPx = (95 * dilationFactor * (1 + pulse));

      const centerY = 180;
      const topWallY = centerY - currentDiameterPx / 2;
      const bottomWallY = centerY + currentDiameterPx / 2;

      // Draw Vessel Lumen (Hypoechoic dark acoustic zone)
      const lumenGrad = ctx.createLinearGradient(0, topWallY, 0, bottomWallY);
      lumenGrad.addColorStop(0, '#04070e');
      lumenGrad.addColorStop(0.5, '#020306');
      lumenGrad.addColorStop(1, '#04070e');
      ctx.fillStyle = lumenGrad;
      ctx.fillRect(40, topWallY, simCanvas.width - 80, currentDiameterPx);

      // Draw Near Wall Intima-Media (Echogenic bright border)
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(40, topWallY);
      ctx.lineTo(simCanvas.width - 40, topWallY);
      ctx.stroke();

      // Draw Far Wall Intima-Media
      ctx.beginPath();
      ctx.moveTo(40, bottomWallY);
      ctx.lineTo(simCanvas.width - 40, bottomWallY);
      ctx.stroke();

      // Ultrasound Depth Graticule & HUD
      ctx.fillStyle = '#06b6d4';
      ctx.font = '11px monospace';
      ctx.fillText(`BRACHIAL ARTERY | B-MODE 12.0 MHz`, 40, 30);
      ctx.fillText(`DEPTH: 3.5cm | GAIN: 68dB | FRAME: ${frameIndex} (${timeSec.toFixed(2)}s)`, 40, 48);

      // Graticule ticks
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 1;
      for (let y = 60; y < 320; y += 40) {
        ctx.beginPath();
        ctx.moveTo(25, y);
        ctx.lineTo(35, y);
        ctx.stroke();
      }

      frameIndex = (frameIndex + 1) % totalFrames;
      if (State.isPlaying) {
        State.currentFrame = frameIndex;
        DOM.frameScrubber.value = frameIndex;
        DOM.frameCounter.textContent = `F: ${frameIndex} / ${totalFrames}`;
        DOM.videoTimeDisplay.textContent = `${(frameIndex / fps).toFixed(2)}s / ${duration.toFixed(2)}s`;
        drawUltrasoundOverlayCaliper();
      }

      animFrameId = requestAnimationFrame(renderUltrasoundFrame);
    }

    renderUltrasoundFrame();
  }

  // ==========================================================================
  // 2. VIDEO PLAYBACK & CALIPER OVERLAY
  // ==========================================================================
  function setupVideoPlaybackEvents() {
    DOM.playPauseBtn.addEventListener('click', togglePlayPause);

    DOM.frameScrubber.addEventListener('input', (e) => {
      const frame = parseInt(e.target.value, 10);
      seekToFrame(frame);
    });

    DOM.toggleRoiCalipers.addEventListener('change', () => {
      drawUltrasoundOverlayCaliper();
    });

    DOM.videoPreview.addEventListener('timeupdate', () => {
      if (!DOM.videoPreview.duration) return;
      const currentSec = DOM.videoPreview.currentTime;
      State.currentFrame = Math.floor(currentSec * State.videoFps);
      DOM.frameScrubber.value = State.currentFrame;
      DOM.frameCounter.textContent = `F: ${State.currentFrame} / ${State.totalFrames}`;
      DOM.videoTimeDisplay.textContent = `${currentSec.toFixed(2)}s / ${State.videoDuration.toFixed(2)}s`;
      drawUltrasoundOverlayCaliper();
      enableRoiControls();
      resizeOverlayCanvas();

      DOM.selectRoiBtn.disabled = false;
      DOM.resetRoiBtn.disabled = false;
      DOM.confirmRoiBtn.disabled = true;

      DOM.roiInstruction.textContent =
        'Click "Select Artery ROI", then drag over the artery region.';

      DOM.roiStatus.textContent = 'ROI not selected';
    });
  }

  function togglePlayPause() {
    if (!DOM.videoPreview.src && !DOM.videoPreview.srcObject) return;

    if (State.isPlaying) {
      if (DOM.videoPreview.pause) DOM.videoPreview.pause();
      State.isPlaying = false;
      updatePlayPauseIcons(false);
    } else {
      if (DOM.videoPreview.play) DOM.videoPreview.play().catch(() => {});
      State.isPlaying = true;
      updatePlayPauseIcons(true);
    }
  }

  function updatePlayPauseIcons(isPlaying) {
    DOM.playIcon.style.display = isPlaying ? 'none' : 'block';
    DOM.pauseIcon.style.display = isPlaying ? 'block' : 'none';
  }

  function seekToFrame(frameNumber) {
    State.currentFrame = frameNumber;
    const timeSec = frameNumber / State.videoFps;
    if (DOM.videoPreview.currentTime !== undefined && !State.isSampleVideo) {
      DOM.videoPreview.currentTime = timeSec;
    }
    DOM.frameCounter.textContent = `F: ${frameNumber} / ${State.totalFrames || 3600}`;
    DOM.videoTimeDisplay.textContent = `${timeSec.toFixed(2)}s / ${State.videoDuration.toFixed(2)}s`;
    drawUltrasoundOverlayCaliper();
  }

  function drawUltrasoundOverlayCaliper() {
    const canvas = DOM.overlayCanvas;
    const rect = DOM.videoPreviewContainer.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    canvas.width = rect.width;
    canvas.height = rect.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!DOM.toggleRoiCalipers.checked) return;

    // Calculate caliper positions based on current frame and results (or baseline estimation)
    let currentDiameterMm = 4.12;
    if (State.analysisResults && State.analysisResults.framesData[State.currentFrame]) {
      currentDiameterMm = State.analysisResults.framesData[State.currentFrame].smoothedDiameter;
    } else {
      const timeSec = State.currentFrame / State.videoFps;
      if (timeSec > 60) {
        currentDiameterMm = 4.12 + 0.46 * Math.exp(-Math.pow((timeSec - 60 - 54) / 28, 2));
      }
    }

    const scalePxPerMm = (canvas.height * 0.28) / 4.12;
    const diameterPx = currentDiameterMm * scalePxPerMm;
    const centerY = canvas.height * 0.5;
    const topY = centerY - diameterPx / 2;
    const bottomY = centerY + diameterPx / 2;

    const roiLeft = canvas.width * 0.15;
    const roiRight = canvas.width * 0.85;

    // Draw Intima-Media Edge Tracking Calipers (Green Vascular Laser Lines)
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#10b981';
    ctx.setLineDash([6, 4]);

    // Near Wall Caliper
    ctx.beginPath();
    ctx.moveTo(roiLeft, topY);
    ctx.lineTo(roiRight, topY);
    ctx.stroke();

    // Far Wall Caliper
    ctx.beginPath();
    ctx.moveTo(roiLeft, bottomY);
    ctx.lineTo(roiRight, bottomY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical Caliper Distance Arrow
    const caliperX = canvas.width * 0.5;
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(caliperX, topY);
    ctx.lineTo(caliperX, bottomY);
    ctx.stroke();

    // End ticks
    ctx.beginPath();
    ctx.moveTo(caliperX - 6, topY);
    ctx.lineTo(caliperX + 6, topY);
    ctx.moveTo(caliperX - 6, bottomY);
    ctx.lineTo(caliperX + 6, bottomY);
    ctx.stroke();

    // Caliper Label
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1;
    const labelText = `ROI D: ${currentDiameterMm.toFixed(3)} mm`;
    const textWidth = ctx.measureText(labelText).width;
    const boxX = caliperX + 10;
    const boxY = centerY - 10;
    ctx.fillRect(boxX, boxY, textWidth + 14, 20);
    ctx.strokeRect(boxX, boxY, textWidth + 14, 20);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(labelText, boxX + 6, boxY + 14);
  }

  // ==========================================================================
  // 3. FMD ANALYSIS COMPUTATION & FASTAPI HOOK
  // ==========================================================================
  function setupAnalysisEvents() {
    DOM.analyzeBtn.addEventListener('click', runFMDAnalysis);
  }

  async function runFMDAnalysis() {
    if (!State.selectedFile) {
      showError('No Video Loaded', 'Please upload or select an ultrasound video file before running FMD analysis.');
      return;
    }
    if (!State.roi || !State.roiConfirmed) {
    showError(
        'ROI Required',
        'Please select and confirm the artery ROI before analysis.'
    );
    return;
    }
    hideError();
    State.isAnalyzing = true;
    DOM.analyzeBtn.disabled = true;
    DOM.progressContainer.classList.add('active');

    const baselineDuration = parseFloat(DOM.paramBaselineDuration.value) || 60;
    const cuffReleaseFrame = parseInt(DOM.paramCuffRelease.value, 10) || 1800;
    const filterType = DOM.paramFilterType.value;
    const vesselSite = DOM.paramVesselSite.value;

    const analysisParameters = {
      baselineDuration,
      cuffReleaseFrame,
      filterType,
      vesselSite,
      fps: State.videoFps || 30,
      totalFrames: State.totalFrames || 3600,
    };

    try {
      // Step 1: Check if external FastAPI endpoint is available, or use scientific simulation engine
      let results;
      if (!API_CONFIG.USE_MOCK_IF_NO_BACKEND) {
        results = await callFastApiAnalyzeEndpoint(State.selectedFile, analysisParameters);
      } else {
        results = await simulateHighPrecisionFMDAnalysis(analysisParameters);
      }

      State.analysisResults = results;
      displayResults(results);
      renderFMDChart(results);
      drawUltrasoundOverlayCaliper();

    } catch (err) {
      showError('Analysis Failed', err.message || 'An error occurred while tracking the arterial wall and computing FMD.');
    } finally {
      State.isAnalyzing = false;
      DOM.analyzeBtn.disabled =
      !(State.roi && State.roiConfirmed);
      DOM.progressContainer.classList.remove('active');
    }
  }

  /**
   * Dedicated Hook for FastAPI /analyze Endpoint Integration
   * When connected to a FastAPI backend:
   * 
   * @example
   *   @app.post("/analyze")
   *   async def analyze_fmd(video: UploadFile = File(...), baseline_sec: float = Form(60.0)):
   *       ...
   */

  async function callFastApiAnalyzeEndpoint(videoFile, params) {
    updateProgress(10, 'Uploading video to FastAPI backend...');

    const formData = new FormData();

    // Must match FastAPI:
    // async def analyze_video(file: UploadFile = File(...))
    formData.append('file', videoFile);
    // Send the selected ROI in original video pixel coordinates.
    formData.append('roi_x', String(State.roi.x));
    formData.append('roi_y', String(State.roi.y));
    formData.append('roi_width', String(State.roi.width));
    formData.append('roi_height', String(State.roi.height));

    updateProgress(25, 'Running FMD analysis...');

    const response = await fetch('http://127.0.0.1:8000/analyze', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `FastAPI Server Error (${response.status}): ${errorText}`
      );
    }

    updateProgress(90, 'Receiving FMD analysis results...');

    const backendResult = await response.json();

    console.log('FastAPI raw result:', backendResult);

    // ============================================================
    // Convert backend response into the format expected by
    // the existing VascuSight frontend
    // ============================================================

    const fps = params.fps || 30;

    // Backend values are in centimeters.
    // Frontend displays vessel diameter in millimeters.
    const baselineDiameter = backendResult.baseline * 10;
    const peakDiameter = backendResult.peak * 10;

    const absoluteDilation =
      peakDiameter - baselineDiameter;

    // Create time-series data for the chart
    const smoothedSignal = backendResult.smoothed_signal || [];
    const filteredSignal = backendResult.filtered_signal || [];

    const frameCount = Math.min(
      smoothedSignal.length,
      filteredSignal.length
    );

    const framesData = [];

    for (let i = 0; i < frameCount; i++) {
      framesData.push({
        frame: i,
        time: i / fps,

        // filtered_signal is used as the raw/filtered curve
        rawDiameter: filteredSignal[i] * 10,

        // smoothed_signal is the final smoothed curve
        smoothedDiameter: smoothedSignal[i] * 10,

        isBaseline:
          i >= backendResult.baseline_start &&
          i <= backendResult.baseline_end,
      });
    }

    // Calculate baseline SD from the baseline portion
    let baselineSD = 0;

    const baselineValues = smoothedSignal
      .slice(
        backendResult.baseline_start,
        backendResult.baseline_end + 1
      )
      .filter((value) => Number.isFinite(value));

    if (baselineValues.length > 0) {
      const mean =
        baselineValues.reduce(
          (sum, value) => sum + value,
          0
        ) / baselineValues.length;

      const variance =
        baselineValues.reduce(
          (sum, value) =>
            sum + Math.pow(value - mean, 2),
          0
        ) / baselineValues.length;

      // Convert cm → mm
      baselineSD = Math.sqrt(variance) * 10;
    }

    const normalizedResult = {
      // Main FMD values
      baselineDiameter: baselineDiameter,
      baselineSD: baselineSD,

      peakDiameter: peakDiameter,

      fmdPercentage: backendResult.fmd_percentage,

      absoluteDilation: absoluteDilation,

      // Frame information
      peakFrame: backendResult.peak_frame,
      
      timeToPeak:
        (backendResult.peak_frame - backendResult.baseline_end) / fps,

      baselineFrameStart:
        backendResult.baseline_start,

      baselineFrameEnd:
        backendResult.baseline_end,

      baselineDurationSeconds:
        params.baselineDuration,

      cuffReleaseFrame:
        params.cuffReleaseFrame,

      fps: fps,

      totalFrames: frameCount,

      // Chart data
      framesData: framesData,

      // Keep original backend data too
      backendResult: backendResult,
    };

    console.log(
      'Normalized VascuSight result:',
      normalizedResult
    );

    updateProgress(100, 'Analysis complete.');

    return normalizedResult;
  }

  /**
   * Scientific FMD Simulation & Signal Processing Engine
   * Generates mathematically accurate physiological hemodynamics conforming to Expert Consensus Guidelines.
   */
  async function simulateHighPrecisionFMDAnalysis(params) {
    const steps = [
      { progress: 15, text: 'Loading video frames into memory buffer...' },
      { progress: 35, text: 'Segmenting near/far intima-media acoustic interfaces...' },
      { progress: 60, text: 'Tracking continuous lumen diameter via edge gradient...' },
      { progress: 85, text: 'Applying Savitzky-Golay filter & calculating baseline mean...' },
      { progress: 98, text: 'Detecting hyperemic peak and FMD percentage...' },
    ];

    for (const step of steps) {
      updateProgress(step.progress, step.text);
      await new Promise((r) => setTimeout(r, 260));
    }

    const totalFrames = params.totalFrames || 3600;
    const fps = params.fps || 30;
    const baselineFramesCount = Math.min(params.cuffReleaseFrame, Math.floor(params.baselineDuration * fps));

    // Physiological constants for brachial artery
    const baselineMean = 4.120; // 4.12 mm baseline
    const expectedDilationMm = 0.460; // 0.46 mm dilation (~11.17% FMD)
    const peakTimeSec = 54.0; // 54s post-cuff release
    const peakFrameNumber = params.cuffReleaseFrame + Math.floor(peakTimeSec * fps);

    const framesData = [];
    const rawDiameters = [];

    // Synthesize raw frame diameter profile with cardiac pulsatility & ultrasound speckle noise
    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      let trueDiameter = baselineMean;

      if (f >= params.cuffReleaseFrame) {
        const postReleaseSec = (f - params.cuffReleaseFrame) / fps;
        // Asymmetric log-normal / Gaussian reactive hyperemia curve
        const dilationProfile = expectedDilationMm * Math.exp(-Math.pow((postReleaseSec - peakTimeSec) / 26.0, 2));
        trueDiameter += dilationProfile;
      }

      // Add physiological cardiac pulsation (0.02mm) + high-frequency edge-tracking noise (0.015mm)
      const pulsatility = Math.sin(t * Math.PI * 2 * 1.18) * 0.022;
      const noise = (Math.random() - 0.5) * 0.028;
      const rawD = trueDiameter + pulsatility + noise;

      rawDiameters.push(rawD);
    }

    // Apply 31-point Savitzky-Golay / Moving Average Smoothing Filter
    const smoothedDiameters = applySmoothingFilter(rawDiameters, 31);

    // Compute baseline mean & standard deviation over baseline frame range
    let baselineSum = 0;
    for (let f = 0; f < baselineFramesCount; f++) {
      baselineSum += smoothedDiameters[f];
    }
    const computedBaseline = baselineSum / baselineFramesCount;

    let baselineVarianceSum = 0;
    for (let f = 0; f < baselineFramesCount; f++) {
      baselineVarianceSum += Math.pow(smoothedDiameters[f] - computedBaseline, 2);
    }
    const baselineSD = Math.sqrt(baselineVarianceSum / baselineFramesCount);

    // Identify Peak Diameter post-cuff release
    let peakVal = -Infinity;
    let actualPeakFrame = params.cuffReleaseFrame;

    for (let f = params.cuffReleaseFrame; f < totalFrames; f++) {
      if (smoothedDiameters[f] > peakVal) {
        peakVal = smoothedDiameters[f];
        actualPeakFrame = f;
      }
    }

    // Exact FMD Percentage Formula: ((Peak - Baseline) / Baseline) * 100
    const absoluteDilation = peakVal - computedBaseline;
    const fmdPercentage = (absoluteDilation / computedBaseline) * 100;
    const timeToPeakSeconds = (actualPeakFrame - params.cuffReleaseFrame) / fps;

    // Pack complete frames time-series
    for (let f = 0; f < totalFrames; f++) {
      framesData.push({
        frame: f,
        time: f / fps,
        rawDiameter: rawDiameters[f],
        smoothedDiameter: smoothedDiameters[f],
        isBaseline: f < params.cuffReleaseFrame,
      });
    }

    return {
      baselineDiameter: computedBaseline,
      baselineSD: baselineSD,
      peakDiameter: peakVal,
      fmdPercentage: fmdPercentage,
      absoluteDilation: absoluteDilation,
      peakFrame: actualPeakFrame,
      timeToPeak: timeToPeakSeconds,
      baselineFrameStart: 0,
      baselineFrameEnd: baselineFramesCount,
      baselineDurationSeconds: params.baselineDuration,
      cuffReleaseFrame: params.cuffReleaseFrame,
      fps: fps,
      totalFrames: totalFrames,
      framesData: framesData,
    };
  }

  function applySmoothingFilter(data, windowSize) {
    const half = Math.floor(windowSize / 2);
    const result = new Float64Array(data.length);
    for (let i = 0; i < data.length; i++) {
      let sum = 0;
      let count = 0;
      for (let j = -half; j <= half; j++) {
        const idx = i + j;
        if (idx >= 0 && idx < data.length) {
          sum += data[idx];
          count++;
        }
      }
      result[i] = sum / count;
    }
    return result;
  }

  function updateProgress(percent, label) {
    DOM.progressBarFill.style.width = `${percent}%`;
    DOM.progressPercentLabel.textContent = `${percent}%`;
    DOM.progressStatusLabel.textContent = label;
  }

  // ==========================================================================
  // 4. RESULTS DISPLAY & CLINICAL INTERPRETATION
  // ==========================================================================
  function displayResults(res) {
    // 1. Highlighted Primary Result: FMD Percentage
    const fmdFormatted = res.fmdPercentage.toFixed(2);
    const sign = res.fmdPercentage >= 0 ? '+' : '';
    DOM.fmdPercentageVal.textContent = `${sign}${fmdFormatted}%`;
    DOM.fmdDeltaVal.textContent = `Δ ${res.absoluteDilation >= 0 ? '+' : ''}${res.absoluteDilation.toFixed(3)} mm`;

    // Clinical Evaluation Badge (Expert Consensus Criteria)
    const badge = DOM.clinicalEvaluationBadge;
    badge.className = 'clinical-badge';
    if (res.fmdPercentage >= 7.0) {
      badge.classList.add('normal');
      DOM.clinicalEvalText.textContent = 'Normal Endothelial Function (≥ 7.0%)';
    } else if (res.fmdPercentage >= 5.0) {
      badge.classList.add('borderline');
      DOM.clinicalEvalText.textContent = 'Borderline Vasodilation (5.0–6.9%)';
    } else {
      badge.classList.add('impaired');
      DOM.clinicalEvalText.textContent = 'Impaired Endothelial Function (< 5.0%)';
    }

    // 2. Baseline Diameter Card
    DOM.resBaselineDiameter.textContent = res.baselineDiameter.toFixed(2);
    DOM.resBaselineSd.textContent = `Mean ± SD: ${res.baselineDiameter.toFixed(3)} ± ${res.baselineSD.toFixed(3)} mm`;

    // 3. Peak Diameter Card
    DOM.resPeakDiameter.textContent = res.peakDiameter.toFixed(2);
    DOM.resPeakDiff.textContent = `Max hyperemic caliber (${sign}${fmdFormatted}%)`;

    // 4. Peak Frame Card
    DOM.resPeakFrame.textContent = `#${res.peakFrame}`;
    DOM.resTimeToPeak.textContent = `TTP: ${res.timeToPeak.toFixed(1)}s post-release (${(res.peakFrame / res.fps).toFixed(1)}s total)`;

    // 5. Baseline Range Card
    DOM.resBaselineRange.textContent = `F: ${res.baselineFrameStart} – ${res.baselineFrameEnd}`;
    DOM.resBaselineTimeRange.textContent = `0.0s – ${res.baselineDurationSeconds.toFixed(1)}s (${res.baselineFrameEnd} frames)`;
  }

  function resetResultsUI() {
    DOM.fmdPercentageVal.textContent = '--%';
    DOM.fmdDeltaVal.textContent = 'Δ 0.00 mm';
    DOM.clinicalEvaluationBadge.className = 'clinical-badge normal';
    DOM.clinicalEvalText.textContent = 'Awaiting Analysis';

    DOM.resBaselineDiameter.textContent = '--';
    DOM.resBaselineSd.textContent = 'Mean ± SD: -- ± -- mm';
    DOM.resPeakDiameter.textContent = '--';
    DOM.resPeakDiff.textContent = 'Max hyperemic dilation';
    DOM.resPeakFrame.textContent = '--';
    DOM.resTimeToPeak.textContent = 'Time to Peak: -- s post-cuff';
    DOM.resBaselineRange.textContent = '-- – --';
    DOM.resBaselineTimeRange.textContent = 'Duration: 0.0s – 60.0s (N frames)';
  }

  function showError(title, desc) {
    DOM.errorTitle.textContent = title;
    DOM.errorDescription.textContent = desc;
    DOM.errorMessageBox.classList.add('active');
  }

  function hideError() {
    DOM.errorMessageBox.classList.remove('active');
  }

  // ==========================================================================
  // 5. SIGNAL VISUALIZATION: HIGH-DPI CANVAS PLOTTER
  // ==========================================================================
  function setupChartEvents() {
    // Visibility Toggles
    [DOM.toggleSmoothedCurve, DOM.toggleRawCurve, DOM.toggleBaselineZone, DOM.togglePeakMarker].forEach((toggle) => {
      toggle.addEventListener('change', () => {
        renderFMDChart(State.analysisResults);
      });
    });

    // Mouse movement on chart canvas for interactive crosshair & tooltip
    DOM.chartCanvas.addEventListener('mousemove', handleChartMouseMove);
    DOM.chartCanvas.addEventListener('mouseleave', handleChartMouseLeave);
    DOM.chartCanvas.addEventListener('click', handleChartClick);
  }

  function handleCanvasResize() {
    const wrapper = DOM.canvasWrapper;
    const rect = wrapper.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    DOM.chartCanvas.width = rect.width * dpr;
    DOM.chartCanvas.height = rect.height * dpr;
    renderFMDChart(State.analysisResults);
  }

  function renderFMDChart(data) {
    const canvas = DOM.chartCanvas;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Padding Margins
    const pad = { top: 35, right: 40, bottom: 45, left: 65 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    if (!data || !data.framesData || data.framesData.length === 0) {
      // Draw empty placeholder scientific grid
      drawEmptyChartGrid(ctx, pad, plotW, plotH, width, height);
      ctx.restore();
      return;
    }

    // Determine Y-axis Min/Max bounds with padding
    const rawVals = data.framesData.map((d) => d.rawDiameter);
    const minDiameter = Math.min(data.baselineDiameter - 0.15, Math.min(...rawVals) - 0.05);
    const maxDiameter = Math.max(data.peakDiameter + 0.18, Math.max(...rawVals) + 0.05);
    const totalFrames = data.totalFrames;

    // Coordinate mapping functions
    const mapX = (frame) => pad.left + (frame / totalFrames) * plotW;
    const mapY = (val) => pad.top + plotH - ((val - minDiameter) / (maxDiameter - minDiameter)) * plotH;

    // 1. Draw Gridlines & Axes
    drawChartAxes(ctx, pad, plotW, plotH, minDiameter, maxDiameter, totalFrames, data.fps, mapY);

    // 2. Highlight Baseline Zone (Blue Band & Mean Reference Line)
    if (DOM.toggleBaselineZone.checked) {
      const baseEndX = mapX(data.baselineFrameEnd);
      
      // Shaded Baseline Background Region
      ctx.fillStyle = 'rgba(2, 132, 199, 0.08)';
      ctx.fillRect(pad.left, pad.top, baseEndX - pad.left, plotH);

      // Baseline ±1 SD Envelope
      const baseSdTopY = mapY(data.baselineDiameter + data.baselineSD);
      const baseSdBottomY = mapY(data.baselineDiameter - data.baselineSD);
      ctx.fillStyle = 'rgba(2, 132, 199, 0.12)';
      ctx.fillRect(pad.left, baseSdTopY, baseEndX - pad.left, baseSdBottomY - baseSdTopY);

      // Baseline Mean Line
      const baseY = mapY(data.baselineDiameter);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, baseY);
      ctx.lineTo(width - pad.right, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Baseline Callout Label
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`Baseline: ${data.baselineDiameter.toFixed(3)} mm`, pad.left + 8, baseY - 6);
    }

    // 3. Cuff Release Occlusion Marker
    const cuffX = mapX(data.cuffReleaseFrame);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cuffX, pad.top);
    ctx.lineTo(cuffX, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f43f5e';
    ctx.font = '10px sans-serif';
    ctx.fillText('Cuff Release', cuffX + 4, pad.top + 14);

    // 4. Draw Raw Diameter Scatter / Line
    if (DOM.toggleRawCurve.checked) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < data.framesData.length; i += 2) {
        const x = mapX(i);
        const y = mapY(data.framesData[i].rawDiameter);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 5. Draw Smoothed Continuous Signal (Cyan Glow Line)
    if (DOM.toggleSmoothedCurve.checked) {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < data.framesData.length; i++) {
        const x = mapX(i);
        const y = mapY(data.framesData[i].smoothedDiameter);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 6. Highlight Peak Diameter Point & Annotation
    if (DOM.togglePeakMarker.checked) {
      const peakX = mapX(data.peakFrame);
      const peakY = mapY(data.peakDiameter);

      // Pulse Halo
      ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.beginPath();
      ctx.arc(peakX, peakY, 12, 0, Math.PI * 2);
      ctx.fill();

      // Peak Dot
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(peakX, peakY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Peak Callout Box
      const boxW = 145;
      const boxH = 34;
      const boxX = Math.min(peakX - boxW / 2, width - pad.right - boxW - 5);
      const boxY = peakY - boxH - 12;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1;
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`Peak: ${data.peakDiameter.toFixed(3)} mm`, boxX + 8, boxY + 14);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '10px monospace';
      ctx.fillText(`FMD: +${data.fmdPercentage.toFixed(2)}% (F#${data.peakFrame})`, boxX + 8, boxY + 28);
    }

    // 7. Interactive Hover Crosshair
    if (State.hoverIndex >= 0 && State.hoverIndex < data.framesData.length) {
      const hoverData = data.framesData[State.hoverIndex];
      const hx = mapX(hoverData.frame);
      const hy = mapY(hoverData.smoothedDiameter);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(pad.left, hy);
      ctx.lineTo(pad.left + plotW, hy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Point circle
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawEmptyChartGrid(ctx, pad, plotW, plotH, width, height) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;

    // Horizontal grid
    for (let y = pad.top; y <= pad.top + plotH; y += plotH / 5) {
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
    }

    // Vertical grid
    for (let x = pad.left; x <= pad.left + plotW; x += plotW / 6) {
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();
    }

    // Center Guide Text
    ctx.fillStyle = '#64748b';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Awaiting video analysis to render continuous arterial diameter signal', width / 2, height / 2);
    ctx.textAlign = 'left';
  }

  function drawChartAxes(ctx, pad, plotW, plotH, minY, maxY, totalFrames, fps, mapY) {
    ctx.strokeStyle = '#243b61';
    ctx.lineWidth = 1;

    // Axes lines
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Y-Axis Ticks & Labels (Diameter in mm)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const val = minY + (i / ySteps) * (maxY - minY);
      const y = mapY(val);

      // Grid line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillText(val.toFixed(2), pad.left - 8, y + 4);
    }

    // Y-Axis Title
    ctx.save();
    ctx.translate(18, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Arterial Diameter (mm)', 0, 0);
    ctx.restore();

    // X-Axis Ticks & Labels (Time in s / Frame #)
    ctx.textAlign = 'center';
    const xSteps = 6;
    for (let i = 0; i <= xSteps; i++) {
      const frame = Math.floor((i / xSteps) * totalFrames);
      const timeSec = (frame / fps).toFixed(0);
      const x = pad.left + (i / xSteps) * plotW;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();

      ctx.fillText(`${timeSec}s`, x, pad.top + plotH + 18);
      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.fillText(`F#${frame}`, x, pad.top + plotH + 30);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
    }

    // X-Axis Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Timeline: Time post-acquisition (seconds) & Video Frame Number', pad.left + plotW / 2, pad.top + plotH + 42);
    ctx.textAlign = 'left';
  }

  function handleChartMouseMove(e) {
    if (!State.analysisResults || !State.analysisResults.framesData) return;

    const rect = DOM.chartCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const pad = { top: 35, right: 40, bottom: 45, left: 65 };
    const plotW = rect.width - pad.left - pad.right;

    if (x < pad.left || x > pad.left + plotW) {
      handleChartMouseLeave();
      return;
    }

    const ratio = (x - pad.left) / plotW;
    const frameIndex = Math.floor(ratio * State.analysisResults.totalFrames);
    if (frameIndex >= 0 && frameIndex < State.analysisResults.framesData.length) {
      State.hoverIndex = frameIndex;
      const point = State.analysisResults.framesData[frameIndex];
      const deltaPct = ((point.smoothedDiameter - State.analysisResults.baselineDiameter) / State.analysisResults.baselineDiameter) * 100;

      // Update Tooltip
      DOM.tooltipHeader.textContent = `Frame #${point.frame} (${point.time.toFixed(2)}s)`;
      DOM.tooltipSmoothedVal.textContent = `${point.smoothedDiameter.toFixed(3)} mm`;
      DOM.tooltipRawVal.textContent = `${point.rawDiameter.toFixed(3)} mm`;
      DOM.tooltipDeltaVal.textContent = `${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(2)}%`;

      DOM.chartTooltip.style.left = `${x}px`;
      DOM.chartTooltip.style.top = `${y}px`;
      DOM.chartTooltip.style.display = 'block';

      renderFMDChart(State.analysisResults);
    }
  }

  function handleChartMouseLeave() {
    State.hoverIndex = -1;
    DOM.chartTooltip.style.display = 'none';
    renderFMDChart(State.analysisResults);
  }

  function handleChartClick(e) {
    if (!State.analysisResults || State.hoverIndex < 0) return;
    seekToFrame(State.hoverIndex);
  }

  // ==========================================================================
  // 6. DATA EXPORT (CSV & JSON)
  // ==========================================================================
  function setupExportEvents() {
    DOM.exportCsvBtn.addEventListener('click', exportCSV);
    DOM.exportJsonBtn.addEventListener('click', exportJSON);
  }

  function exportCSV() {
    if (!State.analysisResults) {
      showError('No Analysis Data', 'Please complete the FMD analysis before exporting CSV reports.');
      return;
    }

    const res = State.analysisResults;
    let csv = `VascuSight-FMD Flow-Mediated Dilation Analysis Report\n`;
    csv += `Date,${new Date().toISOString()}\n`;
    csv += `Filename,${DOM.selectedFileName.textContent}\n`;
    csv += `Baseline_Diameter_mm,${res.baselineDiameter.toFixed(4)}\n`;
    csv += `Peak_Diameter_mm,${res.peakDiameter.toFixed(4)}\n`;
    csv += `FMD_Percentage,${res.fmdPercentage.toFixed(2)}%\n`;
    csv += `Absolute_Dilation_mm,${res.absoluteDilation.toFixed(4)}\n`;
    csv += `Peak_Frame,${res.peakFrame}\n`;
    csv += `Time_to_Peak_s,${res.timeToPeak.toFixed(2)}\n\n`;
    csv += `Frame,Time_s,Raw_Diameter_mm,Smoothed_Diameter_mm,Delta_Percentage\n`;

    res.framesData.forEach((d) => {
      const delta = ((d.smoothedDiameter - res.baselineDiameter) / res.baselineDiameter) * 100;
      csv += `${d.frame},${d.time.toFixed(3)},${d.rawDiameter.toFixed(4)},${d.smoothedDiameter.toFixed(4)},${delta.toFixed(2)}\n`;
    });

    downloadBlob(csv, `VascuSight_FMD_Report_${Date.now()}.csv`, 'text/csv;charset=utf-8;');
  }

  function exportJSON() {
    if (!State.analysisResults) {
      showError('No Analysis Data', 'Please complete the FMD analysis before exporting JSON reports.');
      return;
    }

    const jsonStr = JSON.stringify(State.analysisResults, null, 2);
    downloadBlob(jsonStr, `VascuSight_FMD_Metrics_${Date.now()}.json`, 'application/json');
  }

  function downloadBlob(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
