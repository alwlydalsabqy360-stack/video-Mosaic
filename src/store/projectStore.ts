import { create } from 'zustand';
import localforage from 'localforage';

export type MosaicType = 'square' | 'circle' | 'hexagon' | 'blur' | 'custom';

export interface MosaicLayer {
  id: string;
  type: MosaicType;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  opacity: number;
  softness: number;
  tint: string;
}

export interface SavedProject {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  layers: MosaicLayer[];
  thumbnail?: string;
}

export interface ProjectState {
  projectId: string | null;
  projectName: string;
  videoFile: File | null;
  videoUrl: string | null;
  layers: MosaicLayer[];
  selectedLayerId: string | null;
  savedProjects: SavedProject[];
  
  setVideo: (file: File) => void;
  addLayer: (layer: Omit<MosaicLayer, 'id'>) => void;
  updateLayer: (id: string, updates: Partial<MosaicLayer>) => void;
  removeLayer: (id: string) => void;
  selectLayer: (id: string | null) => void;
  clearProject: () => void;
  
  saveProject: (thumbnailDataUrl?: string) => Promise<void>;
  loadProject: (id: string) => Promise<void>;
  loadSavedProjects: () => Promise<void>;
  deleteSavedProject: (id: string) => Promise<void>;
  setProjectName: (name: string) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projectId: null,
  projectName: 'Untitled Project',
  videoFile: null,
  videoUrl: null,
  layers: [],
  selectedLayerId: null,
  savedProjects: [],
  
  setProjectName: (name) => set({ projectName: name }),
  
  setVideo: (file) => set({ 
    projectId: Math.random().toString(36).substring(7),
    projectName: 'Untitled Project',
    videoFile: file, 
    videoUrl: URL.createObjectURL(file),
    layers: [],
    selectedLayerId: null
  }),
  
  addLayer: (layer) => set((state) => {
    const id = Math.random().toString(36).substring(7);
    return { 
      layers: [...state.layers, { ...layer, id }],
      selectedLayerId: id
    };
  }),
  
  updateLayer: (id, updates) => set((state) => ({
    layers: state.layers.map(l => l.id === id ? { ...l, ...updates } : l)
  })),
  
  removeLayer: (id) => set((state) => ({
    layers: state.layers.filter(l => l.id !== id),
    selectedLayerId: state.selectedLayerId === id ? null : state.selectedLayerId
  })),
  
  selectLayer: (id) => set({ selectedLayerId: id }),
  
  clearProject: () => set({ 
    projectId: null,
    projectName: 'Untitled Project',
    videoFile: null, 
    videoUrl: null, 
    layers: [], 
    selectedLayerId: null 
  }),

  saveProject: async (thumbnailDataUrl?: string) => {
    const state = get();
    if (!state.projectId || !state.videoFile) return;

    const projectData: SavedProject = {
      id: state.projectId,
      name: state.projectName,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      layers: state.layers,
      thumbnail: thumbnailDataUrl
    };

    // Save video file to localforage
    await localforage.setItem(`video_${state.projectId}`, state.videoFile);
    
    // Save project metadata
    const existingProjects: SavedProject[] = await localforage.getItem('projects') || [];
    const updatedProjects = existingProjects.filter(p => p.id !== state.projectId);
    
    // Preserve original creation date and thumbnail if it exists
    const existing = existingProjects.find(p => p.id === state.projectId);
    if (existing) {
      projectData.createdAt = existing.createdAt;
      if (!thumbnailDataUrl && existing.thumbnail) {
        projectData.thumbnail = existing.thumbnail;
      }
    }
    
    updatedProjects.push(projectData);
    await localforage.setItem('projects', updatedProjects);
    
    set({ savedProjects: updatedProjects.sort((a, b) => b.updatedAt - a.updatedAt) });
  },

  loadProject: async (id: string) => {
    const projects: SavedProject[] = await localforage.getItem('projects') || [];
    const project = projects.find(p => p.id === id);
    if (!project) return;

    const videoFile: File | null = await localforage.getItem(`video_${id}`);
    if (!videoFile) return;

    set({
      projectId: project.id,
      projectName: project.name,
      videoFile,
      videoUrl: URL.createObjectURL(videoFile),
      layers: project.layers,
      selectedLayerId: null
    });
  },

  loadSavedProjects: async () => {
    const projects: SavedProject[] = await localforage.getItem('projects') || [];
    set({ savedProjects: projects.sort((a, b) => b.updatedAt - a.updatedAt) });
  },

  deleteSavedProject: async (id: string) => {
    const projects: SavedProject[] = await localforage.getItem('projects') || [];
    const updatedProjects = projects.filter(p => p.id !== id);
    
    await localforage.setItem('projects', updatedProjects);
    await localforage.removeItem(`video_${id}`);
    
    set({ savedProjects: updatedProjects });
  }
}));
