import { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'motion/react';
import { UploadCloud, Film, LogOut, Sparkles, Trash2, Play } from 'lucide-react';
import { auth } from '../firebase';
import { useProjectStore } from '../store/projectStore';
import { Particles } from './Particles';
import { useTranslation } from 'react-i18next';

export function Dashboard() {
  const { t } = useTranslation();
  const user = auth.currentUser;
  const { setVideo, loadSavedProjects, savedProjects, loadProject, deleteSavedProject } = useProjectStore();
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    loadSavedProjects();
  }, [loadSavedProjects]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setVideo(acceptedFiles[0]);
    }
  }, [setVideo]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4'],
      'video/quicktime': ['.mov'],
      'video/webm': ['.webm']
    },
    maxFiles: 1,
    multiple: false,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    onDropAccepted: () => setIsDragging(false),
    onDropRejected: () => setIsDragging(false)
  } as any);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative overflow-hidden">
      <Particles />
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Film className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold tracking-tight text-lg">{t('app_name')}</span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider border border-indigo-500/30">
              {t('pro_badge')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <img 
                src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.email}`} 
                alt="Avatar" 
                className="w-8 h-8 rounded-full border border-white/20"
                referrerPolicy="no-referrer"
              />
              <span className="text-sm font-medium text-white/80 hidden sm:block">
                {user?.displayName || user?.email}
              </span>
            </div>
            <button 
              onClick={() => auth.signOut()}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors text-white/60 hover:text-white"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        <div className="mb-12 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            {t('create_stunning')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-blue-400">{t('privacy_first')}</span>{t('videos')}
          </h1>
          <p className="text-white/60 text-lg max-w-2xl mx-auto">
            {t('subtitle')}
          </p>
        </div>

        <div 
          {...getRootProps()} 
          className={`
            relative overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-500 cursor-pointer group
            ${isDragActive ? 'border-indigo-500 bg-indigo-500/10 scale-[1.02] shadow-2xl shadow-indigo-500/20' : 'border-white/20 bg-white/5 hover:border-indigo-500/50 hover:bg-white/10 hover:shadow-2xl hover:shadow-indigo-500/10'}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="absolute inset-0 pointer-events-none transition-opacity duration-500 opacity-0 group-hover:opacity-100">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px]" />
          </div>

          <div className="relative z-10 flex flex-col items-center justify-center py-32 px-6 text-center">
            <motion.div 
              animate={{ y: isDragActive ? -10 : 0 }}
              className={`w-20 h-20 mb-6 rounded-2xl flex items-center justify-center border transition-all duration-500 ${isDragActive ? 'bg-indigo-500 border-indigo-400 text-white scale-110 rotate-6 shadow-xl shadow-indigo-500/30' : 'bg-gradient-to-br from-indigo-500/20 to-blue-500/20 border-white/10 text-white/60 group-hover:bg-indigo-500/30 group-hover:text-indigo-400 group-hover:scale-110 group-hover:-rotate-6'}`}
            >
              <UploadCloud className="w-10 h-10" />
            </motion.div>
            <h3 className="text-2xl font-semibold mb-2">
              {isDragActive ? t('drop_video') : t('drag_drop')}
            </h3>
            <p className="text-white/50 mb-8 max-w-sm">
              {t('supports')}
            </p>
            <button className="bg-white text-black px-8 py-3 rounded-xl font-medium hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-white/10 active:scale-95 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              {t('select_file')}
            </button>
          </div>
        </div>

        <div className="mt-20">
          <h2 className="text-xl font-semibold mb-6">{t('recent_projects')}</h2>
          
          {savedProjects.length === 0 ? (
            <div className="text-center py-12 border border-white/10 rounded-2xl bg-white/5">
              <p className="text-white/50">{t('no_projects')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {savedProjects.map((project) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={project.id} 
                  className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden aspect-video relative group cursor-pointer hover:border-indigo-500/50 transition-all duration-500 hover:shadow-2xl hover:shadow-indigo-500/20 hover:-translate-y-1"
                  onClick={() => loadProject(project.id)}
                >
                  {project.thumbnail ? (
                    <img src={project.thumbnail} alt={project.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 to-blue-900/40 group-hover:scale-105 transition-transform duration-700" />
                  )}
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent z-10" />
                  
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                    <div className="w-14 h-14 rounded-full bg-indigo-500 flex items-center justify-center shadow-xl shadow-indigo-500/40 transform scale-75 group-hover:scale-100 transition-transform duration-500">
                      <Play className="w-6 h-6 text-white ml-1" />
                    </div>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 z-20 flex items-end justify-between">
                    <div>
                      <h3 className="font-semibold text-white/90 group-hover:text-white transition-colors truncate max-w-[150px]">{project.name || t('untitled_project')}</h3>
                      <p className="text-xs text-white/50 mt-1">{new Date(project.updatedAt).toLocaleDateString()}</p>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSavedProject(project.id);
                      }}
                      className="p-2 bg-black/50 hover:bg-red-500/20 text-white/60 hover:text-red-400 rounded-lg backdrop-blur-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
