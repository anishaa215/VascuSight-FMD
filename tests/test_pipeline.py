
from pathlib import Path

import pytest

from backend.core.analyzer import FMDAnalyzer


PROJECT_ROOT = Path(__file__).resolve().parents[1]
VIDEO_PATH = PROJECT_ROOT / "test_data" / "Demo_FMD.mov"

ROI = (400, 210, 114, 56)
PX_TO_CM = 0.011049723756906077


@pytest.mark.skipif(
    not VIDEO_PATH.exists(),
    reason="Test ultrasound video is not available",
)
def test_fmd_analysis_returns_valid_results():
    analyzer = FMDAnalyzer()

    result = analyzer.process_video(
        video_path=str(VIDEO_PATH),
        roi=ROI,
        px_to_cm=PX_TO_CM,
    )

    assert result is not None
    assert result["baseline"] > 0
    assert result["peak"] > 0
    assert result["fmd_percentage"] is not None
    assert result["baseline_start"] <= result["baseline_end"]
    assert result["peak_frame"] >= 0
