import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Package,
  Copy,
  Check,
  X,
  WifiOff,
  ExternalLink,
} from 'lucide-react';
import { LanguageCode } from '../types/dialer';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: LanguageCode;
  compact?: boolean;
}

export const OfflineBanner: React.FC<{ language: LanguageCode }> = ({ language }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-20 start-4 z-50 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold shadow-lg"
      style={{ background: '#d97706', color: '#ffffff' }}
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>
        {language === 'ar'
          ? 'وضع عدم الاتصال — البيانات المحفوظة تعمل محلياً'
          : 'Offline Mode — Cached data active'}
      </span>
    </div>
  );
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [openModal, setOpenModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  if (isInstalled) {
    return null;
  }

  const appOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://ais-pre-zmze44bufjmo42la6yk33t-166199738461.europe-west3.run.app';

  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(
    appOrigin
  )}`;

  const capCmd =
    'npm install && npm run build && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug';

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(id);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <>
      <button
        onClick={() => {
          if (isInstallable && !compact) {
            install();
          } else {
            setOpenModal(true);
          }
        }}
        className={`inline-flex items-center gap-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 ${
          compact
            ? 'px-2 py-0.5 text-[10px] liquid-glass'
            : 'px-3.5 py-2 text-xs liquid-glass-elevated'
        }`}
        style={{ color: 'var(--gd-accent)' }}
      >
        <Download className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>
          {language === 'ar' ? (compact ? 'APK' : 'تثبيت / APK') : compact ? 'APK' : 'Install / APK'}
        </span>
      </button>

      {openModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="w-full max-w-lg rounded-3xl liquid-glass-elevated p-5 space-y-4 max-h-[88vh] overflow-y-auto no-scrollbar"
            style={{ background: 'var(--gd-bg)', color: 'var(--gd-text)' }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Package className="w-5 h-5" style={{ color: 'var(--gd-accent)' }} />
                <h3 className="text-base font-bold">
                  {language === 'ar'
                    ? 'تثبيت التطبيق وتحويله إلى APK'
                    : 'Install on Android & Export APK'}
                </h3>
              </div>
              <button
                onClick={() => setOpenModal(false)}
                className="w-8 h-8 rounded-full liquid-glass flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option 1: Direct Android Install (PWA) */}
            <div className="p-3.5 rounded-2xl liquid-glass space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Smartphone className="w-4 h-4" style={{ color: 'var(--gd-call)' }} />
                  <span>
                    {language === 'ar'
                      ? '1. التثبيت المباشر على أندرويد (تطبيق كامل الشاشة)'
                      : '1. Direct Android Install (Standalone App)'}
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--gd-text-muted)' }}>
                {isIOS
                  ? language === 'ar'
                    ? 'على آيفون: اضغط زر المشاركة (Share) في Safari ثم اختر "إضافة إلى الشاشة الرئيسية".'
                    : 'On iOS Safari: tap Share, then Add to Home Screen.'
                  : language === 'ar'
                    ? 'التطبيق جاهز الآن كـ PWA مع ملف Manifest وأيقونات أندرويد ويعمل بدون إنترنت. افتحه من متصفح Chrome على هاتفك واضغط تثبيت.'
                    : 'This app is now full PWA-compliant with standalone Android display & offline cache. Open it in Chrome on Android and tap Install.'}
              </p>
              {isInstallable && (
                <button
                  onClick={() => install()}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2"
                  style={{ background: 'var(--gd-call)' }}
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {language === 'ar' ? 'تثبيت التطبيق الآن' : 'Install App Now'}
                  </span>
                </button>
              )}
            </div>

            {/* Option 2: Instant APK via PWABuilder */}
            <div className="p-3.5 rounded-2xl liquid-glass space-y-2.5">
              <div className="text-sm font-bold">
                {language === 'ar'
                  ? '2. استخراج ملف APK موقع بدون تثبيت Android Studio'
                  : '2. Generate Signed APK Online (PWABuilder)'}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--gd-text-muted)' }}>
                {language === 'ar'
                  ? 'انسخ رابط التطبيق المشترك أو افتح PWABuilder مباشرة لتحويل التطبيق إلى حزمة APK/AAB جاهزة للتثبيت على جميع أجهزة أندرويد.'
                  : 'Open PWABuilder with your app URL to package and download a signed Android APK in one click.'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={pwabuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                  style={{
                    background: 'var(--gd-accent)',
                    color: 'var(--gd-accent-text)',
                  }}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ar' ? 'فتح في PWABuilder' : 'Open PWABuilder'}
                  </span>
                </a>
                <button
                  onClick={() => handleCopy(appOrigin, 'url')}
                  className="px-3 py-2 rounded-xl liquid-glass text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {copiedCmd === 'url' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedCmd === 'url'
                      ? language === 'ar'
                        ? 'تم النسخ'
                        : 'Copied'
                      : language === 'ar'
                        ? 'نسخ رابط التطبيق'
                        : 'Copy App URL'}
                  </span>
                </button>
              </div>
            </div>

            {/* Option 3: Capacitor + GitHub Actions */}
            <div className="p-3.5 rounded-2xl liquid-glass space-y-2">
              <div className="text-sm font-bold">
                {language === 'ar'
                  ? '3. بناء APK أصلي عبر Capacitor / GitHub Actions'
                  : '3. Native Capacitor Android APK Build'}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--gd-text-muted)' }}>
                {language === 'ar'
                  ? 'تمت إضافة ملف capacitor.config.ts ومسار البناء التلقائي (.github/workflows/build-apk.yml) داخل المشروع. عند رفع الكود على GitHub أو تشغيل الأوامر محلياً مع Android SDK ينتج ملف APK فوراً:'
                  : 'capacitor.config.ts and .github/workflows/build-apk.yml are included. Push to GitHub or run locally with Android SDK:'}
              </p>
              <div
                dir="ltr"
                className="p-2.5 rounded-xl bg-black/40 text-[11px] font-mono break-all select-all"
              >
                {capCmd}
              </div>
              <button
                onClick={() => handleCopy(capCmd, 'cmd')}
                className="px-3 py-1.5 rounded-xl liquid-glass text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {copiedCmd === 'cmd' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedCmd === 'cmd'
                    ? language === 'ar'
                      ? 'تم النسخ'
                      : 'Copied'
                    : language === 'ar'
                      ? 'نسخ أمر البناء'
                      : 'Copy Build Command'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
