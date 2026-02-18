import cv2
import os

def extract_key_frames(video_path, output_dir):
    """Extract frames at various intervals to find clearest face views"""
    if not os.path.exists(video_path):
        print(f"Video file not found: {video_path}")
        return
    
    vid = cv2.VideoCapture(video_path)
    if not vid.isOpened():
        print(f"Error opening video: {video_path}")
        return
    
    os.makedirs(output_dir, exist_ok=True)
    
    total_frames = int(vid.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = vid.get(cv2.CAP_PROP_FPS)
    
    base_name = os.path.splitext(os.path.basename(video_path))[0]
    
    print(f"\nExtracting key frames from {base_name}...")
    print(f"Total frames: {total_frames}, FPS: {fps}")
    
    # Extract frames at multiple intervals to catch different angles
    frame_numbers = []
    
    # Extract every 5 frames for more coverage
    for i in range(0, total_frames, 5):
        frame_numbers.append(i)
    
    # Also extract specific frames that might show face better
    # Middle sections often have clearer views
    mid_point = total_frames // 2
    for offset in [-20, -10, 0, 10, 20]:
        frame_numbers.append(mid_point + offset)
    
    frame_numbers = sorted(set(frame_numbers))
    saved_count = 0
    
    for frame_num in frame_numbers:
        vid.set(cv2.CAP_PROP_POS_FRAMES, frame_num)
        ret, frame = vid.read()
        
        if ret:
            output_path = os.path.join(output_dir, f"{base_name}_keyframe_{frame_num:04d}.png")
            cv2.imwrite(output_path, frame)
            saved_count += 1
    
    vid.release()
    print(f"Extracted {saved_count} key frames\n")

if __name__ == "__main__":
    video1 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-16-19_1.MP4"
    video2 = r"c:\Users\amiar\Downloads\ScreenRecording_02-09-2026 01-15-35_1.MP4"
    output_dir = r"c:\Users\amiar\Downloads\key_frames_analysis"
    
    extract_key_frames(video1, output_dir)
    extract_key_frames(video2, output_dir)
    
    print("Done extracting key frames for analysis!")
