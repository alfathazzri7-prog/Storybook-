export interface StorySpec {
  title: string | null;
  style: string | null;
  ageGroup: string | null;
  pageCount: number | null;
  language: string | null;
  paperSize: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  suggestions?: string[];
  timestamp: string;
}

export interface SupportingCharacter {
  name: string;
  role: string;
  visualTraits: string;
}

export interface CharacterBible {
  summary: string;
  moralLesson: string;
  mainCharacter: {
    name: string;
    ageOrRole: string;
    faceShape: string;
    hairOrHead: string;
    outfit: string;
    dominantColors: string;
    signatureAccessory: string;
    fullVisualAnchor: string;
  };
  supportingCharacters: SupportingCharacter[];
  visualStyleGuide: {
    artStyle: string;
    lighting: string;
    colorPalette: string;
    textureAndMedium: string;
  };
  paperAndComposition: {
    paperSize: string;
    orientation: 'portrait' | 'landscape' | 'square';
    aspectRatioLabel: string;
    framingRules: string;
    safeSpaceNotes: string;
  };
}

export interface StoryPage {
  pageNumber: number;
  sceneTitle: string;
  storyText: string;
  imagePrompt: string;
  cameraAngle: string;
  mood: string;
}

export type ProjectStage = 'collecting' | 'confirming_bible' | 'completed';

export interface StorybookProject {
  id: string;
  createdAt: string;
  updatedAt: string;
  spec: StorySpec;
  messages: ChatMessage[];
  bible: CharacterBible | null;
  pages: StoryPage[];
  stage: ProjectStage;
}
