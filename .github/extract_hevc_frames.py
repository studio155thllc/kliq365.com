import cv2
import os

def extract_hevc_frames(video_path, output_dir, frame_interval=10):
    """Extract frames from HEVC-encoded MP4 video"""
    if not os.path.exists(video_path):
        print(f"Video file not found: {video_path}")
        return
    
    # Open video with HEVC support
    vid = cv2.VideoCapture(video_path)
    if not vid.isOpened():
        print(f"Error opening video: {video_path}")
        return
    
    # Set backend to handle HEVC better
    vid.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'HEVC'))
    
    os.makedirs(output_dir, exist_ok=True)
    
    frame_count = 0
    saved_count = 0
    
    base_name = os.path.splitext(os.path.basename(video_path))[0]
    
    print(f"Extracting frames from {base_name}...")
    print(f"Total frames: {int(vid.get(cv2.CAP_PROP_FRAME_COUNT))}")
    print(f"FPS: {vid.get(cv2.CAP_PROP_FPS)}")
    
    while True:
        ret, frame = vid.read()
        if not ret:
            break
        
        # Extract every Nth frame, and also extract frames around key moments
        if frame_count % frame_interval == 0:
            output_path = os.path.join(output_dir, f"{base_name}_frame_{frame_count:04d}.png")
            cv2.imwrite(output_path, frame)
            saved_count += 1
        
        frame_count += 1
    
    vid.release()
    print(f"Extracted {saved_count} frames from {frame_count} total frames\n")

if __name__ == "__main__":
    video1 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-16-19_1.MP4"
    video2 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-15-35_1.MP4"
    output_dir = r"c:\Users\amiar\Downloads\extracted_hevc_frames"
    
    # Extract more frames (every 10 frames instead of 30)
    extract_hevc_frames(video1, output_dir, frame_interval=10)
    extract_hevc_frames(video2, output_dir, frame_interval=10)
    
    print("Done extracting HEVC frames!")
