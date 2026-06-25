import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search'


def search_youtube(query: str, max_results: int = 5) -> list[dict]:
    """
    Searches YouTube Data API v3 for educational videos.
    Returns a list of dicts with video metadata.
    """
    try:
        params = {
            'part':       'snippet',
            'q':          f"{query} tutorial lecture",
            'type':       'video',
            'maxResults': max_results,
            'key':        settings.YOUTUBE_API_KEY,
            'relevanceLanguage': 'en',
            'videoEmbeddable':   'true',
        }
        response = requests.get(YOUTUBE_SEARCH_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        results = []
        for item in data.get('items', []):
            video_id = item['id'].get('videoId', '')
            snippet  = item.get('snippet', {})
            if not video_id:
                continue
            results.append({
                'youtube_video_id': video_id,
                'title':            snippet.get('title', ''),
                'description':      snippet.get('description', ''),
                'thumbnail_url':    (
                    snippet.get('thumbnails', {})
                           .get('high', {})
                           .get('url', '')
                ),
                'channel_name':     snippet.get('channelTitle', ''),
                'link':             f"https://www.youtube.com/watch?v={video_id}",
            })
        return results

    except Exception as e:
        logger.error(f"YouTube search error: {e}")
        return []