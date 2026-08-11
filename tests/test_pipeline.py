from backend.core.analyzer import FMDAnalyzer


video_path = "test_data/Demo_FMD.mov"

roi = (400, 210, 114, 56)

px_to_cm = 0.011049723756906077


analyzer = FMDAnalyzer()

result = analyzer.process_video(
    video_path=video_path,
    roi=roi,
    px_to_cm=px_to_cm,
)

print("\n========== FMD RESULT ==========")

print(f"Baseline     : {result['baseline']:.4f} cm")
print(
    f"Baseline     : frames "
    f"{result['baseline_start']} - {result['baseline_end']}"
)
print(f"Peak         : {result['peak']:.4f} cm")
print(f"Peak frame   : {result['peak_frame']}")
print(f"FMD          : {result['fmd_percentage']:.2f}%")

print("================================")