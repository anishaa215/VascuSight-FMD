from backend.services.diameter_detector import calculate_all_diameters
from backend.services.filtering import filter_diameter


class FMDAnalyzer:
    """
    Main analysis engine for Flow-Mediated Dilation.
    """

    def process_video(self, video_path, roi):
        """
        Process an ultrasound video and return filtered diameter data.

        Parameters
        ----------
        video_path : str
            Path to the ultrasound video.
        roi : tuple
            Region of interest.

        Returns
        -------
        pd.DataFrame
            Filtered diameter measurements.
        """
        pass