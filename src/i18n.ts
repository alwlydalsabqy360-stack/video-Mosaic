import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      "app_name": "MosaicPro",
      "pro_badge": "Pro",
      "create_stunning": "Create stunning ",
      "privacy_first": "privacy-first",
      "videos": " videos",
      "subtitle": "Upload your video and apply professional-grade mosaic, blur, and pixelation effects in real-time.",
      "drop_video": "Drop video here",
      "drag_drop": "Drag & drop your video",
      "supports": "Supports MP4, MOV, and WEBM formats up to 4K resolution.",
      "select_file": "Select File",
      "recent_projects": "Recent Projects",
      "no_projects": "No recent projects found.",
      "untitled_project": "Untitled Project",
      "export": "Export",
      "exporting": "Exporting...",
      "mosaic_layers": "Mosaic Layers",
      "no_layers": "No layers added. Click + to add a mosaic.",
      "layer": "Layer",
      "type": "Type",
      "square_pixelate": "Square Pixelate",
      "circle_pixelate": "Circle Pixelate",
      "gaussian_blur": "Gaussian Blur",
      "intensity": "Intensity",
      "blur_radius": "Blur Radius",
      "opacity": "Opacity",
      "width": "Width",
      "height": "Height",
      "color_tint": "Color Tint",
      "none": "None",
      "resolution": "Resolution",
      "save_exit": "Save & Exit",
      "saving": "Saving...",
      "premium_privacy": "Premium video privacy & editing",
      "continue_with_google": "Continue with Google",
      "position": "Position",
      "export_settings": "Export Settings",
      "original_resolution": "Original (Source)",
      "frame_rate": "Frame Rate (FPS)",
      "bitrate": "Bitrate",
      "codec": "Codec",
      "auto": "Auto",
      "auto_detect": "Auto Detect (Best)",
      "cancel": "Cancel",
      "start_export": "Start Export"
    }
  },
  ar: {
    translation: {
      "app_name": "موزايك برو",
      "pro_badge": "برو",
      "create_stunning": "أنشئ فيديوهات ",
      "privacy_first": "آمنة ومموهة",
      "videos": " باحترافية",
      "subtitle": "قم برفع الفيديو الخاص بك وقم بتطبيق تأثيرات الفسيفساء والضبابية والبكسلة الاحترافية في الوقت الفعلي.",
      "drop_video": "أفلت الفيديو هنا",
      "drag_drop": "اسحب وأفلت الفيديو الخاص بك",
      "supports": "يدعم صيغ MP4 و MOV و WEBM بدقة تصل إلى 4K.",
      "select_file": "اختر ملف",
      "recent_projects": "المشاريع الأخيرة",
      "no_projects": "لا توجد مشاريع سابقة.",
      "untitled_project": "مشروع بدون عنوان",
      "export": "تصدير",
      "exporting": "جاري التصدير...",
      "mosaic_layers": "طبقات الفسيفساء",
      "no_layers": "لم تتم إضافة طبقات. انقر على + لإضافة فسيفساء.",
      "layer": "طبقة",
      "type": "النوع",
      "square_pixelate": "بكسلة مربعة",
      "circle_pixelate": "بكسلة دائرية",
      "gaussian_blur": "ضبابية غاوسية",
      "intensity": "الكثافة",
      "blur_radius": "نصف قطر الضبابية",
      "opacity": "الشفافية",
      "width": "العرض",
      "height": "الارتفاع",
      "color_tint": "لون التظليل",
      "none": "بدون",
      "resolution": "الدقة",
      "save_exit": "حفظ وخروج",
      "saving": "جاري الحفظ...",
      "premium_privacy": "خصوصية وتعديل فيديو احترافي",
      "continue_with_google": "المتابعة باستخدام جوجل",
      "position": "الموقع",
      "export_settings": "إعدادات التصدير",
      "original_resolution": "الأصلية (المصدر)",
      "frame_rate": "معدل الإطارات (FPS)",
      "bitrate": "معدل البت (Bitrate)",
      "codec": "الترميز (Codec)",
      "auto": "تلقائي",
      "auto_detect": "تلقائي (الأفضل)",
      "cancel": "إلغاء",
      "start_export": "بدء التصدير"
    }
  }
};

// Detect language based on navigator
const userLang = navigator.language || (navigator as any).userLanguage;
const defaultLang = userLang.startsWith('ar') ? 'ar' : 'en';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: defaultLang,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false
    }
  });

// Set document direction based on language
document.documentElement.dir = defaultLang === 'ar' ? 'rtl' : 'ltr';
document.documentElement.lang = defaultLang;

export default i18n;
