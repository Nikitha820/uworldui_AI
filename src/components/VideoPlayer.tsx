import { forwardRef, useImperativeHandle, useRef, useEffect, useState, useCallback } from 'react';
import { VideoProgressApi } from '../api/subjects';

export interface VideoPlayerRef {
  seekTo: (time: number) => void;
  play: () => void;
  pause: () => void;
  isPlaying: () => boolean;
  getCurrentTime: () => number;
  loadProgress: (timestamp: number) => void;
}

interface VideoPlayerProps {
  videoUrl?: string;
  className?: string;
  onTimeUpdate?: (currentTime: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  userId?: string;
  lessonId?: string;
  autoLoadProgress?: boolean;
  autoSaveProgress?: boolean;
}

const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(
  ({
    videoUrl,
    className = '',
    onTimeUpdate,
    onPlay,
    onPause,
    userId,
    lessonId,
    autoLoadProgress = true,
    autoSaveProgress = true
  }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isReady, setIsReady] = useState(false);
    const [player, setPlayer] = useState<any>(null);
    const [progressLoaded, setProgressLoaded] = useState(false);
    const lastSavedTime = useRef<number>(0);

    // Extract YouTube video ID from URL
    const getYouTubeVideoId = (url: string): string | null => {
      const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
      const match = url.match(regex);
      return match ? match[1] : null;
    };

    const videoId = videoUrl ? getYouTubeVideoId(videoUrl) : null;

    // Load saved progress from backend
    const loadSavedProgress = useCallback(async () => {
      if (!userId || !lessonId || !autoLoadProgress || progressLoaded) return;

      try {
        const progressList = await VideoProgressApi.getProgress(userId, lessonId);
        if (progressList.length > 0) {
          const savedTime = Number(progressList[0].videoTimestamp);
          console.log('📹 Loading saved video progress:', savedTime, 'seconds');

          // Seek to saved position if player is ready
          if (player && player.seekTo && savedTime > 0) {
            player.seekTo(savedTime, true);
          }
        }
        setProgressLoaded(true);
      } catch (error) {
        console.error('Failed to load video progress:', error);
        setProgressLoaded(true);
      }
    }, [userId, lessonId, autoLoadProgress, progressLoaded, player]);

    // Save progress to backend
    const saveProgress = useCallback(async (currentTime: number) => {
      if (!userId || !lessonId || !autoSaveProgress) return;

      // Only save if time has changed significantly (avoid too frequent saves)
      if (Math.abs(currentTime - lastSavedTime.current) < 5) return;

      try {
        await VideoProgressApi.updateProgress(userId, lessonId, currentTime);
        lastSavedTime.current = currentTime;
        console.log('💾 Saved video progress:', currentTime, 'seconds');
      } catch (error) {
        console.error('Failed to save video progress:', error);
      }
    }, [userId, lessonId, autoSaveProgress]);

    // Debug logging
    console.log('🎬 VideoPlayer props:', {
      videoUrl,
      videoId,
      hasVideoUrl: !!videoUrl,
      isValidYouTubeUrl: !!videoId
    });

    useImperativeHandle(ref, () => ({
      seekTo: (time: number) => {
        if (player && player.seekTo) {
          player.seekTo(time, true);
        }
      },
      play: () => {
        if (player && player.playVideo) {
          player.playVideo();
        }
      },
      pause: () => {
        if (player && player.pauseVideo) {
          player.pauseVideo();
        }
      },
      isPlaying: () => {
        if (player && player.getPlayerState) {
          return player.getPlayerState() === 1; // 1 = playing
        }
        return false;
      },
      getCurrentTime: () => {
        if (player && player.getCurrentTime) {
          return player.getCurrentTime();
        }
        return 0;
      },
      loadProgress: (timestamp: number) => {
        if (player && player.seekTo) {
          player.seekTo(timestamp, true);
        }
      },
    }));

    useEffect(() => {
      if (!videoId) {
        setIsReady(false);
        setPlayer(null);
        return;
      }

      // Load YouTube IFrame API
      const loadYouTubeAPI = () => {
        if (window.YT && window.YT.Player) {
          initializePlayer();
          return;
        }

        // Load the API script
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);

        // Set up the callback
        (window as any).onYouTubeIframeAPIReady = () => {
          initializePlayer();
        };
      };

      const initializePlayer = () => {
        if (!iframeRef.current) return;

        try {
          const ytPlayer = new (window as any).YT.Player(iframeRef.current, {
            videoId: videoId,
            playerVars: {
              autoplay: 0,
              controls: 1,
              modestbranding: 1,
              rel: 0,
              enablejsapi: 1,
            },
            events: {
              onReady: () => {
                console.log('YouTube player ready for video:', videoId);
                setIsReady(true);
                setPlayer(ytPlayer);

                // Set up time update polling after player is ready
                const timeUpdateInterval = setInterval(() => {
                  if (ytPlayer && ytPlayer.getCurrentTime) {
                    const currentTime = ytPlayer.getCurrentTime();

                    // Call external onTimeUpdate callback
                    if (onTimeUpdate) {
                      onTimeUpdate(currentTime);
                    }

                    // Auto-save progress if enabled
                    if (autoSaveProgress && currentTime > 0) {
                      saveProgress(currentTime);
                    }
                  }
                }, 1000);

                // Store cleanup function
                (ytPlayer as any)._timeUpdateInterval = timeUpdateInterval;
              },
              onStateChange: (event: any) => {
                console.log('YouTube player state changed:', event.data);
                if (event.data === 1) { // Playing
                  onPlay?.();
                } else if (event.data === 2) { // Paused
                  onPause?.();
                }
              },
              onError: (event: any) => {
                console.error('YouTube player error:', event.data, 'for video:', videoId);
                // Error codes: 2=Invalid parameter, 5=HTML5 player error, 100=Video not found, 101/150=Video not available
              },
            },
          });

          return () => {
            if ((ytPlayer as any)._timeUpdateInterval) {
              clearInterval((ytPlayer as any)._timeUpdateInterval);
            }
          };
        } catch (error) {
          console.error('Failed to initialize YouTube player:', error);
        }
      };

      loadYouTubeAPI();
    }, [videoId, onTimeUpdate, onPlay, onPause, autoSaveProgress, saveProgress]);

    // Load saved progress when player becomes ready
    useEffect(() => {
      if (isReady && player && !progressLoaded) {
        loadSavedProgress();
      }
    }, [isReady, player, progressLoaded, loadSavedProgress]);

    // Reset progress loaded state when lesson changes
    useEffect(() => {
      setProgressLoaded(false);
    }, [lessonId]);

    if (!videoUrl) {
      return (
        <div className={`flex items-center justify-center bg-black text-white ${className}`}>
          <span className="text-lg opacity-70">No video available</span>
        </div>
      );
    }

    if (!videoId) {
      return (
        <div className={`flex items-center justify-center bg-black text-white ${className}`}>
          <span className="text-lg opacity-70">Invalid video URL</span>
        </div>
      );
    }

    return (
      <div className={`relative ${className}`}>
        <div ref={iframeRef} className="w-full h-full" />
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-black text-white">
            <span className="text-lg opacity-70">Loading video...</span>
          </div>
        )}
      </div>
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
