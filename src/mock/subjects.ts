export type Video = {
  id: string;
  title: string;
  duration: string; // e.g., 08:34
  thumbnail: string; // image URL or path
};

export type Lesson = {
  id: string;
  title: string;
  videos: Video[];
};

export type Chapter = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export type Unit = {
  id: string;
  title: string;
  chapters: Chapter[];
};

export type Subject = {
  id: string;
  name: string;
  image: string; // thumbnail
  progressPercent: number; // 0-100
  units: Unit[];
};

// Mock thumbnails
const placeholderThumb = '/brand/logo-mark.svg';

export const subjects: Subject[] = [
  {
    id: 'biology',
    name: 'Biology',
    image: placeholderThumb,
    progressPercent: 0,
    units: [
      {
        id: 'bio-u1',
        title: 'Unit 1: Molecular Biology',
        chapters: [
          {
            id: 'bio-c1',
            title: 'Chapter 1: DNA Structure, Synthesis, and Repair',
            lessons: [
              {
                id: 'bio-l1',
                title: '1.1 Nucleic Acids',
                videos: [
                  { id: 'v1', title: 'DNA and RNA Overview', duration: '08:40', thumbnail: placeholderThumb },
                  { id: 'v2', title: 'Nucleotide Structure', duration: '06:10', thumbnail: placeholderThumb },
                ],
              },
              {
                id: 'bio-l2',
                title: '1.2 DNA Replication',
                videos: [
                  { id: 'v3', title: 'Replication Fork Mechanics', duration: '09:52', thumbnail: placeholderThumb },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'chemistry',
    name: 'General Chemistry',
    image: placeholderThumb,
    progressPercent: 32,
    units: [
      {
        id: 'chem-u1',
        title: 'Unit 1: Stoichiometry',
        chapters: [
          {
            id: 'chem-c1',
            title: 'Chapter 1: Mole Concept',
            lessons: [
              {
                id: 'chem-l1',
                title: '1.1 Avogadro and Moles',
                videos: [
                  { id: 'v4', title: 'Counting Particles', duration: '07:41', thumbnail: placeholderThumb },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'physics',
    name: 'Physics',
    image: placeholderThumb,
    progressPercent: 64,
    units: [
      {
        id: 'phy-u1',
        title: 'Unit 1: Kinematics',
        chapters: [
          {
            id: 'phy-c1',
            title: 'Chapter 1: Motion in 1D',
            lessons: [
              {
                id: 'phy-l1',
                title: '1.1 Displacement vs. Distance',
                videos: [
                  { id: 'v5', title: 'Basics of Motion', duration: '05:58', thumbnail: placeholderThumb },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

