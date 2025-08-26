declare global {
  interface Window {
    YT: {
      Player: new (element: HTMLElement, config: {
        videoId: string;
        playerVars?: {
          autoplay?: number;
          controls?: number;
          modestbranding?: number;
          rel?: number;
        };
        events?: {
          onReady?: () => void;
          onStateChange?: (event: { data: number }) => void;
        };
      }) => {
        seekTo: (time: number, allowSeekAhead?: boolean) => void;
        playVideo: () => void;
        pauseVideo: () => void;
        getPlayerState: () => number;
        getCurrentTime: () => number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export {};
