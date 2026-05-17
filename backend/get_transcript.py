from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api.formatters import TextFormatter
import re
import sys

def get_video_id(url):
    """Extracts the YouTube video ID from various forms of YouTube URLs."""
    pattern = r'(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})'
    match = re.search(pattern, url)
    return match.group(1) if match else None

def get_transcript(video_url):
    video_id = get_video_id(video_url)
    if not video_id:
        print("Error: Could not extract video ID from URL.")
        return
    
    print(f"Fetching transcript for video ID: {video_id}...")
    try:
        # Fetch the transcript
        transcript = YouTubeTranscriptApi().fetch(video_id)
        
        # Format the transcript into a single plain text string
        formatter = TextFormatter()
        text_formatted = formatter.format_transcript(transcript)
        
        print("\n--- Transcript Preview ---\n")
        # Print first 500 characters as a preview
        print(text_formatted[:500] + ("..." if len(text_formatted) > 500 else ""))
        print("\n--------------------------\n")
        print(f"Total length: {len(text_formatted)} characters.")
        
        return text_formatted
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    # If a URL is passed as a command-line argument, use it; otherwise use a default
    if len(sys.argv) > 1:
        url = sys.argv[1]
    else:
        url = "https://www.youtube.com/watch?v=CwA10uc9SxY" # youtube video about tshirt
        print(f"No URL provided, using default: {url}")
        
    get_transcript(url)
