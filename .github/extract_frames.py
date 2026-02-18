import cv2
import os
import sys

def extract_frames(video_path, output_dir, frame_interval=30):
    """Extract frames from video at specified intervals"""
    if not os.path.exists(video_path):
        print(f"Video file not found: {video_path}")
        return
    
    vid = cv2.VideoCapture(video_path)
    if not vid.isOpened():
        print(f"Error opening video: {video_path}")
        return
    
    os.makedirs(output_dir, exist_ok=True)
    
    frame_count = 0
    saved_count = 0
    
    base_name = os.path.splitext(os.path.basename(video_path))[0]
    
    while True:
        ret, frame = vid.read()
        if not ret:
            break
        
        if frame_count % frame_interval == 0:
            output_path = os.path.join(output_dir, f"{base_name}_frame_{frame_count:04d}.png")
            cv2.imwrite(output_path, frame)
            saved_count += 1
            print(f"Saved frame {frame_count}: {output_path}")
        
        frame_count += 1
    
    vid.release()
    print(f"Extracted {saved_count} frames from {frame_count} total frames")

if __name__ == "__main__":
    video1 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-16-19_1.MP4"
    video2 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-15-35_1.MP4"
    output_dir = r"c:\Users\amiar\Downloads\extracted_frames"
    
    print("Extracting frames from first video...")
    extract_frames(video1, output_dir, frame_interval=30)
    
    print("\nExtracting frames from second video...")
    extract_frames(video2, output_dir, frame_interval=30)
    
    print("\nDone!")
