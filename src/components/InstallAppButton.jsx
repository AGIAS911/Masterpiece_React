import { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';

export default function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    setIsIos(ios);

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (isStandalone) {
    return null;
  }

  if (!deferredPrompt && !isIos) {
    return null;
  }

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIos) {
      setShowIosGuide((prev) => !prev);
    }
  };

  return (
    <div className="mt-6 flex flex-col items-center">
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100"
      >
        {isIos ? <Share className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        Install Hero App on This Device
      </button>

      {showIosGuide && (
        <p className="mt-3 max-w-sm rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-center text-xs font-semibold text-slate-600 shadow-sm">
          Tap the Share button in Safari, then choose &ldquo;Add to Home Screen&rdquo; to open directly as an app.
        </p>
      )}
    </div>
  );
}