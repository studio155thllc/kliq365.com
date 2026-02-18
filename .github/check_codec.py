import cv2
import struct

def fourcc_to_string(fourcc):
    """Convert FourCC code to string"""
    return struct.pack('>I', int(fourcc)).decode('ascii')

video1 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-16-19_1.MP4"
video2 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-15-35_1.MP4"

for video_path in [video1, video2]:
    cap = cv2.VideoCapture(video_path)
    fourcc_code = cap.get(cv2.CAP_PROP_FOURCC)
    fourcc_str = fourcc_to_string(fourcc_code)
    print(f"\n{video_path}:")
    print(f"  Codec (FourCC): {fourcc_str}")
    print(f"  FPS: {cap.get(cv2.CAP_PROP_FPS)}")
    print(f"  Frame count: {cap.get(cv2.CAP_PROP_FRAME_COUNT)}")
    print(f"  Width: {cap.get(cv2.CAP_PROP_FRAME_WIDTH)}")
    print(f"  Height: {cap.get(cv2.CAP_PROP_FRAME_HEIGHT)}")
    cap.release()
