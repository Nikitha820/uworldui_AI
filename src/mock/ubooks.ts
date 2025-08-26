export type UVideo = {
  id: string;
  title: string;
  duration: string;
  thumbnail?: string;
  src?: string;
};

export type ULessonMedia = {
  lessonId: string;
  title: string;
  pdfUrl?: string;
  videos: UVideo[];
};

const placeholderThumb = '/brand/logo-mark.svg';

export const ubooksMedia: Record<string, ULessonMedia> = {
  '1.1': {
    lessonId: '1.1',
    title: 'Nucleic Acids',
    pdfUrl: '/sample.pdf',
    videos: [
      { id: 'v1', title: 'DNA and RNA Overview', duration: '08:40', thumbnail: placeholderThumb, src: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
      { id: 'v2', title: 'Nucleotide Structure', duration: '06:10', thumbnail: placeholderThumb, src: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4' },
    ],
  },
  '1.2': {
    lessonId: '1.2',
    title: 'DNA Replication',
    pdfUrl: '/sample.pdf',
    videos: [
      { id: 'v3', title: 'Replication Fork Mechanics', duration: '09:52', thumbnail: placeholderThumb, src: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4' },
    ],
  },
};


